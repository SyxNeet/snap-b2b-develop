import {
  type ActionFunctionArgs,
  json,
  type LoaderFunctionArgs,
} from "@remix-run/node";
import {
  useLoaderData,
  useSearchParams,
  useRevalidator,
} from "@remix-run/react";
import { Box, Button, ButtonGroup, Page } from "@shopify/polaris";
import { useField } from "@shopify/react-form";
import { htmlToText } from "html-to-text";
import { AddCustomerModal } from "~/components/RegistrationList/AddCustomerModal";
import { ImportCustomersModal } from "~/components/RegistrationList/ImportCustomersModal";
import { ExportCustomersModal } from "~/components/RegistrationList/ExportCustomersModal";
import { IndexTableRegistrationList } from "~/components/RegistrationList/IndexTableRegistrationList";
import CustomImportCustomer from "~/components/custom-import-customer";
import prisma from "~/services/db.server";
import { sendB2bEmail } from "~/services/mail.server";
import {
  customImportCustomerFromExcel,
  deleteB2bCustomers,
  deleteShopifyCustomer,
  getAllB2bCustomers,
  getAllForms,
  getB2bCustomersById,
  getShopifyCustomersByEmail,
  rejectB2bCustomers,
  removeShopifyCustomerTag,
  triggerShopifyFlow,
  updateShopifyCustomer,
  upsertShopifyCustomers,
} from "~/services/registration.server";
import { buildSnapB2bNoteSection } from "~/utils/helper";
import { authenticate, unauthenticated } from "~/services/shopify.server";
import type { B2bCustomer } from "~/utils/interfaces/registration";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const {
    session: { shop },
  } = await authenticate.admin(request);
  const [customers, forms, merchant] = await Promise.all([
    getAllB2bCustomers(shop),
    getAllForms(shop),
    prisma.merchant.findFirst({
      where: { shop },
      select: { subscriptionPlan: true },
    }),
  ]);
  return json({
    customers,
    forms,
    shop,
    subscriptionPlan: merchant?.subscriptionPlan || "free",
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    const {
      admin,
      session: { shop },
    } = await authenticate.admin(request);
    const { storefront } = await unauthenticated.storefront(shop);

    // Check content type to determine how to parse request
    const contentType = request.headers.get("content-type");
    let requestBody: any;
    let action: string;

    if (
      contentType?.includes("multipart/form-data") ||
      contentType?.includes("application/x-www-form-urlencoded")
    ) {
      // Handle FormData
      const formData = await request.formData();
      action = formData.get("action") as string;
      const dataStr = formData.get("data") as string;
      requestBody = {
        action,
        data: dataStr ? JSON.parse(dataStr) : {},
      };
    } else {
      // Handle JSON
      requestBody = await request.json();
      action = requestBody.action;
    }

    const {
      data: { ids: idsArr },
    } = requestBody;

    if (action === "custom-import-customer") {
      const rowData = requestBody.data as any[];

      await customImportCustomerFromExcel(rowData, shop);

      return json({ success: true });
    } else {
      let ids = idsArr;
      if (idsArr?.length > 250) ids = idsArr.slice(0, 250);

      const merchant = await prisma.merchant.findFirst({
        where: { shop },
        select: {
          name: true,
          email: true,
        },
      });

      const emailTemplates = await prisma.b2bEmail.findMany({
        where: {
          shop,
          type: {
            in: ["B3", "B4"],
          },
          status: true,
        },
      });

      const B3EmailTemplate = emailTemplates.find(({ type }) => type === "B3");
      const B4EmailTemplate = emailTemplates.find(({ type }) => type === "B4");

      switch (action) {
        case "delete-on-app":
          const approvedCustomers = await prisma.b2bCustomer.findMany({
            where: {
              shop,
              id: { in: ids },
              status: "approved",
            },
          });
          await removeShopifyCustomerTag({
            customers: approvedCustomers as any,
            admin,
          });
          await deleteB2bCustomers(shop, ids);
          break;
        case "delete-on-both":
          await handleDeleteOnBoth();
          break;
        case "approve":
          await handleApprove();
          break;
        case "reject":
          const customers = await prisma.b2bCustomer.findMany({
            where: { id: { in: ids }, shop, status: "pending" },
          });
          await rejectB2bCustomers(
            shop,
            customers.map((c) => c.id),
          );
          if (B4EmailTemplate) {
            customers.forEach((customer: any) => {
              sendB2bEmail({
                customer,
                shopEmail: merchant?.email as string,
                emailTemplate: B4EmailTemplate,
                shopName: merchant?.name as string,
                shop,
              });
            });
          }
          customers.forEach((customer) => {
            triggerShopifyFlow(admin, "reject-customer", {
              "Customer email": customer.email,
            });
          });
          break;
        case "update-customer":
          const { customerId, updatedAnswers } = requestBody.data;

          // Step 1: Get existing customer data
          const existingCustomer = await prisma.b2bCustomer.findFirst({
            where: { id: customerId, shop },
          });

          if (!existingCustomer) {
            return json({
              success: false,
              error: "Customer not found",
            });
          }

          // Step 2: Get latest form questions from RegistrationForm table
          // Smart Logic: Use latest if found, otherwise fallback to snapshot
          const customerFormId = (existingCustomer.form as any).id;
          const latestForm = await prisma.registrationForm.findFirst({
            where: { id: customerFormId, shop },
          });

          // If form exists → use latest questions
          // If form deleted → fallback to snapshot (customer not blocked)
          const questions = latestForm
            ? (latestForm.questions as any)
            : (existingCustomer.form as any).questions;

          // Extract question IDs for validation
          const emailQuestionId = questions.find(
            (q: any) => q.config.saveAs === "email",
          )?.id;
          const phoneQuestionId = questions.find(
            (q: any) => q.config.saveAs === "phoneNumber",
          )?.id;

          // Extract new values from updated answers
          const newEmail = updatedAnswers.find(
            (a: any) => a.id === emailQuestionId,
          )?.value;
          const newPhone = updatedAnswers.find(
            (a: any) => a.id === phoneQuestionId,
          )?.value;

          // Extract old values for comparison
          const oldEmail = existingCustomer.email;
          const oldPhone = (existingCustomer.answers as any[])?.find(
            (a: any) => a.id === phoneQuestionId,
          )?.value;

          // Step 2: Validate email uniqueness if changed
          if (newEmail && newEmail !== oldEmail) {
            const duplicateCustomer = await prisma.b2bCustomer.findFirst({
              where: {
                shop,
                email: newEmail,
                id: { not: customerId },
              },
            });

            if (duplicateCustomer) {
              return json({
                success: false,
                error: "A customer with this email already exists",
              });
            }
          }

          // Step 3: Validate phone uniqueness if changed
          if (phoneQuestionId && newPhone && newPhone !== oldPhone) {
            // Use PostgreSQL JSONB query to search directly in database
            const duplicatePhoneCustomer = await prisma.$queryRaw<
              { id: number }[]
            >`
              SELECT DISTINCT c.id
              FROM "B2bCustomer" c,
                   jsonb_array_elements(c.answers) AS answer,
                   jsonb_array_elements(c.form->'questions') AS question
              WHERE c.shop = ${shop}
                AND c.id != ${customerId}
                AND answer->>'id' = question->>'id'
                AND question->'config'->>'saveAs' = 'phoneNumber'
                AND answer->>'value' = ${newPhone}
              LIMIT 1
            `;

            if (duplicatePhoneCustomer.length > 0) {
              return json({
                success: false,
                error: "A customer with this phone number already exists",
              });
            }
          }

          // Step 4: Sync to Shopify first
          if (existingCustomer.status === "approved") {
            const shopifyCustomers = await getShopifyCustomersByEmail(
              [oldEmail],
              admin,
            );

            if (shopifyCustomers.length > 0) {
              const shopifyCustomerId = shopifyCustomers[0].id;

              const customerData: any = {};
              const noteData: any = {};

              // Map updated answers to Shopify fields
              updatedAnswers.forEach((answer: any) => {
                const question = questions.find((q: any) => q.id === answer.id);
                if (question?.config?.saveAs && answer.value) {
                  const saveAs = question.config.saveAs;
                  const label = question.config.label
                    ? htmlToText(question.config.label)
                    : "Field";

                  if (saveAs === "phoneNumber" || saveAs === "note") {
                    const displayValue = Array.isArray(answer.value)
                      ? answer.value.join(", ")
                      : typeof answer.value === "boolean"
                        ? answer.value
                          ? "Check"
                          : "Uncheck"
                        : answer.value;
                    noteData[label] = displayValue;
                  } else if (saveAs !== "email" && saveAs !== "password") {
                    customerData[saveAs] = answer.value;
                  }
                }
              });

              // Build snap-b2b note section using helper function
              const snapB2bNote = buildSnapB2bNoteSection(noteData);

              // Sync to Shopify before updating local DB
              const updateErrors = await updateShopifyCustomer({
                admin,
                shopifyCustomerId,
                firstName: customerData.firstName,
                lastName: customerData.lastName,
                company: customerData.company,
                address: customerData.address,
                city: customerData.city,
                postalCode: customerData.postalCode,
                note: snapB2bNote,
                preserveMerchantNote: true,
              });

              if (updateErrors.length > 0) {
                // If Shopify sync fails, not update local DB
                return json({
                  success: false,
                  error: `Failed to sync to Shopify: ${updateErrors.join(", ")}`,
                });
              }
            }
          }

          // Step 5: Update local DB using Transaction
          await prisma.$transaction(async (tx) => {
            const updateData: any = {
              answers: updatedAnswers,
              updatedAt: new Date(),
            };

            if (newEmail && newEmail !== oldEmail) {
              updateData.email = newEmail;
            }

            // Update Snapshot on Save: If latest form exists, upgrade customer's snapshot
            if (latestForm) {
              updateData.form = latestForm as any;
            }

            await tx.b2bCustomer.update({
              where: { id: customerId, shop },
              data: updateData,
            });
          });

          return json({ success: true });
      }

      async function handleApprove() {
        try {
          // Step 1: Get B2B customers
          const b2bCustomers = await getB2bCustomersById(shop, ids);

          // Step 2: Filter non-approved customers
          const customers = b2bCustomers.filter(
            ({ status }) => status !== "approved",
          );

          if (customers.length === 0) {
            return json({ success: true, message: "No customers to approve" });
          }

          const errors = await upsertShopifyCustomers({
            admin,
            customers: customers as any,
            storefront,
            shopEmail: merchant?.email as string,
            shopName: merchant?.name as string,
            emailTemplate: B3EmailTemplate,
            shop,
          });

          if (errors.length) {
            return json({ success: false, error: errors });
          }

          return json({ success: true });
        } catch (error) {
          console.error("❌ handleApprove unexpected error:", {
            error: error,
            errorMessage:
              error instanceof Error ? error.message : "Unknown error",
            errorStack: error instanceof Error ? error.stack : undefined,
          });
          throw error;
        }
      }

      async function handleDeleteOnBoth() {
        const customers = await getB2bCustomersById(shop, ids);
        await deleteB2bCustomers(shop, ids);
        const existingShopifyCustomers = await getShopifyCustomersByEmail(
          customers.map((customer) => customer.email),
          admin,
        );
        const existingShopifyCustomerIds = existingShopifyCustomers.map(
          ({ id }) => id,
        );

        existingShopifyCustomerIds.forEach(async (id) => {
          await deleteShopifyCustomer(id, admin);
        });
      }
    }

    return json({ success: true });
  } catch (error) {
    console.error(error);
    return json({
      success: false,
      error: error instanceof Error ? error.message : JSON.stringify(error),
    });
  }
};

export default function Index() {
  const { customers, forms, shop, subscriptionPlan } =
    useLoaderData<typeof loader>();
  const revalidator = useRevalidator();
  const isShowAddCustomerModal = useField(false);
  const isShowImportCustomerModal = useField(false);
  const isShowExportCustomersModal = useField(false);
  const [searchParams] = useSearchParams();
  const isShowCustomImport = searchParams.get("isShowCustomImport") === "true";

  const exportCustomersData = useField<{
    currentCustomers: B2bCustomer[];
    filteredCustomers: B2bCustomer[];
    selectedCustomers: B2bCustomer[];
  }>({
    currentCustomers: [],
    filteredCustomers: customers as any,
    selectedCustomers: [],
  });

  return (
    <Page
      title="Registration list"
      backAction={{
        content: "Registration",
        url: "/app/registration",
      }}
      primaryAction={
        <ButtonGroup>
          <Button onClick={() => isShowImportCustomerModal.onChange(true)}>
            Import
          </Button>
          <Button onClick={() => isShowExportCustomersModal.onChange(true)}>
            Export
          </Button>
          <Button
            variant="primary"
            onClick={() => isShowAddCustomerModal.onChange(true)}
          >
            Add customer
          </Button>
        </ButtonGroup>
      }
    >
      {isShowCustomImport && <CustomImportCustomer />}
      <Box paddingBlockEnd="400">
        <IndexTableRegistrationList
          customers={customers as any}
          forms={forms as any}
          onPageDataChange={(data) => exportCustomersData.onChange(data)}
        />
      </Box>

      {isShowExportCustomersModal.value && (
        <ExportCustomersModal
          open={isShowExportCustomersModal.value}
          onClose={() => isShowExportCustomersModal.onChange(false)}
          currentPageCustomers={
            (exportCustomersData.value.currentCustomers ?? []) as any
          }
          allCustomers={
            (exportCustomersData.value.filteredCustomers ?? []) as any
          }
          selectedCustomers={
            (exportCustomersData.value.selectedCustomers ?? []) as any
          }
        />
      )}

      {isShowAddCustomerModal.value && (
        <AddCustomerModal
          forms={forms as any}
          shop={shop}
          onClose={() => isShowAddCustomerModal.onChange(false)}
        />
      )}

      {isShowImportCustomerModal.value && (
        <ImportCustomersModal
          open={isShowImportCustomerModal.value}
          onClose={() => isShowImportCustomerModal.onChange(false)}
          forms={forms as any[]}
          onRefresh={() => revalidator.revalidate()}
          subscriptionPlan={subscriptionPlan}
        />
      )}
    </Page>
  );
}

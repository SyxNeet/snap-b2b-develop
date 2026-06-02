import { type B2bEmail } from "@prisma/client";
import { htmlToText } from "html-to-text";
import {
  getFullAnswers,
  normalizeKey,
  stripHtml,
  isValidEmail,
  isEmptyValue,
  normalizeTermConditionValue,
  validateSingleOption,
  validateMultipleOptions,
  getCountries,
  parseShopifyNote,
  mergeShopifyNote,
} from "~/utils/helper";
import type { Graphql } from "~/utils/interface";
import type {
  B2bCustomer,
  Form,
  ImportBatchResult,
  QuestionMeta,
  ColumnMapping,
} from "~/utils/interfaces/registration";
import prisma from "./db.server";
import { sendB2bEmail } from "./mail.server";
import {
  upsertAppMetafields,
  upsertAppMetafieldsV2,
} from "./shopify-metafields.server";
import { uploadFileToShopify } from "~/domains/net-term/upload.server";
import {
  DEFAULT_IMPORT_QUESTIONS,
  SYSTEM_DEFAULT_FORM_HANDLE,
} from "~/utils/constants";

// Batch processing constants
const SHOPIFY_SYNC_BATCH_SIZE = 10;
const DB_SAVE_BATCH_SIZE = 50;
const FILE_UPLOAD_BATCH_SIZE = 10;

export const upsertForm = async (data: Form, shop: string) => {
  await prisma.registrationForm.upsert({
    where: {
      id: data.id || -1,
    },
    update: data as any,
    create: {
      ...(data as any),
      shop,
    },
  });
};

export const upsertPage = async ({
  admin,
  session,
  title,
  handle,
  bodyHtml,
  id,
  templateSuffix,
}: {
  admin: any;
  session: any;
  title?: string;
  handle?: string;
  id?: number;
  bodyHtml?: string;
  templateSuffix?: string;
}) => {
  const page = new admin.rest.resources.Page({ session: session });
  if (id) page.id = id;
  if (handle) page.handle = handle;
  if (title) page.title = title;
  if (bodyHtml) page.body_html = bodyHtml;
  if (templateSuffix) page.template_suffix = templateSuffix;
  await page.save({
    update: true,
  });
  return page.id as number;
};

export const getFormById = async (shop: string, id: number) => {
  return await prisma.registrationForm.findFirst({
    where: {
      shop,
      id,
    },
  });
};

export const getAllForms = async (shop: string, status?: boolean) => {
  return prisma.registrationForm.findMany({
    where: {
      shop,
      ...(status
        ? {
            status,
          }
        : {}),
    },
    orderBy: {
      id: "desc",
    },
  });
};

export const deleteForm = async (shop: string, id: number) => {
  await prisma.registrationForm.delete({
    where: {
      shop,
      id,
    },
  });
};

export const updateFormStatus = async (
  shop: string,
  id: number,
  status: boolean,
) => {
  return await prisma.registrationForm.update({
    where: {
      shop,
      id,
    },
    data: {
      status,
    },
  });
};

export async function updateFormsMetafield(shop: string, admin: any) {
  const forms = await getAllForms(shop);
  await upsertAppMetafields({
    graphql: admin.graphql,
    key: "setting-registration-form",
    value: JSON.stringify(forms),
    namespace: "setting",
    type: "json",
  });
}

export async function getAllB2bCustomers(shop: string) {
  return prisma.b2bCustomer.findMany({
    where: {
      shop,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}

export async function rejectB2bCustomers(shop: string, ids: number[]) {
  await prisma.b2bCustomer.updateMany({
    where: {
      shop,
      id: {
        in: ids,
      },
      status: "pending",
    },
    data: {
      status: "rejected",
    },
  });
}

export async function deleteB2bCustomers(shop: string, ids: number[]) {
  await prisma.b2bCustomer.deleteMany({
    where: {
      shop,
      id: {
        in: ids,
      },
    },
  });
}

export async function getB2bCustomersById(shop: string, ids: number[]) {
  return await prisma.b2bCustomer.findMany({
    where: {
      shop,
      id: {
        in: ids,
      },
    },
  });
}

export const createShopifyCustomer = async (
  email: string,
  password: string,
  storefront: any,
) => {
  const res = await storefront.graphql(
    `mutation customerCreate($input: CustomerCreateInput!) {
    customerCreate(input: $input) {
      customer {
        id
      }
      customerUserErrors {
        field
        message
        code
      }
      userErrors {
      field
      message
    }
    }
  }`,
    {
      variables: {
        input: {
          email,
          password,
        },
      },
    },
  );

  const resJson = await res.json();

  console.log("🚀 createShopifyCustomer", JSON.stringify(resJson));

  return resJson.data.customerCreate.customer.id;
};

export const getShopifyCustomerNote = async (
  admin: any,
  shopifyCustomerId: string,
): Promise<string> => {
  try {
    const res = await admin.graphql(
      `query GetCustomerNote($id: ID!) {
        customer(id: $id) {
          note
        }
      }`,
      {
        variables: { id: shopifyCustomerId },
      },
    );

    const data = await res.json();
    return data?.data?.customer?.note || "";
  } catch (error) {
    console.error("Error getting customer note:", error);
    return "";
  }
};

export const updateShopifyCustomer = async ({
  admin,
  shopifyCustomerId,
  firstName,
  lastName,
  company,
  address,
  city,
  postalCode,
  // phoneNumber,
  note,
  tags,
  exemptTax,
  preserveMerchantNote = true,
}: {
  admin: any;
  shopifyCustomerId: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  // phoneNumber?: string;
  note?: string;
  tags?: string[];
  exemptTax?: boolean;
  preserveMerchantNote?: boolean;
}): Promise<string[]> => {
  try {
    let finalNote = note;

    // If preserveMerchantNote is true and we have a new note, merge with existing
    if (preserveMerchantNote && note !== undefined) {
      const currentNote = await getShopifyCustomerNote(
        admin,
        shopifyCustomerId,
      );
      const { merchantNote } = parseShopifyNote(currentNote);

      finalNote = mergeShopifyNote(merchantNote, note);
    }

    const res = await admin.graphql(
      `mutation updateCustomer($input: CustomerInput!) {
      customerUpdate(input: $input) {
        customer {
          id
        }
        userErrors {
          message
          field
        }
      }
    }`,
      {
        variables: {
          input: {
            id: shopifyCustomerId,
            ...(firstName ? { firstName } : {}),
            ...(lastName ? { lastName } : {}),
            // ...(phoneNumber ? { phone: phoneNumber } : {}),
            addresses: {
              ...(company ? { company } : {}),
              ...(city ? { city } : {}),
              ...(postalCode ? { zip: postalCode } : {}),
              ...(address ? { address1: address } : {}),
            },
            ...(finalNote !== undefined ? { note: finalNote } : {}),
            ...(tags ? { tags: tags?.join(",") } : {}),
            ...(exemptTax ? { taxExempt: exemptTax } : {}),
          },
        },
      },
    );

    return (await res.json()).data.customerUpdate.userErrors.map(
      (err: any) => `${err.field?.[0]}: ${err.message}`,
    );
  } catch (error) {
    console.error("💥 Error in updateShopifyCustomer:", error);
    throw error;
  }
};

export const deleteShopifyCustomer = async (
  shopifyCustomerId: string,
  admin: any,
) => {
  try {
    await admin.graphql(
      `mutation customerDelete($id: ID!) {
      customerDelete(input: {id: $id}) {
        deletedCustomerId
      }
    }`,
      {
        variables: {
          id: shopifyCustomerId,
        },
      },
    );
  } catch (error) {
    console.error(
      `Error deleting customer with id ${shopifyCustomerId}`,
      error,
    );
  }
};

export async function getShopifyCustomersByEmail(
  emails: string[],
  admin: any,
): Promise<{ email: string; id: string; tags: string[] }[]> {
  const allCustomers: { email: string; id: string; tags: string[] }[] = [];
  let hasNextPage = true;
  let cursor: string | null = null;

  const batchSize = 125;
  const emailBatches = [];
  for (let i = 0; i < emails.length; i += batchSize) {
    emailBatches.push(emails.slice(i, i + batchSize));
  }

  for (const emailBatch of emailBatches) {
    const queryString = emailBatch
      .map((email) => "email:" + email.toLowerCase())
      .join(" OR ");

    while (hasNextPage) {
      const res: any = await admin.graphql(
        `query ($query: String, $after: String) {
          customers(first: 250, query: $query, after: $after) {
            pageInfo {
              hasNextPage
              endCursor
            }
            nodes {
              email,
              id,
              tags
            }
          }
        }`,
        {
          variables: {
            query: queryString,
            after: cursor,
          },
        },
      );

      const data: any = (await res.json()).data.customers;
      allCustomers.push(...data.nodes);

      hasNextPage = data.pageInfo.hasNextPage;
      cursor = data.pageInfo.endCursor;
    }

    hasNextPage = true;
    cursor = null;
  }

  return allCustomers.filter((customer) =>
    emails.includes(customer.email.toLowerCase()),
  );
}

export async function upsertShopifyCustomers({
  customers,
  admin,
  storefront,
  emailTemplate,
  shopName,
  shopEmail,
  shop,
}: {
  customers: B2bCustomer[];
  admin: any;
  storefront: any;
  emailTemplate?: B2bEmail;
  shopName: string;
  shopEmail: string;
  shop: string;
}) {
  try {
    // Step 1: Get existing Shopify customers
    const customerEmails = customers.map((customer) =>
      customer.email.toLowerCase(),
    );

    const existingShopifyCustomers = await getShopifyCustomersByEmail(
      customerEmails,
      admin,
    );
    const errors: { email: string; msg: string; error?: string }[] = [];

    // Step 2: Process customers in batches with concurrency control
    const batches: B2bCustomer[][] = [];

    for (let i = 0; i < customers.length; i += SHOPIFY_SYNC_BATCH_SIZE) {
      batches.push(customers.slice(i, i + SHOPIFY_SYNC_BATCH_SIZE));
    }

    for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
      const batch = batches[batchIndex];

      const batchPromises = batch.map(async (customer: any) => {
        try {
          const customerData: any = {
            note: {},
          };

          // Get full answers
          const fullAnswers = getFullAnswers(customer);

          // Process answers into customer data
          fullAnswers
            .filter((answer) => answer.value)
            .forEach(({ config: { saveAs, label }, value, type }) => {
              if (saveAs === "note" || saveAs === "phoneNumber") {
                customerData.note[htmlToText(label)] =
                  type === "termAndCondition"
                    ? value
                      ? "Check"
                      : "Uncheck"
                    : value;
              } else customerData[saveAs] = value;
            });

          // Check for existing Shopify customer
          const existingShopifyCustomer = existingShopifyCustomers.find(
            (i) => i.email.toLowerCase() === customer.email.toLowerCase(),
          );

          let shopifyCustomerId: any = existingShopifyCustomer?.id;

          // Create Shopify customer if not exists
          if (!existingShopifyCustomer) {
            const password = customerData.password || "abc@123";
            shopifyCustomerId = await createShopifyCustomer(
              customer.email,
              customerData.password
                ? (customerData.password as string).trim()
                : "abc@123",
              storefront,
            );
          }

          // Prepare note
          let note = "";
          if (Object.keys(customerData.note).length > 0) {
            note =
              "---------snap-b2b-------\n" +
              Object.keys(customerData.note)
                .map((key) => {
                  const value = customerData.note[key];
                  if (
                    typeof value === "object" &&
                    value !== null &&
                    value.value
                  ) {
                    return `${key}: ${value.value}`;
                  }
                  return `${key}: ${value}`;
                })
                .join("\n") +
              "\n---------snap-b2b-------";
          }

          // Merge tags: Combine existing Shopify tags with form tags
          let mergedTags: string[] | undefined = undefined;

          // Collect all tags to merge
          const tagsToMerge: string[] = [];

          // Add customer's current form tag
          const currentFormTag =
            customer.form.customerTag && customer.form.customerTag.trim()
              ? customer.form.customerTag.trim()
              : null;
          if (currentFormTag) tagsToMerge.push(currentFormTag);

          // Add import form tag if exists (from override OFF scenario)
          const importFormTag = (customer as any)._importFormTag;
          if (importFormTag && importFormTag.trim()) {
            tagsToMerge.push(importFormTag.trim());
          }

          if (existingShopifyCustomer) {
            // Get existing tags from Shopify
            const existingTags = existingShopifyCustomer.tags || [];

            if (tagsToMerge.length > 0) {
              // Merge: existing tags + all new tags (deduplicate)
              const tagSet = new Set([...existingTags, ...tagsToMerge]);
              mergedTags = Array.from(tagSet);
            } else {
              // Keep existing tags
              mergedTags = existingTags.length > 0 ? existingTags : undefined;
            }
          } else {
            // New customer: use collected tags
            mergedTags = tagsToMerge.length > 0 ? tagsToMerge : undefined;
          }

          // Update Shopify customer
          const updateParams = {
            admin,
            shopifyCustomerId,
            ...customerData,
            note,
            tags: mergedTags,
            exemptTax: customer.form.exemptTax === "yes",
          };

          const updateErrors = await updateShopifyCustomer(updateParams);

          // Handle update result
          if (updateErrors.length > 0) {
            return {
              success: false,
              email: customer.email,
              error: updateErrors.join(", "),
            };
          }

          // Update B2B customer status
          await prisma.b2bCustomer.update({
            where: { id: customer.id },
            data: { status: "approved" },
          });

          // Send email if template exists
          if (emailTemplate) {
            sendB2bEmail({
              customer,
              emailTemplate,
              shopName,
              shopEmail,
              shop,
            });
          }

          // Trigger Shopify flow
          const customerId = +shopifyCustomerId.split("/").pop();
          triggerShopifyFlow(admin, "approve-customer", {
            customer_id: customerId,
          });

          return { success: true, email: customer.email };
        } catch (error) {
          console.error(
            `Error processing customer ${customer.email}:`,
            error instanceof Error ? error.message : error,
          );
          return {
            success: false,
            email: customer.email,
            error: error instanceof Error ? error.message : "Unknown error",
          };
        }
      });

      // Wait for batch to complete
      const batchResults = await Promise.all(batchPromises);

      // Collect errors
      batchResults.forEach((result) => {
        if (!result.success) {
          errors.push({
            email: result.email,
            msg: result.error || "Unknown error",
          });
        }
      });
    }

    return errors;
  } catch (error) {
    throw error;
  }
}

export async function triggerShopifyFlow(
  admin: any,
  triggerHandle: string,
  payload: Record<string, any>,
) {
  try {
    const response = await admin.graphql(
      `#graphql
      mutation flowTriggerReceive($handle: String, $payload: JSON) {
        flowTriggerReceive(handle: $handle, payload: $payload) {
          userErrors {
            field
            message
          }
        }
      }`,
      {
        variables: {
          handle: triggerHandle,
          payload,
        },
      },
    );

    const data = await response.json();
    console.info("triggerShopifyFlow", JSON.stringify(data.data));

    return data;
  } catch (error) {
    throw error;
  }
}

export async function removeShopifyCustomerTag({
  customers,
  admin,
}: {
  customers: B2bCustomer[];
  admin: any;
}) {
  const shopifyCustomers = await getShopifyCustomersByEmail(
    customers.map((customer) => customer.email),
    admin,
  );

  for (const shopifyCustomer of shopifyCustomers) {
    try {
      const customer = customers.find((i) => i.email === shopifyCustomer.email);
      if (customer?.form?.autoTag) {
        const newTags = shopifyCustomer.tags.filter(
          (tag) => tag !== customer.form.customerTag,
        );
        await updateShopifyCustomer({
          admin,
          shopifyCustomerId: shopifyCustomer.id,
          tags: newTags,
        });
      }
    } catch (error) {
      console.error(error);
    }
  }
}

export const updatePageMetafield = async (
  admin: any,
  pageId: string,
  data: any,
) => {
  await admin.graphql(
    `#graphql
mutation MetafieldsSet($metafields: [MetafieldsSetInput!]!) {
  metafieldsSet(metafields: $metafields) {
    userErrors {
      field
      message
      code
    }
  }
}
`,
    {
      variables: {
        metafields: [
          {
            ownerId: pageId,
            namespace: "snap-b2b",
            key: "config",
            type: "json",
            value: JSON.stringify(data),
          },
        ],
      },
    },
  );
};

export const updateRegistrationFormIdsMetafield = async (
  shop: string,
  graphql: Graphql,
) => {
  upsertAppMetafieldsV2({
    graphql,
    metafields: [
      {
        key: "registrationFormIds",
        namespace: "setting",
        type: "json",
        value: JSON.stringify(
          (
            await prisma.registrationForm.findMany({
              where: {
                shop,
              },
              select: {
                id: true,
              },
            })
          ).map((p) => p.id),
        ),
      },
    ],
  });
};

export async function customImportCustomerFromExcel(
  rowData: any[],
  shop: string,
) {
  for (const element of rowData) {
    const defaultForm = {
      id: 775,
      shop,
      rules: [],
      title: "SFBike Bayilik Kayıt Formu",
      handle: "bayilik-kayit-formu",
      pageId: "112872849586",
      status: true,
      autoTag: true,
      approval: "manual",
      formName: "SFBike Bayilik Kayıt Formu",
      subTitle: "Aşağıdaki formu doldurarak SFBike Bayilik hesabına kaydolun.",
      template: "basic",
      createdAt: "2025-08-25T10:39:19.960Z",
      ctaButton: "Gönder",
      exemptTax: "no",
      questions: [
        {
          id: 1554453170629000,
          type: "textResponse",
          config: {
            label: "İsim",
            saveAs: "firstName",
            required: true,
            hideLabel: false,
            columnWidth: "50",
            description: "",
            placeholder: "",
            errorMessage: "",
          },
        },
        {
          id: 1435510002309000,
          type: "textResponse",
          config: {
            label: "Soyisim",
            saveAs: "lastName",
            required: true,
            hideLabel: false,
            columnWidth: "50",
            description: "",
            placeholder: "",
            errorMessage: "",
          },
        },
        {
          id: 4486454551680000,
          type: "textResponse",
          config: {
            label: "Email",
            saveAs: "email",
            required: true,
            hideLabel: false,
            columnWidth: "50",
            description: "",
            placeholder: "",
            errorMessage: "",
          },
        },
        {
          id: 4601668704200000,
          type: "textResponse",
          config: {
            label: "Telefon",
            saveAs: "phoneNumber",
            required: true,
            hideLabel: false,
            columnWidth: "50",
            description: "",
            placeholder: "",
            errorMessage: "",
          },
        },
        {
          id: 1633828661447000,
          type: "textResponse",
          config: {
            label: "Şirket Adı",
            saveAs: "company",
            required: true,
            hideLabel: false,
            columnWidth: "100",
            description: "",
            placeholder: "",
            errorMessage: "",
          },
        },
        {
          id: 1326681977137000,
          type: "textResponse",
          config: {
            label: "Adres",
            saveAs: "address",
            required: true,
            hideLabel: false,
            columnWidth: "100",
            description: "",
            placeholder: "",
            errorMessage: "",
          },
        },
        {
          id: 9053068010540000,
          type: "textResponse",
          config: {
            label: "Şehir",
            saveAs: "city",
            required: true,
            hideLabel: false,
            columnWidth: "50",
            description: "",
            placeholder: "",
            errorMessage: "",
          },
        },
        {
          id: 9301767733700000,
          type: "textResponse",
          config: {
            label: "İlçe",
            saveAs: "city",
            required: true,
            hideLabel: false,
            columnWidth: "50",
            description: "",
            placeholder: "",
            errorMessage: "",
          },
        },
        {
          id: 6414050924630000,
          type: "textResponse",
          config: {
            label: "Vergi Dairesi",
            saveAs: "note",
            required: true,
            validate: "none",
            hideLabel: false,
            columnWidth: "50",
            description: "",
            placeholder: "",
            errorMessage: "",
          },
        },
        {
          id: 9779366301530000,
          type: "textResponse",
          config: {
            label: "Vergi Numarası",
            saveAs: "note",
            required: true,
            validate: "none",
            hideLabel: false,
            columnWidth: "50",
            description: "",
            placeholder: "",
            errorMessage: "",
          },
        },
      ],
      updatedAt: "2025-08-26T07:48:17.270Z",
      lastStatus: null,
      nextButton: null,
      customerTag: "Onaylanan Toptancı",
      previosButton: null,
      submitMessage: "Teşekkürler! Başvurunuz kaydedildi.",
      appearanceSettings: {
        fontSize: "15",
        formWidth: "1300",
        fontWeight: "bold",
        labelColor: "#1A5455",
        headingColor: "#1A5455",
        backgroundType: "solid",
        inputFieldColor: "#000000",
        backgroundColor1: "#FFFFFF",
        backgroundColor2: "#E2D1C3",
        primaryButtonColor: "#1C8A8E",
        secondaryButtonColor: "#FFFFFF",
      },
    };

    const defaultAnswer = [
      { id: 1554453170629000, value: element.firstName },
      { id: 1435510002309000, value: element.lastName },
      { id: 4486454551680000, value: element.email },
      { id: 4601668704200000, value: element.phone },
      { id: 1633828661447000, value: element.companyName },
      { id: 1326681977137000, value: element.address },
      { id: 9053068010540000, value: element.city },
      { id: 9301767733700000, value: element.district },
      { id: 6414050924630000, value: element.taxOffice },
      { id: 9779366301530000, value: element.taxNumber },
    ];

    await prisma.b2bCustomer.upsert({
      where: {
        shop_email: {
          shop,
          email: element.email,
        },
      },
      create: {
        shop,
        email: element.email,
        status: "pending",
        form: defaultForm,
        answers: defaultAnswer,
      },
      update: {
        shop,
        email: element.email,
        status: "pending",
        form: defaultForm,
        answers: defaultAnswer,
      },
    });
  }
}

// --- Import Customers ---

// Upload file from external URL to Shopify CDN
async function processExternalUrlUpload(
  url: string,
  admin: any,
): Promise<{ fileName: string; shopifyUrl: string }> {
  const fileName =
    url.split("/").pop()?.split("?")[0] || `import-${Date.now()}`;

  try {
    const response = await fetch(url);
    if (!response.ok) return { fileName, shopifyUrl: url };

    const buffer = Buffer.from(await response.arrayBuffer());
    const fileMock = {
      name: fileName,
      type: response.headers.get("content-type") || "application/octet-stream",
      size: buffer.length,
    } as File;

    const result = await uploadFileToShopify(buffer, admin, fileMock);
    return { fileName, shopifyUrl: result?.url || url };
  } catch (error) {
    return { fileName, shopifyUrl: url };
  }
}

// Build Question Map
function buildQuestionMap(questions: any[]): Map<string, QuestionMeta> {
  const questionMap = new Map<string, QuestionMeta>();

  questions.forEach((q: any) => {
    const label = q.config?.label || `Question ${q.id}`;
    const cleanLabel = stripHtml(label);
    const normalizedLabel = normalizeKey(cleanLabel);

    questionMap.set(normalizedLabel, {
      id: q.id,
      label: cleanLabel,
      required: q.config?.required === true,
      type: q.type,
      saveAs: q.config?.saveAs || "note",
      options: q.config?.options || [],
      dropType: q.config?.dropType,
    });
  });

  return questionMap;
}

// Build Column Mapping
function buildColumnMapping(
  firstRow: Record<string, unknown>,
  questionMap: Map<string, QuestionMeta>,
): ColumnMapping {
  const mapping: ColumnMapping = [];

  Object.keys(firstRow).forEach((header) => {
    const normalized = normalizeKey(header);
    const question = questionMap.get(normalized);

    if (question) {
      mapping.push({
        header,
        normalizedHeader: normalized,
        question,
      });
    }
  });

  return mapping;
}

// Validate and Transform Row
function validateRow(
  row: Record<string, unknown>,
  rowNumber: number,
  columnMapping: ColumnMapping,
  questionMap: Map<string, QuestionMeta>,
): {
  valid: boolean;
  email?: string;
  answers?: Array<{ id: number; value: any }>;
  errors?: string[];
} {
  const errors: string[] = [];

  // 1. Validate email format
  const emailKey = Object.keys(row).find((k) =>
    normalizeKey(k).includes("email"),
  );
  const email = emailKey ? String(row[emailKey] || "").trim() : "";

  if (!email || !isValidEmail(email)) {
    return {
      valid: false,
      email: email || "(no email)",
      errors: ["Invalid or missing email address"],
    };
  }

  // 2. Validate required fields have values
  columnMapping.forEach(({ header, question }) => {
    if (question.required) {
      const value = row[header];
      if (isEmptyValue(value)) {
        errors.push(`Missing required field: ${question.label}`);
      }
    }
  });

  if (errors.length > 0) {
    return { valid: false, email, errors };
  }

  // 3. Validate & transform all fields
  const answers: Array<{ id: number; value: any }> = [];

  // Process all questions in the form
  questionMap.forEach((question) => {
    const columnMatch = columnMapping.find(
      (col) => col.question.id === question.id,
    );
    let value = columnMatch ? row[columnMatch.header] : undefined;

    if (isEmptyValue(value) && !question.required) {
      switch (question.type) {
        case "checkbox":
        case "fileUpload":
          answers.push({ id: question.id, value: [] });
          break;
        case "termAndCondition":
          answers.push({ id: question.id, value: false });
          break;
        default:
          answers.push({ id: question.id, value: "" });
      }
      return;
    }

    // Validate password (>= 8 chars)
    if (question.saveAs === "password" && !isEmptyValue(value)) {
      const passwordStr = String(value).trim();
      if (passwordStr.length < 8) {
        errors.push(
          `${question.label}: Password must be at least 8 characters long`,
        );
        return;
      }
    }

    // Validate & transform based on field type
    let transformedValue: any = value;

    switch (question.type) {
      case "dropdown": {
        // Handle country dropdown: convert country name to country code
        if (question.dropType === "country") {
          if (!isEmptyValue(value)) {
            const valueStr = String(value).trim();
            const allCountries = getCountries();

            // Try to find by code first (case insensitive)
            let country = allCountries.find(
              (c) => c.code.toLowerCase() === valueStr.toLowerCase(),
            );

            // If not found, try to find by name (case insensitive)
            if (!country) {
              country = allCountries.find(
                (c) => c.name.toLowerCase() === valueStr.toLowerCase(),
              );
            }

            if (country) {
              transformedValue = country.code;
            } else {
              errors.push(`${question.label}: Invalid country "${valueStr}"`);
              return;
            }
          }
          break;
        }

        // Handle state dropdown: convert state name to zone code
        if (question.dropType === "state") {
          if (!isEmptyValue(value)) {
            // Find country value from current row
            const countryQuestion = Array.from(questionMap.values()).find(
              (q) => q.dropType === "country",
            );

            if (countryQuestion) {
              const countryHeader = Object.keys(row).find(
                (k) => normalizeKey(k) === normalizeKey(countryQuestion.label),
              );
              const countryValue = countryHeader ? row[countryHeader] : null;

              if (countryValue) {
                const countryStr = String(countryValue).trim();
                const allCountries = getCountries();

                // Find country by code or name
                let country = allCountries.find(
                  (c) => c.code.toLowerCase() === countryStr.toLowerCase(),
                );
                if (!country) {
                  country = allCountries.find(
                    (c) => c.name.toLowerCase() === countryStr.toLowerCase(),
                  );
                }

                if (country && country.zones && country.zones.length > 0) {
                  const valueStr = String(value).trim();

                  // Try to find by zone code first
                  let zone = country.zones.find(
                    (z: any) => z.code.toLowerCase() === valueStr.toLowerCase(),
                  );

                  // If not found, try to find by zone name
                  if (!zone) {
                    zone = country.zones.find(
                      (z: any) =>
                        z.name.toLowerCase() === valueStr.toLowerCase(),
                    );
                  }

                  if (zone) {
                    transformedValue = zone.code;
                  } else {
                    errors.push(
                      `${question.label}: Invalid state/region "${valueStr}" for country "${country.name}"`,
                    );
                    return;
                  }
                } else {
                  transformedValue = "";
                }
              } else {
                transformedValue = "";
              }
            } else {
              transformedValue = "";
            }
          }
          break;
        }

        // Validate dropdown: must match one option
        if (!isEmptyValue(value)) {
          const dropdownResult = validateSingleOption(
            value,
            question.options,
            question.label,
          );
          if (!dropdownResult.valid) {
            errors.push(dropdownResult.error!);
            return;
          }
          transformedValue = dropdownResult.transformedValue;
        }
        break;
      }

      case "multipleChoice": {
        // Validate multiple choice: must match one option
        if (!isEmptyValue(value)) {
          const multipleChoiceResult = validateSingleOption(
            value,
            question.options,
            question.label,
          );
          if (!multipleChoiceResult.valid) {
            errors.push(multipleChoiceResult.error!);
            return;
          }
          transformedValue = multipleChoiceResult.transformedValue;
        }
        break;
      }

      case "checkbox": {
        // Validate checkbox: all values must match options
        if (!isEmptyValue(value)) {
          const checkboxResult = validateMultipleOptions(
            value,
            question.options,
            question.label,
          );
          if (!checkboxResult.valid) {
            errors.push(checkboxResult.error!);
            return;
          }
          transformedValue = checkboxResult.transformedValue;
        }
        break;
      }

      case "termAndCondition":
        transformedValue = normalizeTermConditionValue(value);
        break;

      case "fileUpload":
        // Transform URL to {value: filename, urls: [url]} format
        if (typeof value === "string" && value.startsWith("http")) {
          const fileName = value.split("/").pop()?.split("?")[0] || value;
          transformedValue = { value: fileName, urls: [value] };
        } else if (!isEmptyValue(value)) {
          transformedValue = value;
        } else {
          transformedValue = [];
        }
        break;

      default:
        transformedValue = value;
        break;
    }

    // Always add to answers to ensure field shows in detail/edit
    answers.push({ id: question.id, value: transformedValue });
  });

  if (errors.length > 0) {
    return { valid: false, email, errors };
  }

  return { valid: true, email, answers };
}

// Send Notification Emails
function sendImportNotificationEmails(
  savedCustomers: any[],
  customerStatus: string,
  emailOptions: {
    pendingEmailTemplate?: B2bEmail;
    approvedEmailTemplate?: B2bEmail;
    shopName: string;
    shopEmail: string;
  },
  shop: string,
) {
  const emailTemplate =
    customerStatus === "pending"
      ? emailOptions.pendingEmailTemplate
      : emailOptions.approvedEmailTemplate;

  if (!emailTemplate) return;

  savedCustomers.forEach((customer) => {
    try {
      sendB2bEmail({
        customer: customer as any,
        emailTemplate,
        shopName: emailOptions.shopName,
        shopEmail: emailOptions.shopEmail,
        shop,
      });
    } catch (error) {
      console.error(
        `Failed to send email to ${customer.email}:`,
        error instanceof Error ? error.message : error,
      );
    }
  });
}

// Save to Database in Batches
async function saveCustomersToDatabase(
  shop: string,
  form: any,
  validCustomers: Array<{
    email: string;
    answers: Array<{ id: number; value: any }>;
    rowNumber: number;
  }>,
  customerStatus: string,
  overrideExisting: boolean = true,
): Promise<{
  success: number;
  failed: number;
  errors: Array<{ row: number; email: string; reason: string }>;
  savedCustomers: any[];
}> {
  const result = {
    success: 0,
    failed: 0,
    errors: [] as Array<{ row: number; email: string; reason: string }>,
    savedCustomers: [] as any[],
  };

  const batches: (typeof validCustomers)[] = [];

  for (let i = 0; i < validCustomers.length; i += DB_SAVE_BATCH_SIZE) {
    batches.push(validCustomers.slice(i, i + DB_SAVE_BATCH_SIZE));
  }

  for (const batch of batches) {
    const batchPromises = batch.map(async (customer) => {
      try {
        // Check if customer already exists
        const existingCustomer = await prisma.b2bCustomer.findUnique({
          where: {
            shop_email: {
              shop,
              email: customer.email,
            },
          },
        });

        let savedCustomer;

        if (existingCustomer) {
          // Customer exists - apply override logic
          if (overrideExisting) {
            // Override checked: UPDATE data
            savedCustomer = await prisma.b2bCustomer.update({
              where: {
                shop_email: {
                  shop,
                  email: customer.email,
                },
              },
              data: {
                form: form as any,
                answers: customer.answers as any,
                // Preserve approved status
                ...(existingCustomer.status === "approved"
                  ? {}
                  : { status: customerStatus as any }),
              },
            });
          } else {
            // Override unchecked: KEEP existing data completely (form + answers + status)
            // Track the new form tag for merging during Shopify sync
            savedCustomer = {
              ...existingCustomer,
              _importFormTag: form.customerTag || null, // Track new form tag for sync
              _isUnchanged: true, // Mark as unchanged - don't send email
            } as any;
          }
        } else {
          // New customer - create
          savedCustomer = await prisma.b2bCustomer.create({
            data: {
              shop,
              email: customer.email,
              status: customerStatus as any,
              form: form as any,
              answers: customer.answers as any,
            },
          });
        }

        return { success: true, rowNumber: customer.rowNumber, savedCustomer };
      } catch (error: any) {
        return {
          success: false,
          rowNumber: customer.rowNumber,
          email: customer.email,
          error: error.message || "Database error",
        };
      }
    });

    const batchResults = await Promise.all(batchPromises);

    batchResults.forEach((res) => {
      if (res.success) {
        result.success++;
        result.savedCustomers.push(res.savedCustomer);
      } else {
        result.failed++;
        result.errors.push({
          row: res.rowNumber,
          email: res.email || "(no email)",
          reason: res.error || "Unknown error",
        });
      }
    });
  }

  return result;
}

export async function getOrCreateDefaultImportForm(
  shop: string,
  admin: any,
  session: any,
  options?: {
    autoTag?: boolean;
    customTag?: string;
    autoApprove?: boolean;
  },
) {
  // Check if default form already exists in database
  let form = await prisma.registrationForm.findFirst({
    where: { shop, handle: SYSTEM_DEFAULT_FORM_HANDLE },
  });

  // If form exists and has valid pageId, optionally update settings and return
  if (form && form.pageId && form.pageId !== "0") {
    // If options provided, update form settings to match current import preferences
    if (options) {
      const tag = options.autoTag
        ? "snap-b2b"
        : options.customTag?.trim() || "";
      const approval = options.autoApprove ? "auto" : "manual";

      // Update form settings if they differ from current options
      if (
        form.approval !== approval ||
        form.autoTag !== !!tag ||
        form.customerTag !== tag
      ) {
        form = await prisma.registrationForm.update({
          where: { id: form.id },
          data: {
            approval,
            autoTag: !!tag,
            customerTag: tag,
          },
        });

        // Update metafields after settings change
        if (admin) {
          try {
            await updatePageMetafield(
              admin,
              "gid://shopify/Page/" + form.pageId,
              {
                type: "registration",
                form,
              },
            );
            await updateFormsMetafield(shop, admin);
          } catch (error) {
            console.error(
              "Failed to update metafields after settings change:",
              error,
            );
          }
        }
      }
    }
    return form;
  }

  // Determine initial settings from options or use defaults
  const tag = options?.autoTag ? "snap-b2b" : options?.customTag?.trim() || "";
  const approval = options?.autoApprove !== false ? "auto" : "manual";

  // Create Shopify page for the default form
  let pageId = "0";
  try {
    if (admin && session) {
      pageId = String(
        await upsertPage({
          admin,
          session,
          title: "Default Form",
          handle: SYSTEM_DEFAULT_FORM_HANDLE,
          bodyHtml: '<div id="sb2b-page-content"></div>',
          templateSuffix: "b2b-registration",
        }),
      );
    }
  } catch (error) {
    console.error("Failed to create Shopify page for default form:", error);
    // Continue with pageId = "0" if page creation fails
  }

  // Create or update the form in database
  if (form) {
    // Form exists but has no valid page, update it
    form = await prisma.registrationForm.update({
      where: { id: form.id },
      data: {
        pageId,
        approval,
        autoTag: !!tag,
        customerTag: tag,
        status: false, // Keep deactivated by default
      },
    });
  } else {
    // Create new form
    form = await prisma.registrationForm.create({
      data: {
        shop,
        title: "Default Form",
        formName: "Default Form",
        handle: SYSTEM_DEFAULT_FORM_HANDLE,
        status: false, // Deactivated by default
        template: "basic",
        approval,
        autoTag: !!tag,
        customerTag: tag,
        ctaButton: "Submit",
        submitMessage: "Your form has been recorded!",
        questions: DEFAULT_IMPORT_QUESTIONS,
        rules: [],
        appearanceSettings: {},
        pageId,
        exemptTax: "no",
      },
    });
  }

  // Update metafields for theme integration if page was created
  if (pageId !== "0" && admin) {
    try {
      await updatePageMetafield(admin, "gid://shopify/Page/" + pageId, {
        type: "registration",
        form,
      });

      // Update app metafield with all forms for theme extension
      await updateFormsMetafield(shop, admin);

      // Update registration form IDs metafield
      await updateRegistrationFormIdsMetafield(shop, admin.graphql);
    } catch (error) {
      console.error("Failed to update metafields:", error);
    }
  }

  return form;
}

// Import Function
export async function processCustomerImportBatch(
  shop: string,
  formId: number | null,
  rawData: Record<string, unknown>[],
  emailOptions?: {
    pendingEmailTemplate?: B2bEmail;
    approvedEmailTemplate?: B2bEmail;
    shopName: string;
    shopEmail: string;
  },
  admin?: any,
  session?: any,
  importOptions?: {
    autoTag?: boolean;
    customTag?: string;
    autoApprove?: boolean;
    overrideExisting?: boolean;
  },
): Promise<ImportBatchResult> {
  const result: ImportBatchResult = {
    success: 0,
    failed: 0,
    errors: [],
  };

  // Load form configuration
  let form: any = null;

  if (formId) {
    form = await prisma.registrationForm.findFirst({
      where: { shop, id: formId },
    });
  }

  // Only create default form if app has no forms
  if (!form) {
    const formCount = await prisma.registrationForm.count({ where: { shop } });
    if (formCount === 0) {
      form = await getOrCreateDefaultImportForm(
        shop,
        admin,
        session,
        importOptions,
      );
    }
  }

  if (!form) {
    throw new Error(`Form not found and could not create default form.`);
  }

  const formData = form as any;
  const questions = formData.questions || [];

  // Build question map and column mapping for optimization
  const questionMap = buildQuestionMap(questions);
  const columnMapping =
    rawData.length > 0 ? buildColumnMapping(rawData[0], questionMap) : [];

  // Upload external file URLs to Shopify CDN
  if (admin && rawData.length > 0) {
    const fileUploadQuestions = questions.filter(
      (q: any) => q.type === "fileUpload",
    );

    if (fileUploadQuestions.length > 0) {
      const fileUploads: Array<{
        rowIndex: number;
        header: string;
        url: string;
      }> = [];

      rawData.forEach((row, rowIndex) => {
        fileUploadQuestions.forEach((q: any) => {
          const header = Object.keys(row).find(
            (k) => normalizeKey(k) === normalizeKey(q.config?.label),
          );
          const value = row[header || ""];
          if (header && typeof value === "string" && value.startsWith("http")) {
            fileUploads.push({ rowIndex, header, url: value });
          }
        });
      });

      // Batch upload files to Shopify
      for (let i = 0; i < fileUploads.length; i += FILE_UPLOAD_BATCH_SIZE) {
        const batch = fileUploads.slice(i, i + FILE_UPLOAD_BATCH_SIZE);
        const results = await Promise.all(
          batch.map(async ({ rowIndex, header, url }) => {
            const { fileName, shopifyUrl } = await processExternalUrlUpload(
              url,
              admin,
            );
            return { rowIndex, header, fileName, shopifyUrl };
          }),
        );

        results.forEach(({ rowIndex, header, fileName, shopifyUrl }) => {
          rawData[rowIndex][header] = { value: fileName, urls: [shopifyUrl] };
        });
      }
    }
  }

  // Validate & transform each row
  const validCustomers: Array<{
    email: string;
    answers: Array<{ id: number; value: any }>;
    rowNumber: number;
  }> = [];

  rawData.forEach((row, index) => {
    const rowNumber = index + 1;
    const validationResult = validateRow(
      row,
      rowNumber,
      columnMapping,
      questionMap,
    );

    if (!validationResult.valid) {
      result.failed++;
      result.errors.push({
        row: rowNumber,
        email: validationResult.email!,
        reason: validationResult.errors!.join(" | "),
      });
      return;
    }

    validCustomers.push({
      email: validationResult.email!.toLowerCase(),
      answers: validationResult.answers!,
      rowNumber,
    });
  });

  // Set status based on form approval
  const customerStatus = formData.approval === "auto" ? "approved" : "pending";

  // Save customers to database
  const saveResult = await saveCustomersToDatabase(
    shop,
    form,
    validCustomers,
    customerStatus,
    importOptions?.overrideExisting ?? true,
  );

  // Send notification emails
  if (emailOptions && saveResult.savedCustomers.length > 0) {
    // Filter out unchanged customers (override OFF + existing)
    const customersToNotify = saveResult.savedCustomers.filter(
      (customer: any) => !customer._isUnchanged,
    );

    if (customersToNotify.length > 0) {
      sendImportNotificationEmails(
        customersToNotify,
        customerStatus,
        emailOptions,
        shop,
      );
    }
  }

  result.success = saveResult.success;
  result.failed += saveResult.failed;
  result.errors.push(...saveResult.errors);

  return {
    ...result,
    savedCustomers: saveResult.savedCustomers,
  };
}

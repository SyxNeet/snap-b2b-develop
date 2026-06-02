import { type ActionFunctionArgs, json } from "@remix-run/node";
import { authenticate, unauthenticated } from "~/services/shopify.server";
import {
  processCustomerImportBatch,
  upsertShopifyCustomers,
} from "~/services/registration.server";
import prisma from "~/services/db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);

  const shop = session.shop;

  if (request.method !== "POST") {
    return json({ message: "Method not allowed" }, { status: 405 });
  }

  try {
    const body = await request.json();
    const { formId, data, autoTag, customTag, autoApprove, overrideExisting } =
      body;

    // Validate payload
    if (!data || !Array.isArray(data) || data.length === 0) {
      return json(
        { success: false, message: "No data provided" },
        { status: 400 },
      );
    }

    // Load email templates and merchant info
    const [emailTemplates, merchant] = await Promise.all([
      prisma.b2bEmail.findMany({
        where: {
          shop,
          type: { in: ["B2", "B3"] },
          status: true,
        },
      }),
      prisma.merchant.findFirst({
        where: { shop },
        select: { name: true, email: true },
      }),
    ]);

    const B2EmailTemplate = emailTemplates.find(({ type }) => type === "B2");
    const B3EmailTemplate = emailTemplates.find(({ type }) => type === "B3");

    // Process import (validation, file upload, DB save, email)
    const result = await processCustomerImportBatch(
      shop,
      formId ? Number(formId) : null,
      data,
      {
        pendingEmailTemplate: B2EmailTemplate as any,
        approvedEmailTemplate: B3EmailTemplate as any,
        shopName: merchant?.name || "",
        shopEmail: merchant?.email || "",
      },
      admin,
      session,
      // Pass options - autoTag/autoApprove only for default form, but overrideExisting for all
      !formId
        ? {
            autoTag: autoTag ?? true,
            customTag: customTag || "",
            autoApprove: autoApprove ?? true,
            overrideExisting: overrideExisting ?? true,
          }
        : {
            overrideExisting: overrideExisting ?? true,
          },
    );

    // Sync approved customers to Shopify
    const approvedCustomers =
      result.savedCustomers?.filter(
        (customer: any) => customer.status === "approved",
      ) || [];

    if (approvedCustomers.length > 0) {
      const { storefront } = await unauthenticated.storefront(shop);

      const shopifyErrors = await upsertShopifyCustomers({
        admin,
        customers: approvedCustomers,
        storefront,
        shopName: merchant?.name || "",
        shopEmail: merchant?.email || "",
        shop,
      });

      if (shopifyErrors.length > 0) {
        console.warn(
          "Some approved customers failed Shopify sync:",
          shopifyErrors,
        );
      }
    }

    return json({
      success: true,
      data: {
        success: result.success,
        failed: result.failed,
        errors: result.errors,
      },
    });
  } catch (error: any) {
    console.error("API Import Error:", error);
    return json(
      {
        success: false,
        message: error.message || "Internal Server Error",
      },
      { status: 500 },
    );
  }
};

import { json } from "@remix-run/node";
import {
  applyTaxExemption,
  addCustomerTags,
} from "~/services/shopify-customers.server";
import { authenticate } from "~/services/shopify.server";

/**
 * Apply tax exemption for a customer (called after VAT verification succeeds).
 * Sets customer.taxExempt via Admin API.
 * Optionally adds tags to the customer (config.autoAddTags from the tax exempt rule).
 */
export const action = async ({ request }: { request: Request }) => {
  try {
    const { session } = await authenticate.public.appProxy(request);

    if (!session) {
      return json({ error: "Unauthorized" }, { status: 401 });
    }

    if (request.method !== "POST") {
      return json({ error: "Method not allowed" }, { status: 405 });
    }

    const body = await request.json().catch(() => ({}));
    const customerId = body.customerId ?? body.customer_id;
    const taxExempt = body.taxExempt ?? body.tax_exempt;
    const tagsRaw = body.tags ?? body.autoAddTags;

    if (!customerId) {
      return json({ error: "Missing customerId" }, { status: 400 });
    }

    const idStr = String(customerId).trim();
    const customerGid = idStr.startsWith("gid://")
      ? idStr
      : `gid://shopify/Customer/${idStr}`;

    await applyTaxExemption(session.shop, idStr, taxExempt);

    const tags = Array.isArray(tagsRaw)
      ? tagsRaw.map((t) => String(t).trim()).filter(Boolean)
      : [];
    if (tags.length > 0) {
      await addCustomerTags(session.shop, customerGid, tags);
    }

    return json({ success: true });
  } catch (error) {
    return json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to apply tax exemption",
      },
      { status: 400 },
    );
  }
};

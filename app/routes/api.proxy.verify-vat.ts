import { json } from "@remix-run/node";
import { verifyVat } from "~/services/verify-vat.server";
import { authenticate } from "~/services/shopify.server";

export const action = async ({ request }: { request: Request }) => {
  try {
    const { admin } = await authenticate.public.appProxy(request);

    if (!admin) {
      return json({ error: "Unauthorized" }, { status: 401 });
    }

    if (request.method !== "POST") {
      return json({ error: "Method not allowed" }, { status: 405 });
    }

    const body = await request.json().catch(() => ({}));
    const countryIso = body.country_iso ?? body.countryIso ?? "";
    const tin = body.tin ?? body.vat_number ?? body.vatNumber ?? "";

    const result = await verifyVat({ countryIso, tin });
    return json(result);
  } catch (error) {
    return json(
      {
        valid: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 400 },
    );
  }
};

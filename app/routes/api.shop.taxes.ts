import { json, LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const accessToken = session.accessToken;
  const response = await fetch(
    "https://demo-shop-windy.myshopify.com/admin/api/2024-07/countries.json",
    {
      headers: {
        "X-Shopify-Access-Token": accessToken || "",
      },
    },
  );
  const res = await response.json();
  const countries = res.countries.map((country: any) => ({
    id: country.id,
    name: country.name,
    code: country.code,
    tax_rates: country.tax,
  }));
  return json({ countries });
};

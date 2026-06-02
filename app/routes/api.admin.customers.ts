import { type LoaderFunctionArgs } from "@remix-run/node";
import { getCustomers } from "~/services/shopify-customers.server";
import { authenticate } from "~/services/shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);

  const url = new URL(request.url);
  const searchParams = url.searchParams;
  const first = Number(searchParams.get("first")) || 10;
  const after = searchParams.get("after");
  const before = searchParams.get("before");
  const query = searchParams.get("query");

  const customers = await getCustomers(admin.graphql, {
    first: Number(first),
    after,
    before,
    query,
  });

  return customers;
};

import { type LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";
import { getAllNetTerms } from "./service.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);

  const netTerms = await getAllNetTerms(session.shop);

  return {
    netTerms: netTerms.map((item) => ({ ...item, id: item.id.toString() })),
  };
}

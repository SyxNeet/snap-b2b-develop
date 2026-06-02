import { json } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";

export async function action({ request }: { request: Request }) {
  const { admin } = await authenticate.public.appProxy(request);

  if (!admin) {
    return json({ error: "Unauthorized" }, { status: 401 });
  }

  const { productId, collectionIds } = await request.json();

  // Build dynamic GraphQL query
  const gqlQuery = `
    query CheckProductInCollections {
      ${collectionIds
        .map(
          (id: string, idx: number) => `
          collection_${idx}: collection(id: "gid://shopify/Collection/${id}") {
            id
            hasProduct(id: "gid://shopify/Product/${productId}")
          }
        `,
        )
        .join("\n")}
    }
  `;

  // Call Shopify Admin GraphQL API
  const response = await admin.graphql(gqlQuery);

  const data = await response.json();

  // Convert response to useful result
  const results = Object.values(data.data).map((item: any) => ({
    collectionId: item.id.replace("gid://shopify/Collection/", ""),
    hasProduct: item.hasProduct,
  }));

  const isInAnyCollection = results.some((r: any) => r.hasProduct === true);

  return json({ results, isInAnyCollection });
}

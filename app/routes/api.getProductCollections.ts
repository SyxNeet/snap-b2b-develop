import { authenticate } from "~/services/shopify.server";
import { json } from "@remix-run/node";

export const loader = async ({ request }: { request: Request }) => {
  const { admin } = await authenticate.admin(request);
  const url = new URL(request.url);
  const rawProductIds = url.searchParams.getAll("productId");
  const productIds =
    rawProductIds.length > 0
      ? rawProductIds.flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean)
      : [];

  if (productIds.length === 0) {
    return json(
      { error: "Missing productId query param. Provide one or more productId values." },
      { status: 400 },
    );
  }
  const response = await admin.graphql(
  `#graphql
  query GetProductsForCollections(
    $ids: [ID!]!,
    $firstProducts: Int = 20
  ) {
    nodes(ids: $ids) {
      ... on Collection {
        id
        title
        products(first: $firstProducts) {
          nodes {
            id
            title
            images(first: 1) {
              nodes {
                url
              }
            }
          }
        }
      }
    }
  }`,
  {
    variables: {
      ids: productIds,
      firstProducts: 250,
    },
  },
);
  const gqlJson = await response.json();
  const allProducts =
    gqlJson?.data?.nodes
      ?.flatMap(
        (collection: {
          products?: {
            nodes?: Array<{
              id: string;
              title: string;
              images: { nodes: Array<{ url: string }> };
            }>;
          };
        } | null) => {
        return collection?.products?.nodes ?? [];
      },
      )
      .map(
        (item: {
          id: string;
          title: string;
          images: { nodes: Array<{ url: string }> };
        }) => {
        return {
          id: item.id,
          title: item.title,
          image: item.images.nodes[0]?.url,
        };
      },
      ) ?? [];

  const deduped = Array.from(new Map(allProducts.map((p: { id: string }) => [p.id, p])).values());

  return json(deduped);
};
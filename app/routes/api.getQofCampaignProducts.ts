import { json } from "@remix-run/node";
import { buildB2bOnlyCatalog } from "~/services/b2b-only-catalog.server";
import { authenticate } from "~/services/shopify.server";

interface ProductOption {
  id: string;
  title: string;
  image: string;
}

function toProductGid(id: string): string {
  return `gid://shopify/Product/${id}`;
}

async function fetchProductsByNumericIds(
  graphql: Awaited<ReturnType<typeof authenticate.admin>>["admin"]["graphql"],
  ids: string[],
): Promise<ProductOption[]> {
  const chunkSize = 250;
  const out: ProductOption[] = [];

  for (let i = 0; i < ids.length; i += chunkSize) {
    const chunk = ids.slice(i, i + chunkSize).map(toProductGid);
    const response = await graphql(
      `
        #graphql
        query QofProductsByIds($ids: [ID!]!) {
          nodes(ids: $ids) {
            ... on Product {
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
      `,
      { variables: { ids: chunk } },
    );

    const gqlJson = (await response.json()) as {
      data?: {
        nodes?: Array<{
          id?: string;
          title?: string;
          images?: {
            nodes?: Array<{ url?: string | null } | null> | null;
          } | null;
        } | null>;
      };
    };

    const rows = gqlJson?.data?.nodes ?? [];
    for (const row of rows) {
      if (!row?.id || !row?.title) continue;
      out.push({
        id: row.id,
        title: row.title,
        image: row.images?.nodes?.[0]?.url ?? "",
      });
    }
  }

  return out;
}

async function fetchAllProducts(
  graphql: Awaited<ReturnType<typeof authenticate.admin>>["admin"]["graphql"],
): Promise<ProductOption[]> {
  const out: ProductOption[] = [];
  let hasNextPage = true;
  let endCursor: string | null = null;

  while (hasNextPage) {
    const response = await graphql(
      `
        #graphql
        query QofAllProducts($first: Int!, $after: String) {
          products(first: $first, after: $after) {
            pageInfo {
              hasNextPage
              endCursor
            }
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
      `,
      {
        variables: {
          first: 250,
          after: endCursor,
        },
      },
    );

    const gqlJson = (await response.json()) as {
      data?: {
        products?: {
          pageInfo?: {
            hasNextPage?: boolean;
            endCursor?: string | null;
          };
          nodes?: Array<{
            id?: string;
            title?: string;
            images?: {
              nodes?: Array<{ url?: string | null } | null> | null;
            } | null;
          } | null>;
        };
      };
    };

    const nodes = gqlJson?.data?.products?.nodes ?? [];
    for (const node of nodes) {
      if (!node?.id || !node?.title) continue;
      out.push({
        id: node.id,
        title: node.title,
        image: node.images?.nodes?.[0]?.url ?? "",
      });
    }

    hasNextPage = Boolean(gqlJson?.data?.products?.pageInfo?.hasNextPage);
    endCursor = gqlJson?.data?.products?.pageInfo?.endCursor ?? null;
  }

  return out;
}

export const loader = async ({ request }: { request: Request }) => {
  const { admin, session } = await authenticate.admin(request);
  const { shop } = session;
  const url = new URL(request.url);

  const rawCampaignIds = url.searchParams.getAll("campaignId");
  const campaignIds = rawCampaignIds
    .flatMap((value) => value.split(","))
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isFinite(value));

  if (campaignIds.length === 0) {
    return json(
      {
        hasAllProducts: false,
        products: [] as ProductOption[],
      },
      { status: 200 },
    );
  }

  const catalog = await buildB2bOnlyCatalog(shop, campaignIds, admin.graphql);

  if (catalog.hasAllProducts) {
    const products = await fetchAllProducts(admin.graphql);
    const deduped = Array.from(
      new Map(products.map((p) => [p.id, p])).values(),
    );

    return json({
      hasAllProducts: true,
      products: deduped,
    });
  }

  if (!catalog.productIds.length) {
    return json({
      hasAllProducts: false,
      products: [] as ProductOption[],
    });
  }

  const products = await fetchProductsByNumericIds(
    admin.graphql,
    catalog.productIds,
  );

  const deduped = Array.from(new Map(products.map((p) => [p.id, p])).values());

  return json({
    hasAllProducts: false,
    products: deduped,
  });
};

import type { Graphql } from "~/utils/interface";
import type { ResolvedB2bCatalog } from "~/utils/interfaces/quick-order-form";
import prisma from "~/services/db.server";

export function toNumericProductId(id: unknown): string | null {
  if (id == null) return null;
  if (typeof id === "number" && Number.isFinite(id)) return String(id);
  const s = String(id);
  const tail = s.includes("/") ? (s.split("/").pop() ?? s) : s;
  return /^\d+$/.test(tail) ? tail : null;
}

export function toCollectionGid(id: unknown): string | null {
  const num = toNumericProductId(id);
  if (!num) return null;
  return `gid://shopify/Collection/${num}`;
}

export async function fetchAllCollectionProductIds(
  graphql: Graphql,
  collectionGid: string,
): Promise<string[]> {
  const ids: string[] = [];
  let cursor: string | null = null;
  let hasNextPage = true;

  while (hasNextPage) {
    const response = await graphql(
      `
        #graphql
        query B2bOnlyCatalogCollectionProducts($id: ID!, $after: String) {
          collection(id: $id) {
            products(first: 250, after: $after) {
              pageInfo {
                hasNextPage
                endCursor
              }
              nodes {
                id
              }
            }
          }
        }
      `,
      {
        variables: {
          id: collectionGid,
          after: cursor,
        },
      },
    );

    const json = (await response.json()) as {
      data?: {
        collection?: {
          products?: {
            pageInfo: { hasNextPage: boolean; endCursor: string | null };
            nodes: { id: string }[];
          } | null;
        } | null;
      };
    };

    const products = json.data?.collection?.products;
    if (!products?.nodes) break;

    for (const node of products.nodes) {
      const nid = toNumericProductId(node.id);
      if (nid) ids.push(nid);
    }

    hasNextPage = Boolean(products.pageInfo?.hasNextPage);
    cursor = products.pageInfo?.endCursor ?? null;
    if (!hasNextPage) break;
  }

  return ids;
}

export function productIdsFromPriceList(b2bPricingSetting: unknown): string[] {
  if (!Array.isArray(b2bPricingSetting)) return [];
  const out: string[] = [];
  for (const row of b2bPricingSetting) {
    const pid = toNumericProductId(row?.id);
    if (pid) out.push(pid);
  }
  return out;
}

export function productIdsFromApplyProductValue(
  applyProductValue: unknown,
): string[] {
  if (!Array.isArray(applyProductValue)) return [];
  const out: string[] = [];
  for (const row of applyProductValue) {
    const pid = toNumericProductId(row?.id);
    if (pid) out.push(pid);
  }
  return out;
}

/**
 * Builds union of product IDs from date-active B2B_PRICE campaigns.
 * Active here means: startDate is null or <= now, and endDate is null or > now.
 * This flow currently does not rely on a dedicated status field on SettingB2BPricing.
 * If any campaign is PRICE_RULE + ALL_PRODUCTS, returns `hasAllProducts: true` (no ID list).
 */
export async function buildB2bOnlyCatalog(
  shop: string,
  campaignIds: number[],
  graphql: Graphql,
): Promise<ResolvedB2bCatalog> {
  const nowIso = new Date().toISOString();

  if (!campaignIds.length) {
    return {
      hasAllProducts: false,
      productIds: [],
      qofCatalogUpdatedAt: nowIso,
    };
  }

  const now = new Date();
  // Keep ONLY campaigns active in the current date window.
  const campaigns = await prisma.settingB2BPricing.findMany({
    where: {
      shop,
      id: { in: campaignIds },
      settingB2BPricingType: "B2B_PRICE",
      AND: [
        { OR: [{ startDate: null }, { startDate: { lte: now } }] },
        { OR: [{ endDate: null }, { endDate: { gt: now } }] },
      ],
    },
  });

  let hasAllProducts = false;
  const idSet = new Set<string>();

  for (const c of campaigns) {
    if (
      c.b2bPricingType === "PRICE_RULE" &&
      c.applyProductType === "ALL_PRODUCTS"
    ) {
      hasAllProducts = true;
    }
  }

  if (hasAllProducts) {
    return {
      hasAllProducts: true,
      productIds: [],
      qofCatalogUpdatedAt: nowIso,
    };
  }

  for (const c of campaigns) {
    if (c.b2bPricingType === "PRICE_LIST") {
      for (const id of productIdsFromPriceList(c.b2bPricingSetting)) {
        idSet.add(id);
      }
    } else if (c.b2bPricingType === "PRICE_RULE") {
      if (c.applyProductType === "SPECIFIC_PRODUCTS") {
        for (const id of productIdsFromApplyProductValue(c.applyProductValue)) {
          idSet.add(id);
        }
      } else if (c.applyProductType === "SPECIFIC_COLLECTIONS") {
        const raw = c.applyProductValue;
        if (!Array.isArray(raw)) continue;
        for (const col of raw as Array<{ id?: unknown }>) {
          const gid = toCollectionGid(col?.id);
          if (!gid) continue;
          const pids = await fetchAllCollectionProductIds(graphql, gid);
          for (const id of pids) idSet.add(id);
        }
      }
    }
  }

  const productIds = Array.from(idSet).sort((a, b) => Number(a) - Number(b));

  return {
    hasAllProducts: false,
    productIds,
    qofCatalogUpdatedAt: nowIso,
  };
}

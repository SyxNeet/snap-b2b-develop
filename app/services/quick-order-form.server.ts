import type { Graphql } from "~/utils/interface";
import type { ResolvedB2bCatalog } from "~/utils/interfaces/quick-order-form";
import prisma from "~/services/db.server";
import { updatePageMetafield } from "~/services/registration.server";
import { upsertAppMetafieldsV3 } from "~/services/shopify-metafields.server";
import { buildB2bOnlyCatalog } from "./b2b-only-catalog.server";

export {
  buildB2bOnlyCatalog,
  fetchAllCollectionProductIds,
  productIdsFromApplyProductValue,
  productIdsFromPriceList,
  toCollectionGid,
  toNumericProductId,
} from "./b2b-only-catalog.server";

export const buildQofResolvedCatalog = buildB2bOnlyCatalog;

export const METAFIELD_KEY_QOF_RESOLVED_CATALOG =
  "qof-resolved-catalog" as const;

export type QofResolvedCatalog = ResolvedB2bCatalog;

export async function saveQofCatalogMetafield(
  graphql: Graphql,
  catalog: ResolvedB2bCatalog,
): Promise<void> {
  await upsertAppMetafieldsV3({
    graphql,
    metafields: [
      {
        namespace: "setting",
        key: METAFIELD_KEY_QOF_RESOLVED_CATALOG,
        value: JSON.stringify(catalog),
        type: "json",
      },
    ],
  });
}

/**
 * Normalizes applyProductValue for page metafield: array of numeric Shopify product IDs.
 */
export function normalizeApplyProductValueForPageMetafield(
  applyProductValue: unknown,
): number[] {
  if (!Array.isArray(applyProductValue)) return [];
  return applyProductValue
    .map((item: any) => {
      if (typeof item === "number" && Number.isFinite(item)) return item;
      if (item?.id != null) {
        const id = String(item.id);
        const num = id.includes("/") ? +(id.split("/").pop() as string) : +id;
        return Number.isFinite(num) ? num : 0;
      }
      return 0;
    })
    .filter((n) => n > 0);
}

function selectPricingRuleRowsFromCampaigns(
  campaigns: Awaited<ReturnType<typeof prisma.settingB2BPricing.findMany>>,
): Record<string, unknown>[] {
  return campaigns.map((c) => ({
    id: c.id,
    name: c.name,
    settingB2BPricingType: c.settingB2BPricingType,
    priority: c.priority,
    applyProductType: c.applyProductType,
    applyProductValue: c.applyProductValue,
    b2bPricingType: c.b2bPricingType,
    startDate: c.startDate,
    endDate: c.endDate,
  }));
}

/**
 * Rebuilds QOF catalog + prunes selectPricingRule when campaigns are no longer date-active.
 * Date-active means: startDate is null or <= now, and endDate is null or > now.
 * Call after B2B pricing app metafield is updated.
 */
export async function syncQofResolvedCatalogForShop(
  shop: string,
  admin: { graphql: Graphql },
): Promise<void> {
  const emptyCatalog = (): ResolvedB2bCatalog => ({
    hasAllProducts: false,
    productIds: [],
    qofCatalogUpdatedAt: new Date().toISOString(),
  });

  const form = await prisma.quickOrderForm.findFirst({
    where: { shop },
  });

  if (!form || form.applyProductType !== "ONLY_B2B_PRICING") {
    await saveQofCatalogMetafield(admin.graphql, emptyCatalog());
    return;
  }

  const rules = (form.selectPricingRule as Record<string, unknown>[]) || [];
  const selectedIds = rules
    .map((r) => r.id)
    .filter((id): id is number => id != null && Number.isFinite(Number(id)))
    .map((id) => Number(id));

  if (selectedIds.length === 0) {
    await prisma.quickOrderForm.update({
      where: { shop },
      data: { selectPricingRule: [] },
    });
    await saveQofCatalogMetafield(admin.graphql, emptyCatalog());
    return;
  }

  const now = new Date();
  // Re-resolve selected campaigns using the same date-window active check as catalog build.
  const activeRows = await prisma.settingB2BPricing.findMany({
    where: {
      shop,
      id: { in: selectedIds },
      settingB2BPricingType: "B2B_PRICE",
      AND: [
        { OR: [{ startDate: null }, { startDate: { lte: now } }] },
        { OR: [{ endDate: null }, { endDate: { gt: now } }] },
      ],
    },
  });

  const newRules = selectPricingRuleRowsFromCampaigns(activeRows);

  const catalog = await buildB2bOnlyCatalog(
    shop,
    activeRows.map((c) => c.id),
    admin.graphql,
  );

  await prisma.quickOrderForm.update({
    where: { shop },
    data: { selectPricingRule: newRules as any },
  });

  await saveQofCatalogMetafield(admin.graphql, catalog);

  const updated = await prisma.quickOrderForm.findFirst({
    where: { shop },
  });

  if (updated?.pageId) {
    const applyToSegments =
      (updated.applyToSegments as {
        applyToSegmentList?: unknown;
        blockingTemplate?: unknown;
      } | null) ?? {};

    await updatePageMetafield(admin, `gid://shopify/Page/${updated.pageId}`, {
      type: "quick-order-form",
      form: {
        status: updated.status,
        title: updated.title,
        applyProductType: updated.applyProductType,
        applyProductValue: normalizeApplyProductValueForPageMetafield(
          updated.applyProductValue,
        ),
        selectedProductCustom: updated.selectedProductCustom ?? [],
        selectPricingRule: newRules,
        productsPerPage: updated.productsPerPage,
        displayedElements: updated.displayedElements,
        configCheckoutBtn: updated.configCheckoutBtn,
        configAddToCartBtn: updated.configAddToCartBtn,
        configChooseVariantBtn: updated.configChooseVariantBtn,
        translations: updated.translations ?? [],
        quantityRule: updated.quantityRule ?? {},
        orderValueRule: updated.orderValueRule ?? {},
        applyToSegmentList: Array.isArray(applyToSegments.applyToSegmentList)
          ? (applyToSegments.applyToSegmentList as any[])
          : [],
        blockingTemplate:
          applyToSegments.blockingTemplate &&
          typeof applyToSegments.blockingTemplate === "object"
            ? (applyToSegments.blockingTemplate as Record<string, unknown>)
            : {},
        // Keep legacy nested shape for backward compatibility with existing payload readers.
        applyToSegments: updated.applyToSegments ?? {},
        qofCatalogUpdatedAt: catalog.qofCatalogUpdatedAt,
        updatedAt: new Date().toISOString(),
        id: updated.id,
      },
    });
  }
}

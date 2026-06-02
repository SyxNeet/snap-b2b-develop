import { json, type ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";
import {
  createB2BPricingSetting,
  updateB2BPricingConfigurations,
} from "~/services/b2b-pricing.server";
import prisma from "~/services/db.server";
import type { ValidResult } from "~/utils/interfaces/import-pricing";

interface ChunkedImportRequest {
  mode: "new" | "existing";
  campaignName?: string;
  priority?: number;
  campaignId?: number;
  override?: boolean;
  validResults: ValidResult[];
  isFirstChunk: boolean;
  isLastChunk: boolean;
}

type B2bPricingProduct = {
  id: string;
  title: string;
  variants: Array<{
    id: string;
    vid: string;
    title: string;
    price: string;
    newPrice: string;
  }>;
};

// Merge chunk products/variants into existing campaign data.
// When override is true, chunk variant replaces existing; otherwise only new variants are added.

function mergeChunkIntoCampaign(
  existingData: B2bPricingProduct[],
  chunkData: B2bPricingProduct[],
  override: boolean,
): B2bPricingProduct[] {
  const mergedMap = new Map<string, B2bPricingProduct>();

  existingData.forEach((product) => {
    mergedMap.set(product.id, {
      ...product,
      variants: [...product.variants],
    });
  });

  chunkData.forEach((product) => {
    if (mergedMap.has(product.id)) {
      const existing = mergedMap.get(product.id)!;
      const variantMap = new Map<string, any>();
      existing.variants.forEach((v: any) => variantMap.set(v.id, v));
      product.variants.forEach((v) => {
        if (override || !variantMap.has(v.id)) variantMap.set(v.id, v);
      });
      existing.variants = Array.from(variantMap.values());
    } else {
      mergedMap.set(product.id, product);
    }
  });

  return Array.from(mergedMap.values());
}

export async function action({ request }: ActionFunctionArgs) {
  const { session, admin } = await authenticate.admin(request);

  try {
    const data: ChunkedImportRequest = await request.json();
    const productMap = new Map<
      string,
      {
        id: string;
        title: string;
        variants: Array<{
          id: string;
          vid: string;
          title: string;
          price: string;
          newPrice: string;
        }>;
      }
    >();

    for (const result of data.validResults) {
      if (!productMap.has(result.productId)) {
        productMap.set(result.productId, {
          id: result.productId,
          title: result.productTitle,
          variants: [],
        });
      }

      productMap.get(result.productId)!.variants.push({
        id: result.variantId,
        vid: result.variantId,
        title: result.variantTitle,
        price: result.currentPrice,
        newPrice: parseFloat(result.newPrice).toFixed(2),
      });
    }

    const chunkB2bPricingData = Array.from(productMap.values());

    let campaignId: number | undefined;
    let success = 0;
    let failed = 0;
    const errors: any[] = [];

    try {
      if (data.isFirstChunk) {
        // First chunk: Create or get campaign
        if (data.mode === "new") {
          // Create new campaign
          if (!data.campaignName || data.priority == null) {
            throw new Error(
              "Campaign name and priority are required for new campaign",
            );
          }

          const startDateTime = new Date().toISOString();
          const newCampaign = await createB2BPricingSetting(
            {
              name: data.campaignName,
              priority: parseInt(data.priority.toString()),
              applyCustomerType: "ALL_CUSTOMERS",
              applyCustomerValue: [],
              applyMarketsType: "ALL_MARKETS",
              applyMarketsValue: [],
              b2bPricingType: "PRICE_LIST",
              b2bPricingSetting: chunkB2bPricingData as any,
              applyProductType: "ALL_PRODUCTS",
              applyProductValue: [],
              priceDisplayType: "SHOW_NEW_PRICE",
              startDate: startDateTime,
              endDate: null as any,
            },
            session.shop,
          );

          campaignId = newCampaign.id;
        } else {
          // Existing campaign mode
          if (!data.campaignId) {
            throw new Error("Campaign ID is required for existing campaign");
          }

          campaignId =
            typeof data.campaignId === "string"
              ? parseInt(data.campaignId, 10)
              : data.campaignId;

          const existingCampaign = await prisma.settingB2BPricing.findUnique({
            where: {
              id: campaignId,
              shop: session.shop,
            },
          });

          if (!existingCampaign) {
            throw new Error("Campaign not found");
          }

          const existingData =
            existingCampaign.b2bPricingSetting as B2bPricingProduct[];
          const updatedB2bPricingSetting = mergeChunkIntoCampaign(
            existingData,
            chunkB2bPricingData,
            data.override ?? true,
          );

          await prisma.settingB2BPricing.update({
            where: {
              id: campaignId,
            },
            data: {
              b2bPricingSetting: updatedB2bPricingSetting,
              updatedAt: new Date(),
            },
          });
        }

        success = data.validResults.length;
      } else {
        // Subsequent chunks: Append to existing campaign
        if (!data.campaignId) {
          throw new Error("Campaign ID is required for subsequent chunks");
        }

        campaignId =
          typeof data.campaignId === "string"
            ? parseInt(data.campaignId, 10)
            : data.campaignId;

        const existingCampaign = await prisma.settingB2BPricing.findUnique({
          where: {
            id: campaignId,
            shop: session.shop,
          },
        });

        if (!existingCampaign) {
          throw new Error("Campaign not found");
        }

        const existingData =
          existingCampaign.b2bPricingSetting as B2bPricingProduct[];
        const updatedB2bPricingSetting = mergeChunkIntoCampaign(
          existingData,
          chunkB2bPricingData,
          data.override ?? true,
        );

        await prisma.settingB2BPricing.update({
          where: {
            id: campaignId,
          },
          data: {
            b2bPricingSetting: updatedB2bPricingSetting,
            updatedAt: new Date(),
          },
        });

        success = data.validResults.length;
      }

      // Only update Shopify B2B pricing on the last chunk.
      if (data.isLastChunk) {
        setImmediate(() => {
          updateB2BPricingConfigurations(session.shop, admin.graphql).catch(
            (syncError) =>
              console.error(
                `[Import] Async Shopify sync failed for shop: ${session.shop}`,
                syncError,
              ),
          );
        });
      }

      return json({
        success: true,
        campaignId,
        successCount: success,
        failed: failed,
        errors: errors,
      });
    } catch (error) {
      console.error("Error importing pricing chunk:", error);

      // Return partial success if we got campaignId
      if (campaignId != null) {
        return json({
          success: false,
          campaignId,
          successCount: 0,
          failed: data.validResults.length,
          errors: [
            {
              reason:
                error instanceof Error
                  ? error.message
                  : "Failed to import chunk",
            },
          ],
        });
      }

      throw error;
    }
  } catch (error) {
    console.error("Error importing pricing data:", error);
    return json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Import failed",
      },
      { status: 500 },
    );
  }
}

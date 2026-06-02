import { DUPLICATE_NAME_ERROR } from "~/utils/constants";
import type { Admin, B2BPricingSetting } from "~/utils/interface";
import prisma from "./db.server";
import {
  assertMetafieldsSetSuccess,
  upsertAppMetafieldsV3,
} from "./shopify-metafields.server";
import { syncQofResolvedCatalogForShop } from "./quick-order-form.server";

export const createB2BPricingSetting = async (
  b2bPricingSetting: B2BPricingSetting,
  shop: string,
) => {
  const [duplicateNameRecord, existPriorityList] = await Promise.all([
    prisma.settingB2BPricing.findFirst({
      where: {
        shop,
        name: b2bPricingSetting.name,
      },
    }),
    getExistListPriority(shop),
  ]);

  if (duplicateNameRecord) {
    throw new Error(DUPLICATE_NAME_ERROR);
  }

  const existPriority = existPriorityList.find(
    (item) => item.priority === b2bPricingSetting.priority.toString(),
  );

  if (existPriority) {
    throw new Error(
      `PRIORITY_EXIST-There is "${existPriority.priceRuleName}" at priority number "${existPriority.priority}", please change priority number`,
      {
        cause: "priority",
      },
    );
  }

  const record = await prisma.settingB2BPricing.create({
    data: {
      shop,
      ...b2bPricingSetting,
    } as any,
  });

  return record;
};

export const getB2BPricingSettingById = async (shop: string, id: number) => {
  try {
    const data = await prisma.settingB2BPricing.findFirst({
      where: {
        shop,
        id,
      },
    });

    return data;
  } catch (error) {
    console.error(error);
    return null;
  }
};

/**
 * Fetches current variant price from Shopify Admin API (same source as Price column).
 * Variant id can be GID (gid://shopify/ProductVariant/123) or numeric string.
 */
async function fetchVariantPrice(
  graphql: Admin["graphql"],
  variantId: string,
): Promise<string> {
  const gid =
    typeof variantId === "string" && variantId.startsWith("gid://")
      ? variantId
      : `gid://shopify/ProductVariant/${variantId}`;
  const response = await graphql(
    `
      query getVariantPrice($variantId: ID!) {
        productVariant(id: $variantId) {
          price
        }
      }
    `,
    {
      variables: { variantId: gid },
    },
  );
  const json = await response.json();
  const price = json?.data?.productVariant?.price;
  return price != null ? String(price) : "0";
}

/**
 * Hydrates applyProductValue with current variant prices from Shopify so that
 * the admin form (PRICE_RULE + SPECIFIC_PRODUCTS) uses the same base price as the Price column (API).
 */
export async function hydrateApplyProductValuePrices(
  graphql: Admin["graphql"],
  applyProductValue: any[],
): Promise<any[]> {
  if (!Array.isArray(applyProductValue) || applyProductValue.length === 0) {
    return applyProductValue;
  }

  const variantEntries: {
    productIndex: number;
    variantIndex: number;
    id: string;
  }[] = [];
  applyProductValue.forEach((product: any, productIndex: number) => {
    if (Array.isArray(product?.variants)) {
      product.variants.forEach((variant: any, variantIndex: number) => {
        if (variant?.id) {
          variantEntries.push({
            productIndex,
            variantIndex,
            id: variant.id,
          });
        }
      });
    }
  });

  const priceMap = new Map<string, string>();
  await Promise.all(
    variantEntries.map(async (entry) => {
      try {
        const price = await fetchVariantPrice(graphql, entry.id);
        priceMap.set(entry.id, price);
      } catch (e) {
        console.error("Failed to fetch variant price for", entry.id, e);
      }
    }),
  );

  return applyProductValue.map((product: any) => {
    if (!Array.isArray(product?.variants)) return product;
    return {
      ...product,
      variants: product.variants.map((variant: any) => {
        const currentPrice = priceMap.get(variant.id);
        return {
          ...variant,
          price:
            currentPrice !== undefined ? currentPrice : (variant.price ?? "0"),
        };
      }),
    };
  });
}

export async function hydrateB2bPriceListProductStatus(
  graphql: Admin["graphql"],
  products: any[],
): Promise<any[]> {
  if (!Array.isArray(products) || products.length === 0) {
    return products;
  }

  const productIds: string[] = products.map((p) => p?.id).filter(Boolean);
  const CHUNK = 250;
  const statusMap = new Map<string, string>();

  for (let i = 0; i < productIds.length; i += CHUNK) {
    const batch = productIds.slice(i, i + CHUNK);
    try {
      const gqlResponse = await graphql(
        `
        query b2bPriceListProductStatuses($ids: [ID!]!) {
          nodes(ids: $ids) {
            ... on Product {
              id
              status
            }
          }
        }
      `,
        { variables: { ids: batch } },
      );
      const gqlData = await gqlResponse.json();
      for (const node of gqlData?.data?.nodes ?? []) {
        if (node?.id && node?.status != null) {
          statusMap.set(node.id, node.status);
        }
      }
    } catch (e) {
      console.warn("[B2B] Failed to fetch product statuses batch:", e);
    }
  }

  return products.map((p) => ({
    ...p,
    status: statusMap.get(p.id) ?? p.status,
  }));
}

export const updateB2BPricingSetting = async (
  id: number,
  b2bPricingSetting: B2BPricingSetting,
  shop: string,
) => {
  const duplicateNameRecord = await prisma.settingB2BPricing.findFirst({
    where: {
      shop,
      name: b2bPricingSetting.name,
    },
  });

  if (duplicateNameRecord && duplicateNameRecord.id !== id) {
    throw new Error(DUPLICATE_NAME_ERROR);
  }

  const existPriorityList = await getExistListPriority(shop, id);
  const existPriority = existPriorityList.find(
    (item) => item.priority === b2bPricingSetting.priority.toString(),
  );

  if (existPriority) {
    throw new Error(
      `PRIORITY_EXIST-There is "${existPriority.priceRuleName}" at priority number "${existPriority.priority}", please change priority number`,
      {
        cause: "priority",
      },
    );
  }

  await prisma.settingB2BPricing.update({
    where: {
      id,
      shop,
    },
    data: {
      shop,
      ...b2bPricingSetting,
    } as any,
  });
};

export const getB2BPricingSettings = async (shop: string, status?: boolean) => {
  try {
    const now = new Date();

    let whereCondition: any = {
      shop,
    };

    if (status !== undefined) {
      if (status === true) {
        // Lấy những setting có ngày hiện tại nằm trong khoảng startDate & endDate
        whereCondition.AND = [
          {
            OR: [
              {
                startDate: null,
              },
              {
                startDate: {
                  lte: now,
                },
              },
            ],
          },
          {
            OR: [
              {
                endDate: null,
              },
              {
                endDate: {
                  gte: now,
                },
              },
            ],
          },
        ];
      } else {
        // Lấy những setting có ngày hiện tại KHÔNG nằm trong khoảng startDate & endDate
        whereCondition.OR = [
          {
            startDate: {
              gt: now,
            },
          },
          {
            endDate: {
              lt: now,
            },
          },
        ];
      }
    }

    const data = await prisma.settingB2BPricing.findMany({
      where: whereCondition,
      orderBy: {
        createdAt: "desc",
      },
    });

    return data;
  } catch (error) {
    console.error(error);
    return [];
  }
};

export async function getActiveB2bPriceSettings(shop: string) {
  const now = new Date();

  const settings = await prisma.settingB2BPricing.findMany({
    where: {
      shop,
      settingB2BPricingType: {
        not: "QUANTITY_BREAK",
      },
      startDate: {
        lte: now,
      },
      OR: [
        {
          endDate: {
            gte: now,
          },
        },
        {
          endDate: null,
        },
      ],
    },
    select: {
      id: true,
      shop: true,
      name: true,
      priority: true,
      b2bPricingType: true,
      b2bPricingSetting: true,
      applyCustomerType: true,
      applyCustomerValue: true,
      applyMarketsType: true,
      applyMarketsValue: true,
      applyProductType: true,
      applyProductValue: true,
      settingB2BPricingType: true,
      priceDisplayType: true,
    },
    orderBy: {
      priority: "asc",
    },
  });

  return settings;
}

// Calculate total size of B2B pricing settings data
export const calculatePricingDataSize = (b2bPriceSettings: any[]) => {
  const jsonString = JSON.stringify(b2bPriceSettings);
  const sizeInBytes = new Blob([jsonString]).size;
  const sizeInMB = sizeInBytes / (1024 * 1024);

  const maxCapacityMB = 9; // 6 chunks × 1.5MB
  const percentUsed = Math.round((sizeInMB / maxCapacityMB) * 100);

  return {
    sizeInMB: parseFloat(sizeInMB.toFixed(2)),
    maxCapacityMB,
    percentUsed,
    isNearCapacity: percentUsed >= 90, // Warning at 90%
    isOverCapacity: percentUsed >= 100, // Critical at 100%
  };
};

// Constants for variant capacity limits
export const VARIANT_WARNING_THRESHOLD = 110_000;
export const VARIANT_MAX_THRESHOLD = 120_000;

export interface VariantCapacityMetrics {
  totalVariants: number;
  warningThreshold: number;
  maxThreshold: number;
  isNearCapacity: boolean; // >= 110,000
  isOverCapacity: boolean; // >= 120,000
  remainingCapacity: number;
}

export interface ActivationValidationResult {
  canActivate: boolean;
  showWarning: boolean;
  currentTotal: number;
  projectedTotal: number;
  message: string | null;
}

export function countVariantsInCampaign(campaign: any): number {
  if (campaign.b2bPricingType !== "PRICE_LIST") {
    return 0;
  }

  const products = campaign.b2bPricingSetting;
  if (!Array.isArray(products)) {
    return 0;
  }

  return products.reduce((total: number, product: any) => {
    if (Array.isArray(product.variants)) {
      return total + product.variants.length;
    }
    return total;
  }, 0);
}

export function calculateVariantCapacity(
  activeCampaigns: any[],
): VariantCapacityMetrics {
  const totalVariants = activeCampaigns.reduce((sum: number, campaign: any) => {
    return sum + countVariantsInCampaign(campaign);
  }, 0);

  return {
    totalVariants,
    warningThreshold: VARIANT_WARNING_THRESHOLD,
    maxThreshold: VARIANT_MAX_THRESHOLD,
    isNearCapacity: totalVariants >= VARIANT_WARNING_THRESHOLD,
    isOverCapacity: totalVariants >= VARIANT_MAX_THRESHOLD,
    remainingCapacity: Math.max(0, VARIANT_MAX_THRESHOLD - totalVariants),
  };
}

export async function validateCampaignActivation(
  shop: string,
  campaignsToActivate: any[],
  excludeIds?: number[],
): Promise<ActivationValidationResult> {
  // Get all currently active campaigns
  const activeCampaigns = await getB2BPricingSettings(shop, true);

  // Filter out campaigns being activated if they're already in active list
  const filteredCampaigns =
    excludeIds && excludeIds.length > 0
      ? activeCampaigns.filter((c) => !excludeIds.includes(c.id))
      : activeCampaigns;

  // Calculate current total
  const currentCapacity = calculateVariantCapacity(filteredCampaigns);
  const currentTotal = currentCapacity.totalVariants;

  // Calculate variants in campaigns to activate
  const newVariants = campaignsToActivate.reduce(
    (sum: number, campaign: any) => {
      return sum + countVariantsInCampaign(campaign);
    },
    0,
  );
  const projectedTotal = currentTotal + newVariants;

  // Check thresholds
  const percentUsed = Math.round((projectedTotal / VARIANT_MAX_THRESHOLD) * 100);

  if (projectedTotal >= VARIANT_MAX_THRESHOLD) {
    return {
      canActivate: false,
      showWarning: false,
      currentTotal,
      projectedTotal,
      message: `Cannot activate: This would bring the total to ${projectedTotal.toLocaleString('en-US')}/${VARIANT_MAX_THRESHOLD.toLocaleString('en-US')} variants (${percentUsed}%), exceeding the system limit. Please deactivate or delete some campaigns first.`,
    };
  }

  if (projectedTotal >= VARIANT_WARNING_THRESHOLD) {
    return {
      canActivate: true,
      showWarning: true,
      currentTotal,
      projectedTotal,
      message: `Warning: This will bring the total to ${projectedTotal.toLocaleString('en-US')}/${VARIANT_MAX_THRESHOLD.toLocaleString('en-US')} variants (${percentUsed}%), nearing the system limit. Consider deactivating unused campaigns.`,
    };
  }

  return {
    canActivate: true,
    showWarning: false,
    currentTotal,
    projectedTotal,
    message: null,
  };
}

export async function validateVariantAddition(
  shop: string,
  newVariantCount: number,
  excludeCampaignId?: number,
): Promise<ActivationValidationResult> {
  const activeCampaigns = await getB2BPricingSettings(shop, true);

  // Filter out the campaign being updated if specified
  const filteredCampaigns = excludeCampaignId
    ? activeCampaigns.filter((c) => c.id !== excludeCampaignId)
    : activeCampaigns;

  const currentCapacity = calculateVariantCapacity(filteredCampaigns);
  const projectedTotal = currentCapacity.totalVariants + newVariantCount;
  const percentUsed = Math.round((projectedTotal / VARIANT_MAX_THRESHOLD) * 100);

  if (projectedTotal >= VARIANT_MAX_THRESHOLD) {
    return {
      canActivate: false,
      showWarning: false,
      currentTotal: currentCapacity.totalVariants,
      projectedTotal,
      message: `Cannot save: This would bring the total to ${projectedTotal.toLocaleString('en-US')}/${VARIANT_MAX_THRESHOLD.toLocaleString('en-US')} variants (${percentUsed}%), exceeding the system limit. Please deactivate or delete some campaigns first.`,
    };
  }

  if (projectedTotal >= VARIANT_WARNING_THRESHOLD) {
    return {
      canActivate: true,
      showWarning: true,
      currentTotal: currentCapacity.totalVariants,
      projectedTotal,
      message: `Warning: This will bring the total to ${projectedTotal.toLocaleString('en-US')}/${VARIANT_MAX_THRESHOLD.toLocaleString('en-US')} variants (${percentUsed}%), nearing the system limit. Consider deactivating unused campaigns.`,
    };
  }

  return {
    canActivate: true,
    showWarning: false,
    currentTotal: currentCapacity.totalVariants,
    projectedTotal,
    message: null,
  };
}

export interface ImportCapacityResult {
  canImport: boolean;
  showWarning: boolean;
  currentTotal: number;
  projectedTotal: number;
  maxThreshold: number;
  warningThreshold: number;
  remainingCapacity: number;
  message: string | null;
}

export async function checkImportCapacity(
  shop: string,
  variantCount: number,
): Promise<ImportCapacityResult> {
  const activeCampaigns = await getB2BPricingSettings(shop, true);
  const currentCapacity = calculateVariantCapacity(activeCampaigns);

  const projectedTotal = currentCapacity.totalVariants + variantCount;

  const canImport = projectedTotal < VARIANT_MAX_THRESHOLD;
  const showWarning =
    projectedTotal >= VARIANT_WARNING_THRESHOLD &&
    projectedTotal < VARIANT_MAX_THRESHOLD;

  return {
    canImport,
    showWarning,
    currentTotal: currentCapacity.totalVariants,
    projectedTotal,
    maxThreshold: VARIANT_MAX_THRESHOLD,
    warningThreshold: VARIANT_WARNING_THRESHOLD,
    remainingCapacity: Math.max(0, VARIANT_MAX_THRESHOLD - projectedTotal),
    message: !canImport
      ? `Cannot import: This would bring the total to ${projectedTotal.toLocaleString('en-US')}/${VARIANT_MAX_THRESHOLD.toLocaleString('en-US')} variants, exceeding the system limit. Current active: ${currentCapacity.totalVariants.toLocaleString('en-US')}, importing: ${variantCount.toLocaleString('en-US')}.`
      : showWarning
        ? `Warning: This will bring the total to ${projectedTotal.toLocaleString('en-US')}/${VARIANT_MAX_THRESHOLD.toLocaleString('en-US')} variants, nearing the system limit.`
        : null,
  };
}

// Optimize B2B pricing settings for Shopify metafield storage
export function optimizeB2BPricingForMetafield(settings: any[]) {
  return settings.map((setting) => {
    const withDisplay = {
      ...setting,
      priceDisplayType: setting.priceDisplayType ?? "SHOW_NEW_PRICE",
    };
    if (setting.b2bPricingType === "PRICE_LIST") {
      return {
        ...withDisplay,
        b2bPricingSetting: setting.b2bPricingSetting?.map((product: any) => ({
          id: product.id,
          variants: product.variants?.map((variant: any) => ({
            id: variant.id,
            newPrice: variant.newPrice,
          })),
        })),
      };
    }
    return withDisplay;
  });
}

export async function getActiveScheduleB2BPricingSettings(
  shop: string,
  excludeId?: number,
) {
  const now = new Date();

  const settings = await prisma.settingB2BPricing.findMany({
    where: {
      shop,
      OR: [
        {
          AND: [
            {
              startDate: {
                lte: now,
              },
            },
            {
              OR: [
                {
                  endDate: {
                    gte: now,
                  },
                },
                {
                  endDate: null,
                },
              ],
            },
          ],
        },
        {
          // Điều kiện 2: now < startDate
          startDate: {
            gt: now,
          },
        },
      ],
      ...(excludeId && {
        id: {
          not: excludeId,
        },
      }),
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return settings;
}

export const deleteB2BPricingSetting = async (shop: string, id: number) => {
  try {
    const data = await prisma.settingB2BPricing.delete({
      where: {
        shop,
        id,
      },
    });

    return data;
  } catch (error) {
    console.error(error);
    throw new Error("Failed to delete B2B pricing setting");
  }
};

export const bulkUpdateStatusB2BPricingSetting = async (
  shop: string,
  ids: number[],
  status: boolean,
) => {
  try {
    const currentDate = new Date();
    if (status) {
      await prisma.settingB2BPricing.updateMany({
        where: {
          shop,
          id: {
            in: ids,
          },
        },
        data: {
          startDate: currentDate,
          endDate: null,
        },
      });
    } else {
      await prisma.settingB2BPricing.updateMany({
        where: {
          shop,
          id: {
            in: ids,
          },
        },
        data: {
          startDate: currentDate,
          endDate: currentDate,
        },
      });
    }
  } catch (error) {
    console.error(error);
    throw new Error("Failed to activate B2B pricing setting");
  }
};

export const bulkDeleteB2BPricingSetting = async (
  shop: string,
  ids: number[],
) => {
  try {
    const data = await prisma.settingB2BPricing.deleteMany({
      where: {
        shop,
        id: {
          in: ids,
        },
      },
    });

    return data;
  } catch (error) {
    console.error(error);
    throw new Error("Failed to delete B2B pricing setting");
  }
};

export const updateStatusB2BPricingSetting = async (
  shop: string,
  id: number,
  status: boolean,
) => {
  try {
    const currentDate = new Date();
    const updateData: {
      startDate: Date;
      endDate: Date | null;
    } = {
      startDate: currentDate,
      endDate: null,
    };

    if (!status) {
      updateData.endDate = currentDate;
    }

    const data = await prisma.settingB2BPricing.update({
      where: {
        shop,
        id,
      },
      data: updateData,
    });

    return data;
  } catch (error) {
    console.error(error);
    throw new Error("Failed to update B2B pricing setting");
  }
};

export const getExistListPriority = async (
  shop: string,
  excludeId?: number,
) => {
  try {
    const data = await prisma.settingB2BPricing.findMany({
      where: {
        shop,
        id: {
          not: excludeId,
        },
      },
      select: {
        priority: true,
        name: true,
        id: true,
      },
    });

    return data.map((item) => ({
      priceRuleName: item.name,
      priority: item.priority.toString(),
    }));
  } catch (error) {
    console.error(error);
    return [];
  }
};

export async function updateAppMetafieldsB2BSettings(shop: string, admin: any) {
  const listSetting = await getB2BPricingSettings(shop, true);

  // Optimize data for metafield storage
  const optimizedSettings = optimizeB2BPricingForMetafield(listSetting);

  await upsertAppMetafieldsV3({
    graphql: admin.graphql,
    metafields: [
      {
        namespace: "setting",
        key: "setting-b2b-pricing",
        value: JSON.stringify(optimizedSettings),
        type: "json",
      },
    ],
  });
}

export async function updateMetafieldsB2BSettings(shop: string, admin: Admin) {
  const listSetting = await getB2BPricingSettings(shop);

  // Optimize data for main metafield storage
  const optimizedSettings = optimizeB2BPricingForMetafield(listSetting);

  async function createCartTransform() {
    try {
      const response = await admin.graphql(
        `mutation ($functionId: String!) {
      cartTransformCreate(functionId: $functionId) {
        cartTransform {
          id
        }
        userErrors {
          field
          message
        }
      }
    }`,
        {
          variables: {
            functionId: process.env.SHOPIFY_CART_TRANSFORM_B2B_PRICING_ID,
          },
        },
      );

      const data = await response.json();

      if (data.data?.cartTransformCreate?.userErrors?.length > 0) {
        throw new Error(data.data?.cartTransformCreate?.userErrors[0].message);
      }

      return data.data?.cartTransformCreate?.cartTransform?.id;
    } catch (error) {
      throw new Error(
        error instanceof Error
          ? error.message
          : "Failed to create cart transform",
      );
    }
  }

  async function setMetafields(cartTransformId: string, metafield: any) {
    try {
      const response = await admin.graphql(
        `mutation MetafieldsSet($metafields: [MetafieldsSetInput!]!) {
        metafieldsSet(metafields: $metafields) {
          userErrors {
            field
            message
            code
          }
        }
      }`,
        {
          variables: {
            metafields: [{ ...metafield, ownerId: cartTransformId }],
          },
        },
      );

      const data = await response.json();
      const valueLength =
        typeof metafield?.value === "string"
          ? metafield.value.length
          : undefined;

      assertMetafieldsSetSuccess(
        data,
        `cartTransform ${metafield.namespace}.${metafield.key}${
          valueLength ? ` (valueLength=${valueLength})` : ""
        }`,
      );
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : "Failed to set metafields",
      );
    }
  }

  const upsertCartTransformMetafields = async () => {
    const metafieldData = listSetting?.map((item) => {
      let b2bPricingSetting;

      if (item.b2bPricingType === "PRICE_RULE") {
        b2bPricingSetting = item.b2bPricingSetting;
      }

      if (item.b2bPricingType === "PRICE_LIST") {
        b2bPricingSetting = (item.b2bPricingSetting as any[])?.map(
          ({ id, variants }) => {
            return {
              id,
              variants: variants.map(({ id, newPrice }: any) => {
                return {
                  id,
                  newPrice,
                };
              }),
            };
          },
        );
      }

      return {
        b2bPricingSetting,
        b2bPricingType: item.b2bPricingType,
        id: item.id,
      };
    });

    const metafield = {
      namespace: "$app:setting",
      value: JSON.stringify(metafieldData),
      key: "setting-b2b-pricing",
      type: "json",
    };

    let cartTransformId = (
      await prisma.merchant.findFirst({
        where: {
          shop,
        },
        select: {
          cartTransformId: true,
        },
      })
    )?.cartTransformId;

    if (!cartTransformId) {
      cartTransformId = await createCartTransform();

      await prisma.merchant.update({
        where: {
          shop,
        },
        data: {
          cartTransformId,
        },
      });

      await setMetafields(cartTransformId!, metafield);
    }
  };

  await Promise.all([
    upsertCartTransformMetafields(),
    upsertAppMetafieldsV3({
      graphql: admin.graphql,
      metafields: [
        {
          namespace: "setting",
          key: "setting-b2b-pricing",
          value: JSON.stringify(optimizedSettings),
          type: "json",
        },
        {
          namespace: "setting",
          key: "setting-b2b-pricing-updated-at",
          value: new Date().toISOString(),
          type: "single_line_text_field",
        },
      ],
    }),
  ]);
}

export async function getDiscountFunction(graphql: any) {
  return process.env.SHOPIFY_DISCOUNT_FUNCTION_ID;
  // const response = await graphql(`
  //   {
  //     shopifyFunctions(first: 250) {
  //       nodes {
  //         apiType
  //         title
  //         id
  //       }
  //     }
  //   }
  // `);

  // const data = await response.json();

  // return data.data?.shopifyFunctions?.nodes?.find(
  //   (item: any) => item.title === "discount-function",
  // )?.id;
}

export async function createDiscountAutomaticApp(
  graphql: any,
  metafields: any,
) {
  const functionId = await getDiscountFunction(graphql);

  if (!functionId) {
    throw new Error("Discount function not found");
  }

  const response = await graphql(
    `
      mutation createAutomaticDiscount(
        $title: String!
        $functionId: String
        $startsAt: DateTime
        $metafields: [MetafieldInput!]
      ) {
        discountAutomaticAppCreate(
          automaticAppDiscount: {
            title: $title
            functionId: $functionId
            discountClasses: [PRODUCT, ORDER]
            startsAt: $startsAt
            metafields: $metafields
          }
        ) {
          automaticAppDiscount {
            discountId
          }
          userErrors {
            field
            message
          }
        }
      }
    `,
    {
      variables: {
        title: "SnapB2B Discount Function (DO NOT DELETE)",
        functionId,
        startsAt: new Date().toISOString(),
        metafields: [
          {
            namespace: "$app:snap-b2b-discount",
            key: "function-configuration",
            type: "json",
            value: JSON.stringify(metafields),
          },
        ],
      },
    },
  );

  const data = await response.json();

  if (data.data?.discountAutomaticAppCreate?.userErrors?.length > 0) {
    throw new Error(
      data.data?.discountAutomaticAppCreate?.userErrors[0].message,
    );
  }

  return data.data?.discountAutomaticAppCreate?.automaticAppDiscount
    ?.discountId as string;
}

export async function updateDiscountAutomaticApp(
  graphql: any,
  automaticDiscountAppId: string,
  input: any,
) {
  try {
    const payload = {
      ...input,
      discountClasses: ["PRODUCT", "ORDER"],
    };
    const response = await graphql(
      `
        mutation discountAutomaticAppUpdate(
          $automaticAppDiscount: DiscountAutomaticAppInput!
          $id: ID!
        ) {
          discountAutomaticAppUpdate(
            automaticAppDiscount: $automaticAppDiscount
            id: $id
          ) {
            automaticAppDiscount {
              title
              status
              appDiscountType {
                appKey
                functionId
              }
            }
            userErrors {
              field
              message
            }
          }
        }
      `,
      {
        variables: {
          id: automaticDiscountAppId,
          automaticAppDiscount: payload,
        },
      },
    );

    const data = await response.json();

    if (data.data?.discountAutomaticAppUpdate?.userErrors?.length > 0) {
      throw new Error(
        data.data?.discountAutomaticAppUpdate?.userErrors[0].message,
      );
    }

    return data.data?.discountAutomaticAppUpdate?.automaticAppDiscount
      ?.discountId;
  } catch (error) {
    return { status: "error", error: (error as Error).message };
  }
}

export async function updateMerchantAutomaticDiscountAppId(
  shop: string,
  automaticDiscountAppId: string,
) {
  return prisma.merchant.update({
    where: {
      shop,
    },
    data: {
      automaticDiscountAppId,
    },
  });
}

export async function updateDiscountAutomaticAppMetafields(
  graphql: any,
  automaticDiscountAppId: string,
  metafields: any,
) {
  const response = await graphql(
    `
      mutation MetafieldsSet($metafields: [MetafieldsSetInput!]!) {
        metafieldsSet(metafields: $metafields) {
          metafields {
            key
            namespace
            value
            createdAt
            updatedAt
          }
          userErrors {
            field
            message
            code
          }
        }
      }
    `,
    {
      variables: {
        metafields: [
          {
            key: "function-configuration",
            ownerId: automaticDiscountAppId,
            namespace: "$app:snap-b2b-discount",
            type: "json",
            value: JSON.stringify(metafields),
          },
        ],
      },
    },
  );

  const data = await response.json();
  assertMetafieldsSetSuccess(
    data,
    `automaticDiscount ${automaticDiscountAppId} $app:snap-b2b-discount.function-configuration (valueLength=${JSON.stringify(metafields).length})`,
  );

  return data.data?.metafieldsSet?.metafields;
}

export async function getMerchantCartTransformId(shop: string) {
  const data = await prisma.merchant.findFirst({
    where: {
      shop,
    },
    select: {
      cartTransformId: true,
    },
  });

  return data?.cartTransformId;
}

export async function getMerchantAutomaticDiscountAppId(shop: string) {
  const data = await prisma.merchant.findFirst({
    where: {
      shop,
    },
    select: {
      automaticDiscountAppId: true,
    },
  });

  if (!data) {
    throw new Error("Automatic discount app not found");
  }

  return data.automaticDiscountAppId;
}

/**
 * Ensures the merchant has an automatic discount app on Shopify (for B2B/tax exempt).
 * If the discount app does not exist, creates it and saves the ID to the merchant.
 * If it already exists, updates it to include ORDER discount class so tax exempt (order-level discount) can run.
 * Used when saving tax exempt settings so the discount function can run.
 */
export async function ensureAutomaticDiscountAppExists(
  shop: string,
  graphql: any,
): Promise<void> {
  let automaticDiscountAppId: string | null = null;
  try {
    automaticDiscountAppId = await getMerchantAutomaticDiscountAppId(shop);
  } catch {
    return;
  }
  if (!automaticDiscountAppId) {
    const b2bPriceSettings = await getB2BPricingSettings(shop, true);
    const settingsForDiscountApp = b2bPriceSettings.map((s) => ({
      id: s.id,
      name: s.name,
    }));
    automaticDiscountAppId = await createDiscountAutomaticApp(
      graphql,
      settingsForDiscountApp,
    );
    await updateMerchantAutomaticDiscountAppId(shop, automaticDiscountAppId);
  } else {
    // Ensure existing discount has ORDER class so tax exempt (order-level) applies
    try {
      await updateDiscountAutomaticApp(graphql, automaticDiscountAppId, {});
    } catch (e) {
      console.error("[ensureAutomaticDiscountAppExists] Update discount classes failed:", e);
    }
  }
}

export async function getDiscountCombinations(
  graphql: any,
  automaticDiscountAppId: string,
) {
  const response = await graphql(
    `
      query GetAutomaticAppDiscount($id: ID!) {
        automaticDiscountNode(id: $id) {
          automaticDiscount {
            ... on DiscountAutomaticApp {
              combinesWith {
                productDiscounts
                orderDiscounts
                shippingDiscounts
              }
            }
          }
        }
      }
    `,
    {
      variables: {
        id: automaticDiscountAppId,
      },
    },
  );

  const data = await response.json();

  return data.data?.automaticDiscountNode?.automaticDiscount?.combinesWith as {
    productDiscounts: boolean;
    orderDiscounts: boolean;
    shippingDiscounts: boolean;
  };
}

export async function deleteCartTransform(
  graphql: any,
  cartTransformId: string,
) {
  const response = await graphql(
    `
      mutation cartTransformDelete($id: ID!) {
        cartTransformDelete(id: $id) {
          deletedId
          userErrors {
            field
            message
          }
        }
      }
    `,
    {
      variables: {
        id: cartTransformId,
      },
    },
  );

  const data = await response.json();

  return data.data?.cartTransformDelete?.deletedId;
}

// Helper function to update B2B pricing configurations
export async function updateB2BPricingConfigurations(
  shop: string,
  graphql: any,
) {
  const b2bPriceSettings = await getB2BPricingSettings(shop, true);

  const settingsForDiscountApp = b2bPriceSettings.map((setting) => ({
    id: setting.id,
    name: setting.name,
  }));

  // Handle automatic discount app
  let automaticDiscountAppId = await getMerchantAutomaticDiscountAppId(shop);
  if (!automaticDiscountAppId) {
    automaticDiscountAppId = await createDiscountAutomaticApp(
      graphql,
      settingsForDiscountApp,
    );
    await updateMerchantAutomaticDiscountAppId(shop, automaticDiscountAppId);
  } else {
    await updateDiscountAutomaticAppMetafields(
      graphql,
      automaticDiscountAppId,
      settingsForDiscountApp,
    );
  }

  // Handle cart transform cleanup
  const cartTransformId = await getMerchantCartTransformId(shop);
  if (cartTransformId) {
    await deleteCartTransform(graphql, cartTransformId);
  }

  // Update app metafields
  const optimizedSettings = optimizeB2BPricingForMetafield(b2bPriceSettings);
  await upsertAppMetafieldsV3({
    graphql,
    metafields: [
      {
        namespace: "setting",
        key: "setting-b2b-pricing",
        value: JSON.stringify(optimizedSettings),
        type: "json",
      },
    ],
  });

  try {
    await syncQofResolvedCatalogForShop(shop, { graphql });
  } catch (e) {
    console.error("syncQofResolvedCatalogForShop after B2B pricing update", e);
  }
}

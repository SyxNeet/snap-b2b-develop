import type { SettingB2BPricing } from "@prisma/client";
import type { Graphql } from "~/utils/interface";

export interface DraftOrderLineItem {
  uuid: string;
  title: string;
  quantity: string;
  /**
   * in presentment currency
   */
  originalPriceSet: {
    amount: string;
    currencyCode: string;
  };
  variant: {
    id: string;
    product: {
      id: string;
      collections: string[];
    };
  } | null;
}

const draftOrderGql = `query DraftOrder($id: ID!) {
  draftOrder(id: $id) {
    totalPriceSet {
      presentmentMoney {
        amount
        currencyCode
      }
      shopMoney {
        amount
        currencyCode
      }
    }
    lineItems(first: 250) {
      nodes {
        title
        quantity
        originalUnitPriceSet {
          presentmentMoney {
            currencyCode
            amount
          }
        }
        uuid
        variant {
          id
          product {
            id
            collections(first: 250) {
              nodes {
                id
              }
            }
          }
          price
        }
      }
    }
    customer {
      tags
    }
  }
}`;

const productGql = `query Product($id: ID!, $country: CountryCode!) {
  product(id: $id) {
    priceRangeV2 {
      maxVariantPrice {
        amount
        currencyCode
      }
    }
    contextualPricing(context: {country: $country}) {
      maxVariantPricing {
        price {
          amount
          currencyCode
        }
      }
    }
  }
}`;

const updateDraftOrderGql = `mutation updateDraftOrder($input: DraftOrderInput!, $ownerId: ID!) {
  draftOrderUpdate(input: $input, id: $ownerId) {
    draftOrder {
      id
    }
    userErrors {
      message
      field
    }
  }
}`;

export const getCurrencyRate = async (
  graphql: Graphql,
  countryCode: string,
  baseProductId: string,
) => {
  const {
    data: { product },
  } = await (
    await graphql(productGql, {
      variables: {
        id: baseProductId,
        country: countryCode,
      },
    })
  ).json();
  if (!product) throw new Error("Base exchange rate product not found");
  return (
    +product.contextualPricing.maxVariantPricing.price.amount /
    +product.priceRangeV2.maxVariantPrice.amount
  );
};

export const getDraftOrder = async (orderId: string, graphql: Graphql) => {
  const {
    data: { draftOrder },
  } = await (
    await graphql(draftOrderGql, {
      variables: {
        id: orderId,
      },
    })
  ).json();
  return draftOrder;
};

export const updateB2bDraftOrderLineItems = (
  items: DraftOrderLineItem[],
  pricingSettings: SettingB2BPricing[],
  shopCurrencyCode: string,
  // currencyRate: number,
) => {
  let updated = false;
  const lineItems = items.map(
    ({ variant, quantity, originalPriceSet, title, uuid }) => {
      const update = (() => {
        if (!variant)
          return {
            title,
            originalUnitPriceWithCurrency: originalPriceSet,
          };

        let update: any = { variantId: variant.id };

        const pricingSetting = findPricingSettingByVariantId(
          pricingSettings,
          variant.id,
          variant.product,
        );
        if (!pricingSetting) return update;

        updated = true;

        update = {
          ...update,
          customAttributes: {
            key: "_snap_b2b_pricing_id",
            value: pricingSetting.id.toString(),
          },
        };

        if (pricingSetting.b2bPricingType === "PRICE_RULE") {
          const { second, third } = pricingSetting.b2bPricingSetting as any;
          return {
            ...update,
            appliedDiscount: {
              value: +third,
              valueType:
                second === "PERCENTAGE" ? "PERCENTAGE" : "FIXED_AMOUNT",
            },
          };
        }

        const b2bPrice = (pricingSetting.b2bPricingSetting as any)
          .find((item: any) => item.id === variant.product.id)
          ?.variants?.find((item: any) => item.id === variant.id)?.newPrice;
        return {
          ...update,
          priceOverride: {
            amount: b2bPrice,
            // amount: b2bPrice * currencyRate,
            currencyCode: shopCurrencyCode,
          },
        };
      })();
      return {
        uuid,
        quantity,
        ...update,
      };
    },
  );
  return {
    lineItems,
    updated,
  };
};

function findPricingSettingByVariantId(
  activePricingSettings: SettingB2BPricing[],
  variantId: string,
  product: {
    id: string;
    collections: string[];
  },
) {
  try {
    const pricingSettings = activePricingSettings.filter(
      ({
        applyProductType,
        applyProductValue,
        b2bPricingType,
        b2bPricingSetting,
      }) => {
        switch (b2bPricingType) {
          case "PRICE_LIST":
            return (b2bPricingSetting as any)?.find(
              (item: any) =>
                item?.id === product.id &&
                item?.variants?.find(
                  (variant: any) => variant.id === variantId,
                ),
            );

          case "PRICE_RULE":
            switch (applyProductType) {
              case "ALL_PRODUCTS":
                return true;
              case "SPECIFIC_PRODUCTS":
                return (applyProductValue as any)?.find(
                  (item: any) =>
                    item?.id === product.id &&
                    item?.variants?.find(
                      (variant: any) => variant.id === variantId,
                    ),
                );
              case "SPECIFIC_COLLECTIONS":
                return product?.collections?.find((id: string) =>
                  (applyProductValue as any).find((i: any) => i.id === id),
                );
            }
        }
        return false;
      },
    );
    if (pricingSettings?.length < 1) return null;
    return pricingSettings.reduce((max, val) =>
      val.priority < max.priority ? val : max,
    );
  } catch (error) {
    return null;
  }
}

export function filterActivePricingSettings({
  customer,
  pricingSettings,
}: {
  pricingSettings: SettingB2BPricing[];
  customer: null | { tags: string[] };
}) {
  return pricingSettings.filter(
    ({
      applyCustomerType,
      applyCustomerValue,
      applyMarketsType,
      applyMarketsValue,
      startDate,
      endDate,
    }) => {
      switch (applyCustomerType) {
        case "LOGGED_IN_CUSTOMERS":
          if (!customer) return false;
          break;
        case "NON_LOGGED_IN_CUSTOMERS":
          if (customer) return false;
          break;
        case "CUSTOMER_TAGS":
          if (!customer?.tags?.find((tag) => applyCustomerValue.includes(tag)))
            return false;
          break;
      }
      switch (applyMarketsType) {
        case "SPECIFIC_MARKETS":
        // if (!applyMarketsValue.includes(market)) return false;
      }
      return true;
    },
  );
}

export function getDraftOrderLineItems(lineItems: any): DraftOrderLineItem[] {
  const orderLineItems: DraftOrderLineItem[] = lineItems.map(
    (item: any) =>
      ({
        title: item.title,
        uuid: item.uuid,
        originalPriceSet: item.originalUnitPriceSet.presentmentMoney,
        quantity: item.quantity,
        variant: item.variant
          ? {
              id: item.variant.id,
              product: {
                id: item.variant.product.id,
                collections: item.variant.product.collections.nodes.map(
                  (i: any) => i.id,
                ),
              },
            }
          : null,
      }) as DraftOrderLineItem,
  );
  return orderLineItems;
}

export async function updateDraftOrder(
  orderId: string,
  lineItems: any,
  graphql: Graphql,
) {
  await graphql(updateDraftOrderGql, {
    variables: {
      input: {
        lineItems,
      },
      ownerId: orderId,
    },
  });
}

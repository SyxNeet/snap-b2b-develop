import type {
  B2BPricingSetting,
  HidePriceSetting,
  Product,
  QuantityBreakDiscount,
  Variant,
} from "./interfaces";

export function calculateVariantCustomPrice(
  variant: Variant,
  currencyRate: number,
  productId: string,
  pricingSetting?: B2BPricingSetting,
) {
  if (!pricingSetting) return variant.price;
  if (pricingSetting.b2bPricingType === "PRICE_LIST") {
    const b2bPrice = (pricingSetting.b2bPricingSetting as any)
      .find((item: any) => item.id === productId)
      ?.variants?.find((item: any) => item.id === variant.id)?.newPrice;
    return b2bPrice
      ? Math.min(b2bPrice * currencyRate, variant.price)
      : variant.price;
  }
  if (pricingSetting.b2bPricingType === "PRICE_RULE") {
    const {
      b2bPricingSetting: { first, second, third },
    } = pricingSetting as any;
    const adjustPrice =
      (first === "INCREASE" ? 1 : -1) *
      (second === "PERCENTAGE" ? +variant.price / 100 : currencyRate) *
      +third;
    return Math.max(variant.price + adjustPrice, 0);
  }
  return variant.price;
}

export function findPricingSettingByVariantId(
  activePricingSettings: B2BPricingSetting[],
  variantId: string,
  product: Product,
) {
  try {
    const pricingSettings = activePricingSettings.find((setting) => {
      if (setting?.settingB2BPricingType && setting?.settingB2BPricingType === "QUANTITY_BREAK") {
        return (
          checkProductConditions(setting, product) &&
          checkTimeConditions(setting)
        );
      } else {
        const {
          applyProductType,
          applyProductValue,
          b2bPricingType,
          b2bPricingSetting,
        } = setting;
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
                  applyProductValue.find((i) => i.id === id),
                );
            }
        }

        return false;
      }
    });
    if (pricingSettings?.length < 1) return null;
    return pricingSettings;
  } catch (error) {
    return null;
  }
}

export function filterActivePricingSettings({
  customer,
  pricingSettings,
  market,
}: {
  pricingSettings: B2BPricingSetting[];
  customer: any;
  market: string;
}) {
  return pricingSettings.filter(
    ({
      status,
      applyCustomerType,
      applyCustomerValue,
      applyMarketsType,
      applyMarketsValue,
      startDate,
      endDate,
    }) => {
      if (startDate) {
        if (
          new Date(startDate) > new Date() ||
          (endDate && new Date(endDate) < new Date())
        )
          return false;
      } else if (!status) return false;
      switch (applyCustomerType) {
        case "LOGGED_IN_CUSTOMERS":
          if (!customer) return false;
          break;
        case "NON_LOGGED_IN_CUSTOMERS":
          if (customer) return false;
          break;
        case "CUSTOMER_TAGS":
          if (
            !customer?.tags?.find((tag: string) =>
              applyCustomerValue.includes(tag),
            )
          )
            return false;
          break;
      }
      switch (applyMarketsType) {
        case "SPECIFIC_MARKETS":
          if (!applyMarketsValue.includes(market)) return false;
      }
      return true;
    },
  );
}

//Quantity Break Settings

export function filterActiveQuantityBreakSettings({
  customer,
  quantityBreakSettings,
}: {
  quantityBreakSettings: QuantityBreakDiscount[];
  customer: any;
}) {

  // Since the main extension handles filtering, just return all settings
  // The helper processes already-filtered settings from the main extension
  return quantityBreakSettings;
}

// Simplified approach - the main b2b-pricing extension handles all condition checking
// This helper just processes already-filtered settings

export const checkTimeConditions = (setting: any): boolean => {
  // Simple time check - can be expanded later if needed
  return true;
};

export interface CustomerData {
  id?: number;
  tags?: string[];
  isIncludeCustomerSegments?: boolean;
}


export const checkProductConditions = (setting: any, productDetail: any) => {

  if (setting.applyProductType === "ALL_PRODUCTS") {
    if (!setting?.isExcludeProducts) {
      return true;
    }
    const excludeOption = setting?.excludeProductOption;
    const excludeValue = setting.excludeProductsValue;

    if (excludeOption == "SPECIFIC_PRODUCTS") {
      return !excludeValue?.some(
        (excludeProduct:any) => excludeProduct.id == productDetail.id,
      );
    }
    if (excludeOption == "SPECIFIC_COLLECTIONS") {
      return !excludeValue?.some(({ id }:any) =>
        productDetail.collections.some((collectionId: string) =>
          collectionId.includes(id),
        ),
      );
    }
  }
  if (setting.applyProductType === "SPECIFIC_PRODUCTS") {

    return setting.applyProductValue.some((product: {id:string}) => product.id === productDetail.id);
  }
  if (setting.applyProductType === "SPECIFIC_COLLECTIONS") {

    return productDetail.collections.some((collection: any) => setting.applyProductValue.some((collectionCondition: {id:string}) => collection === collectionCondition.id));
  }
  return false;
};

//End Quantity Break Settings
export function isHiddenProduct({
  hidePriceSetting,
  product,
}: {
  hidePriceSetting?: HidePriceSetting;
  product: Product;
}) {
  if (!hidePriceSetting) return false;
  const { type, value } = hidePriceSetting.hidePriceOnProduct;
  try {
    switch (type) {
      case "all_products":
        return true;
      case "specific_products":
        return value.some(({ id }) => id === product.id);
      case "specific_collections":
        return product.collections.some((id: string) =>
          value.find((i) => i.id === id),
        );
    }
  } catch (error) {
    console.error("Error in isHiddenProduct function", error);
    return false;
  }
}

export function isActiveHidePriceSetting({
  customer,
  hidePriceSetting,
  market,
}: {
  hidePriceSetting: HidePriceSetting;
  customer: any;
  market: string;
}): boolean {
  if (!hidePriceSetting) return false;
  if (hidePriceSetting.logic === "do_not_hide_price") return false;
  switch (hidePriceSetting.hidePriceOnCustomer.type) {
    case "all_customers":
      return true;
    case "non_logged_in_customers":
      return !customer;
    case "customer_tags":
      return customer?.tags?.some((tag: string) =>
        hidePriceSetting.hidePriceOnCustomer.value.includes(tag),
      );
    case "specific_markets":
      return hidePriceSetting.hidePriceOnCustomer.value.includes(market);
  }
}

interface CurrentProduct {
  id: string;
  variants: Variants;
  collections: {
    nodes: {
      id: string;
    }[];
  };
}
interface Variants {
  nodes: Node[];
}
interface Node {
  id: string;
  price: Price;
}
interface Price {
  amount: string;
  currencyCode: string;
}

/**
 * Convert product to B2B price based on the pricing settings
 */
export function convertProductToB2bPrice(
  currentCustomerTag: string[] | undefined,
  currentMarketHandle: string,
  product: CurrentProduct,
  b2bPriceSettings: any[] | undefined,
) {
  const priceSetting = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    product,
    b2bPriceSettings,
  );

  if (!priceSetting) return product;

  function calculateNewPrice(
    originalPrice: string,
    b2bPricingSetting: {
      first: string;
      second: string;
      third: string;
    },
  ) {
    if (b2bPricingSetting.second === "PERCENTAGE") {
      return (
        +originalPrice -
        +originalPrice * (+b2bPricingSetting.third / 100)
      ).toString();
    } else if (b2bPricingSetting.second === "AMOUNT") {
      return (
        +originalPrice -
        +b2bPricingSetting.third * +window.Shopify.currency.rate
      ).toString();
    } else {
      return originalPrice; // Default to no change if second is not PERCENTAGE or AMOUNT
    }
  }

  function calculateNewPriceSpecificProduct(
    originalPrice: string,
    productId: string,
    variantId: string,
    applyProductValue: {
      id: string;
      variants: { id: string }[];
    }[],
    b2bPricingSetting: {
      first: string;
      second: string;
      third: string;
    },
  ) {
    const product = applyProductValue.find((p) => p.id === productId);
    if (!product) return originalPrice;

    const variant = product.variants.find((v) => v.id === variantId);
    if (!variant) return originalPrice;

    return calculateNewPrice(originalPrice, b2bPricingSetting);
  }

  function calculateNewPriceSpecificCollection(
    originalPrice: string,
    collectionIds: string[],
    applyProductValue: {
      id: string;
    }[],
    b2bPricingSetting: {
      first: string;
      second: string;
      third: string;
    },
  ) {
    const isMatch = collectionIds.some((id) =>
      applyProductValue.some((p) => p.id === id),
    );

    if (!isMatch) return originalPrice;

    return calculateNewPrice(originalPrice, b2bPricingSetting);
  }

  function calculateNewPricePriceList(
    originalPrice: string,
    productId: string,
    variantId: string,
    b2bPricingSetting: {
      id: string;
      variants: {
        id: string;
        newPrice: number;
      }[];
    }[],
  ) {
    const product = b2bPricingSetting.find((p) => p.id === productId);
    if (!product) return originalPrice;

    const variant = product.variants.find((v) => v.id === variantId);
    if (!variant) return originalPrice;

    return variant.newPrice.toString();
  }

  if (priceSetting.b2bPricingType === "PRICE_RULE") {
    if (priceSetting.applyProductType === "ALL_PRODUCTS") {
      return {
        ...product,
        variants: {
          nodes: product.variants.nodes.map((variant) => ({
            ...variant,
            price: {
              ...variant.price,
              amount: calculateNewPrice(
                variant.price.amount,
                priceSetting.b2bPricingSetting,
              ),
            },
          })),
        },
      };
    } else if (priceSetting.applyProductType === "SPECIFIC_PRODUCTS") {
      return {
        ...product,
        variants: {
          nodes: product.variants.nodes.map((variant) => ({
            ...variant,
            price: {
              ...variant.price,
              amount: calculateNewPriceSpecificProduct(
                variant.price.amount,
                product.id,
                variant.id,
                priceSetting.applyProductValue,
                priceSetting.b2bPricingSetting,
              ),
            },
          })),
        },
      };
    } else if (priceSetting.applyProductType === "SPECIFIC_COLLECTIONS") {
      return {
        ...product,
        variants: {
          nodes: product.variants.nodes.map((variant) => ({
            ...variant,
            price: {
              ...variant.price,
              amount: calculateNewPriceSpecificCollection(
                variant.price.amount,
                product.collections.nodes.map((c) => c.id),
                priceSetting.applyProductValue,
                priceSetting.b2bPricingSetting,
              ),
            },
          })),
        },
      };
    } else {
      return product;
    }
  } else if (priceSetting.b2bPricingType === "PRICE_LIST") {
    return {
      ...product,
      variants: {
        nodes: product.variants.nodes.map((variant) => ({
          ...variant,
          price: {
            ...variant.price,
            amount: calculateNewPricePriceList(
              variant.price.amount,
              product.id,
              variant.id,
              priceSetting.b2bPricingSetting,
            ),
          },
        })),
      },
    };
  } else {
    return product;
  }
}

/**
 * Finds the first B2B pricing setting that applies to the current customer, market, and product.
 */
export function findB2BPricingSetting(
  currentCustomerTag: string[] | undefined,
  currentMarketHandle: string,
  currentProduct: CurrentProduct,
  b2bPriceSettings: any[] | undefined,
): null | Record<string, any> {
  if (!b2bPriceSettings || b2bPriceSettings.length === 0) return null;

  const now = new Date();

  // Helper function to check if the setting applies to the customer
  function appliesToCustomer(setting: any) {
    if (setting.applyCustomerType === "ALL_CUSTOMERS") {
      return true;
    } else if (setting.applyCustomerType === "CUSTOMER_TAGS") {
      if (!currentCustomerTag) return false;

      return currentCustomerTag.some((tag) =>
        setting.applyCustomerValue.includes(tag),
      );
    } else if (setting.applyCustomerType === "LOGGED_IN_CUSTOMERS") {
      return !!currentCustomerTag; // Checks if customer is logged in
    } else if (setting.applyCustomerType === "NON_LOGGED_IN_CUSTOMERS") {
      return !currentCustomerTag; // Checks if customer is not logged in
    } else {
      return false; // Handles unlisted types like LOGGED_IN_CUSTOMERS
    }
  }

  // Helper function to check if the setting applies to the market
  function appliesToMarket(setting: any) {
    if (setting.applyMarketsType === "ALL_MARKETS") {
      return true;
    } else if (setting.applyMarketsType === "SPECIFIC_MARKETS") {
      return setting.applyMarketsValue.includes(currentMarketHandle);
    } else {
      return false;
    }
  }

  // Helper function to check if the setting applies to the product
  function appliesToProduct(setting: any) {
    if (setting.b2bPricingType === "PRICE_RULE") {
      if (setting.applyProductType === "ALL_PRODUCTS") {
        return true;
      } else if (setting.applyProductType === "SPECIFIC_PRODUCTS") {
        return (setting.applyProductValue as { id: string }[]).some(
          (p) => p.id === currentProduct.id,
        );
      } else if (setting.applyProductType === "SPECIFIC_COLLECTIONS") {
        return currentProduct.collections.nodes.some((c) =>
          (
            setting.applyProductValue as {
              id: string;
            }[]
          ).some((pc) => pc.id === c.id),
        );
      } else {
        return false; // Handles unlisted types like SPECIFIC_COLLECTIONS
      }
    } else if (setting.b2bPricingType === "PRICE_LIST") {
      return (setting.b2bPricingSetting as { id: string }[]).some(
        (p) => p.id === currentProduct.id,
      );
    } else {
      return false;
    }
  }

  // Filter settings that are active based on status and date range
  const activeSettings = b2bPriceSettings.filter((setting) => {
    if (!setting.startDate && !setting.endDate) {
      return setting.status;
    }

    const startDate = new Date(setting.startDate);
    const endDate = setting.endDate ? new Date(setting.endDate) : null;
    return startDate <= now && (endDate === null || endDate >= now);
  });

  // Sort active settings by priority (lower number = higher priority)
  activeSettings.sort((a, b) => a.priority - b.priority);

  // Find the first setting that applies to customer, market, and product
  for (const setting of activeSettings) {
    if (
      appliesToCustomer(setting) &&
      appliesToMarket(setting) &&
      appliesToProduct(setting)
    ) {
      return setting;
    }
  }

  // Return null if no suitable setting is found
  return null;
}

import type {
  CartAttributes,
  ShopifyProductGraphql,
} from "~/interfaces/calculate-b2b-price.interface";

function isIncludeCustomerSegmentCondition(
  setting: QuantityBreakDiscount,
  customerData: CustomerData | undefined,
) {
  if (!customerData) return false;
  const id = setting?.id;

  return customerData?.quantityBreakSegmentMembership?.[id];
}

export function findB2BPricingSetting(
  customer: any,
  currentCustomerTag: string[] | undefined,
  currentMarketHandle: string,
  currentProduct: ShopifyProductGraphql,
  activeB2bPriceSettings: any[] | undefined,
): null | Record<string, any> {
  if (!activeB2bPriceSettings || activeB2bPriceSettings.length === 0)
    return null;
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

  // Find the first setting that applies to customer, market, and product
  for (const setting of activeB2bPriceSettings) {
    if (setting?.settingB2BPricingType === "QUANTITY_BREAK") {
      if (
        checkCustomerConditions(setting, customer) &&
        checkProductConditions(setting, currentProduct) &&
        checkTimeConditions(setting)
      ) {
        return setting;
      }
    } else {
      if (
        appliesToCustomer(setting) &&
        appliesToMarket(setting) &&
        appliesToProduct(setting)
      ) {
        return setting;
      }
    }
  }

  return null;
}

function findPriceForVariantInOtherSettings(
  variant: any,
  product: ShopifyProductGraphql,
  customer: any,
  currentCustomerTag: string[] | undefined,
  currentMarketHandle: string,
  allSettings: any[] | undefined,
  excludeSettingId: number,
): { price: string; setting: any } | null {
  if (!allSettings) return null;

  const appliesToCustomer = (setting: any) => {
    if (setting.applyCustomerType === "ALL_CUSTOMERS") return true;
    if (setting.applyCustomerType === "CUSTOMER_TAGS") {
      if (!currentCustomerTag) return false;
      return currentCustomerTag.some((tag) =>
        setting.applyCustomerValue.includes(tag),
      );
    }
    if (setting.applyCustomerType === "LOGGED_IN_CUSTOMERS")
      return !!currentCustomerTag;
    if (setting.applyCustomerType === "NON_LOGGED_IN_CUSTOMERS")
      return !currentCustomerTag;
    return false;
  };

  const appliesToMarket = (setting: any) => {
    if (setting.applyMarketsType === "ALL_MARKETS") return true;
    if (setting.applyMarketsType === "SPECIFIC_MARKETS") {
      return setting.applyMarketsValue.includes(currentMarketHandle);
    }
    return false;
  };

  for (const setting of allSettings) {
    if (
      setting.b2bPricingType !== "PRICE_LIST" ||
      setting.id === excludeSettingId
    ) {
      continue;
    }

    if (!appliesToCustomer(setting) || !appliesToMarket(setting)) {
      continue;
    }

    const productInList = (
      setting.b2bPricingSetting as { id: string; variants: any[] }[]
    ).find((p) => p.id === product.id);

    if (!productInList) continue;

    const variantInList = productInList.variants?.find(
      (v) => v.id === variant.id,
    );

    if (variantInList && variantInList.newPrice) {
      return {
        price: variantInList.newPrice.toString(),
        setting: setting,
      };
    }
  }

  return null;
}

/**
 * Convert product to B2B price based on the pricing settings
 */

export function convertProductToB2bProduct(
  currentCustomerTag: string[] | undefined,
  currentMarketHandle: string,
  product: ShopifyProductGraphql,
  b2bPriceSettings: any[] | undefined,
  customer: any,
) {
  const priceSetting = findB2BPricingSetting(
    customer,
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
      return (+originalPrice - +b2bPricingSetting.third).toString();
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

  function variantExistsInPriceListSetting(
    productId: string,
    variantId: string,
    b2bPricingSetting: {
      id: string;
      variants: {
        id: string;
        newPrice: number;
      }[];
    }[],
  ): boolean {
    const product = b2bPricingSetting.find((p) => p.id === productId);
    if (!product) return false;

    const variant = product.variants?.find((v) => v.id === variantId);
    return !!variant;
  }

  const calculateNewPriceQuantityBreak = (
    priceSetting: QuantityBreakDiscount,
    product: ShopifyProductGraphql,
  ) => {
    const totalQuantity = product.variants.nodes.reduce(
      (acc, variant) => acc + (+variant?.quantity || 0),
      0,
    );

    // else {
    //   for (let i = 0; i < discountRanges.length; i++) {
    //     const range = discountRanges[i];
    //     const hasNextRange = i < discountRanges.length - 1;
    //     const nextRange = hasNextRange ? discountRanges[i + 1] : null;
    //     if (totalQuantity >= Number(range.quantityFrom) &&
    //       ((Number(nextRange?.quantityFrom) === 0 || totalQuantity <= Number(nextRange?.quantityFrom)) || i === discountRanges.length - 1)) {
    //       foundRange = range;
    //       break;
    //     }
    //   }

    // }

    const { discountRanges } = priceSetting;
    let foundRange = null;

    const { isSetQuantityTo } = priceSetting;
    if (isSetQuantityTo) {
      foundRange = discountRanges.find(
        (range) =>
          totalQuantity >= Number(range.quantityFrom) &&
          (Number(range.quantityTo) === 0 ||
            totalQuantity <= Number(range.quantityTo)),
      );
    } else {
      for (let i = 0; i < discountRanges.length; i++) {
        const range = discountRanges[i];
        const hasNextRange = i < discountRanges.length - 1;
        const nextRange = hasNextRange ? discountRanges[i + 1] : null;
        if (
          totalQuantity >= Number(range.quantityFrom) &&
          (Number(nextRange?.quantityFrom) === 0 ||
            totalQuantity < Number(nextRange?.quantityFrom) ||
            i === discountRanges.length - 1)
        ) {
          foundRange = range;
          break;
        }
      }
    }

    if (!foundRange) return product;
    const { discountType, value } = foundRange;

    return {
      ...product,
      variants: {
        nodes: product.variants.nodes.map((variant) => ({
          ...variant,
          price:
            discountType === "percentage"
              ? (+variant?.price || 0) -
                ((+variant?.price || 0) * Number(value)) / 100
              : (+variant?.price || 0) - Number(value),
          originalPrice: variant?.price || 0,
          priceSettingId: priceSetting?.id,
          discountType: discountType == "percentage" ? "PERCENTAGE" : "AMOUNT",
          discountValue: value,
          discountAmount:
            discountType === "percentage"
              ? ((+variant?.price || 0) * Number(value)) / 100
              : +value || 0,
          message: priceSetting?.message,
        })),
      },
    };
  };

  if (priceSetting.settingB2BPricingType === "QUANTITY_BREAK") {
    const newProduct = calculateNewPriceQuantityBreak(
      priceSetting as QuantityBreakDiscount,
      product,
    );
    return newProduct;
  } else {
    if (priceSetting.b2bPricingType === "PRICE_RULE") {
      if (priceSetting.applyProductType === "ALL_PRODUCTS") {
        return {
          ...product,
          variants: {
            nodes: product.variants.nodes.map((variant) => {
              const b2bPrice = calculateNewPrice(
                variant.price,
                priceSetting.b2bPricingSetting,
              );

              const discountAmount = +variant.price - +b2bPrice;

              return {
                ...variant,
                price: b2bPrice,
                originalPrice: variant.price,
                priceSettingId: priceSetting.id,
                discountType: priceSetting.b2bPricingSetting.second,
                discountValue: priceSetting.b2bPricingSetting.third,
                discountAmount,
                message: priceSetting?.name,
              };
            }),
          },
        };
      } else if (priceSetting.applyProductType === "SPECIFIC_PRODUCTS") {
        return {
          ...product,
          variants: {
            nodes: product.variants.nodes.map((variant) => {
              const b2bPrice = calculateNewPriceSpecificProduct(
                variant.price,
                product.id,
                variant.id,
                priceSetting.applyProductValue,
                priceSetting.b2bPricingSetting,
              );
              const discountAmount = +variant.price - +b2bPrice;
              return {
                ...variant,
                price: b2bPrice,
                originalPrice: variant.price,
                priceSettingId: priceSetting.id,
                discountType: priceSetting.b2bPricingSetting.second,
                discountValue: priceSetting.b2bPricingSetting.third,
                discountAmount,
                message: priceSetting?.name,
              };
            }),
          },
        };
      } else if (priceSetting.applyProductType === "SPECIFIC_COLLECTIONS") {
        return {
          ...product,
          variants: {
            nodes: product.variants.nodes.map((variant) => {
              const b2bPrice = calculateNewPriceSpecificCollection(
                variant.price,
                product.collections.nodes.map((c) => c.id),
                priceSetting.applyProductValue,
                priceSetting.b2bPricingSetting,
              );
              const discountAmount = +variant.price - +b2bPrice;
              return {
                ...variant,
                price: b2bPrice,
                originalPrice: variant.price,
                priceSettingId: priceSetting.id,
                discountType: priceSetting.b2bPricingSetting.second,
                discountValue: priceSetting.b2bPricingSetting.third,
                discountAmount,
                message: priceSetting?.name,
              };
            }),
          },
        };
      } else {
        return product;
      }
    } else if (priceSetting.b2bPricingType === "PRICE_LIST") {
      return {
        ...product,
        variants: {
          nodes: product.variants.nodes.map((variant) => {
            let b2bPrice = calculateNewPricePriceList(
              variant.price,
              product.id,
              variant.id,
              priceSetting.b2bPricingSetting,
            );
            let appliedSetting = priceSetting;

            const variantExistsInPrimary = variantExistsInPriceListSetting(
              product.id,
              variant.id,
              priceSetting.b2bPricingSetting,
            );

            if (!variantExistsInPrimary) {
              const fallbackResult = findPriceForVariantInOtherSettings(
                variant,
                product,
                customer,
                currentCustomerTag,
                currentMarketHandle,
                b2bPriceSettings,
                priceSetting.id,
              );

              if (fallbackResult) {
                b2bPrice = fallbackResult.price;
                appliedSetting = fallbackResult.setting;
              }
            }

            const discountAmount = +variant.price - +b2bPrice;
            return {
              ...variant,
              price: b2bPrice,
              originalPrice: variant.price,
              priceSettingId: appliedSetting.id,
              discountType: "",
              discountValue: "",
              discountAmount,
              message: appliedSetting?.name,
            };
          }),
        },
      };
    } else {
      return product;
    }
  }
}

export async function getProductDetails(
  graphql: any,
  productsInCart: { variantId: number }[],
  needsCollections: boolean = true,
) {
  const query = needsCollections
    ? `
      query GetData($ids: [ID!]!) {
        nodes(ids: $ids) {
          ... on ProductVariant {
            id
            price
            product {
              id
              collections(first: 50) {
                nodes {
                  id
                }
              }
            }
          }
        }
      }
    `
    : `
      query GetData($ids: [ID!]!) {
        nodes(ids: $ids) {
          ... on ProductVariant {
            id
            price
            product {
              id
            }
          }
        }
      }
    `;

  const response = await graphql(query, {
    variables: {
      ids: productsInCart.map(
        (product) => `gid://shopify/ProductVariant/${product.variantId}`,
      ),
    },
  });

  // const response = await graphql(
  //   `
  //     query GetData($ids: [ID!]!) {
  //       nodes(ids: $ids) {
  //         ... on Product {
  //           id
  //           collections(first: 250) {
  //             nodes {
  //               id
  //             }
  //           }
  //           variants(first: 250) {
  //             nodes {
  //               id
  //               title
  //               price
  //             }
  //           }
  //         }
  //       }
  //     }
  //   `,
  //   {
  //     variables: {
  //       ids: itemWithProductId.map(
  //         (product) => `gid://shopify/Product/${product.productId}`,
  //       ),
  //     },
  //   },
  // );

  const data = await response.json();
  const productDetails = data.data.nodes as Array<{
    id: string;
    price: string;
    product: {
      id: string;
      collections?: {
        nodes: Array<{
          id: string;
        }>;
      };
    };
  }>;

  return productDetails
    .filter((item) => item)
    .map((item) => {
      return {
        id: item.product.id,
        collections: item.product.collections || { nodes: [] },
        variants: {
          nodes: [
            {
              id: item.id,
              price: item.price,
            },
          ],
        },
      };
    });

  // return productDetails.map((product) => {
  //   return {
  //     ...product,
  //     variants: {
  //       nodes: product.variants.nodes.filter((variant) =>
  //         productsInCart.some(
  //           (productInCart) =>
  //             +productInCart.variantId === +variant.id.split("/").pop()!,
  //         ),
  //       ),
  //     },
  //   };
  // });
}

export function convertB2bProductsToCartAttributes(
  b2bProducts: ShopifyProductGraphql[],
): CartAttributes {
  return {
    variants: b2bProducts.flatMap((product) => {
      return product.variants.nodes
        .map((variant) => ({
          id: variant.id.split("/").pop()!,
          discountAmount: variant.discountAmount ?? 0,
          pricingSettingId: variant.priceSettingId ?? -1,
          discountType: variant.discountType ?? "",
          discountValue: variant.discountValue ?? "",
          message: variant?.message ?? "",
        }))
        .filter((item) => item.pricingSettingId !== -1);
    }),
  };
}

interface ApplyCollectionValue {
  id: string;
}
interface ApplyProductValue {
  id: string;
  variants: { id: string }[];
}

export interface QuantityBreakDiscount {
  // General settings
  id: number;
  shop: string;
  name: string;
  message: string;
  description: string;
  priority: number;
  settingB2BPricingType: "QUANTITY_BREAK";
  isSetQuantityTo: boolean;
  isExcludeProducts?: boolean;
  excludeProductOption?: "SPECIFIC_PRODUCTS" | "SPECIFIC_COLLECTIONS";
  excludeProductsValue?: (ApplyProductValue | ApplyCollectionValue)[];
  // Active dates
  startDate: string;
  endDate: string;

  // Customer targeting
  applyCustomerType:
    | "ALL_CUSTOMERS"
    | "LOGGED_IN_CUSTOMERS"
    | "SPECIFIC_CUSTOMERS"
    | "CUSTOMER_SEGMENTS"
    | "CUSTOMER_TAGS";
  applyCustomerValueJson: any[];

  // Customer exclusion
  isExcludeCustomer: boolean;
  excludeCustomerOption?: "SPECIFIC_CUSTOMERS" | "CUSTOMER_TAGS";
  excludeCustomerValue?: any[];

  // Product targeting
  applyProductType:
    | "ALL_PRODUCTS"
    | "SPECIFIC_PRODUCTS"
    | "SPECIFIC_COLLECTIONS";
  applyProductValue: any[];

  // Discount ranges
  discountRanges: DiscountRange[];

  // Combination settings
  combinations: {
    productDiscounts: boolean;
    orderDiscounts: boolean;
    shippingDiscounts: boolean;
  };
}

export interface DiscountRange {
  quantityFrom: string;
  quantityTo: string;
  discountType: "percentage" | "fixed";
  value: string;
}

export interface ApplyCustomerValue {
  id: string;
  displayName: string;
  defaultEmailAddress?: {
    emailAddress: string;
  };
}

export interface CustomerData {
  id?: number;
  tags?: string[];
  quantityBreakSegmentMembership?: Record<any, any>;
}

export const checkTimeConditions = (
  setting: QuantityBreakDiscount,
): boolean => {
  const { startDate, endDate } = setting;
  const now = new Date();
  const startDateTime = new Date(startDate);
  let endDateTime = null;
  if (endDate) {
    endDateTime = new Date(endDate);
  }
  return now >= startDateTime && (endDateTime ? now <= endDateTime : true);
};
export const checkTypeConditions = (
  setting: QuantityBreakDiscount,
): boolean => {
  return setting.settingB2BPricingType === "QUANTITY_BREAK";
};

export interface CustomerData {
  id?: number;
  tags?: string[];
  quantityBreakSegmentMembership?: Record<any, any>;
}

export interface CustomerData {
  id?: number;
  tags?: string[];
  quantityBreakSegmentMembership?: Record<any, any>;
}

/**
 * Check if a customer is excluded based on specific customer IDs
 */
export const isCustomerExcludedBySpecific = (
  excludeCustomers: ApplyCustomerValue[],
  customerData?: CustomerData,
): boolean => {
  if (!customerData?.id) {
    return false;
  }

  return excludeCustomers.some((customer) =>
    customer.id.includes(customerData.id!.toString()),
  );
};

/**
 * Check if a customer is excluded based on customer tags
 */
export const isCustomerExcludedByTags = (
  excludeCustomers: string[],
  customerData?: CustomerData,
): boolean => {
  if (!customerData?.tags) {
    return false;
  }

  return excludeCustomers.some((tag) => customerData.tags?.includes(tag));
};

/**
 * Check if a customer is excluded based on all exclusion criteria
 */
export const isCustomerExcluded = (
  setting: QuantityBreakDiscount,
  customerData?: CustomerData,
): boolean => {
  const { isExcludeCustomer, excludeCustomerOption, excludeCustomerValue } =
    setting;

  if (!isExcludeCustomer) return false;

  switch (excludeCustomerOption) {
    case "SPECIFIC_CUSTOMERS":
      return isCustomerExcludedBySpecific(excludeCustomerValue, customerData);

    // case "CUSTOMER_TAGS":
    //   return isCustomerExcludedBySegments(excludeCustomers, customerData);

    case "CUSTOMER_TAGS":
      return isCustomerExcludedByTags(excludeCustomerValue, customerData);

    default:
      return false;
  }
};

/**
 * Check if customer meets the "all customers" condition
 */
export const isAllCustomersCondition = (
  setting: QuantityBreakDiscount,
  customerData?: CustomerData,
): boolean => {
  // If not excluding customers, apply to all
  if (!setting.isExcludeCustomer) {
    return true;
  }

  // If excluding customers, check if current customer is excluded
  return !isCustomerExcluded(setting, customerData);
};

/**
 * Check if customer meets the "logged-in" condition
 */
export const isLoggedInCustomerCondition = (
  setting: QuantityBreakDiscount,
  customerData?: CustomerData,
): boolean => {
  if (setting?.applyCustomerType !== "LOGGED_IN_CUSTOMERS") {
    return false;
  }

  if (!customerData) {
    return false;
  }

  return !isCustomerExcluded(setting, customerData);
};

/**
 * Main function to check if customer conditions are met for a setting
 */
export const checkCustomerConditions = (
  setting: QuantityBreakDiscount,
  customerData?: CustomerData,
): boolean => {
  switch (setting.applyCustomerType) {
    case "ALL_CUSTOMERS":
      return isAllCustomersCondition(setting, customerData);

    case "LOGGED_IN_CUSTOMERS":
      return isLoggedInCustomerCondition(setting, customerData);
    case "SPECIFIC_CUSTOMERS":
      return isSpecificCustomerCondition(setting, customerData);
    case "CUSTOMER_SEGMENTS":
      return isIncludeCustomerSegmentCondition(setting, customerData);
    case "CUSTOMER_TAGS":
      return isIncludeCustomerTagsCondition(setting, customerData);
    default:
      return true; // Default to applicable for unknown types
  }
};

function isSpecificCustomerCondition(
  setting: QuantityBreakDiscount,
  customerData: CustomerData | undefined,
): boolean {
  if (!customerData) return false;

  return setting.applyCustomerValueJson.some((customerValue) =>
    customerValue?.id?.includes(customerData.id),
  );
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
        (excludeProduct) => excludeProduct.id == productDetail.id,
      );
    }
    if (excludeOption == "SPECIFIC_COLLECTIONS") {
      return !excludeValue?.some(({ id }) =>
        productDetail.collections.nodes.some((collection: any) =>
          collection?.id?.includes(id),
        ),
      );
    }
  }
  if (setting.applyProductType === "SPECIFIC_PRODUCTS") {
    return setting.applyProductValue.some(
      (product: any) => product.id === productDetail.id,
    );
  }
  if (setting.applyProductType === "SPECIFIC_COLLECTIONS") {
    return productDetail.collections.nodes.some((collection: any) =>
      setting.applyProductValue.some(
        (collectionCondition: any) => collection.id === collectionCondition.id,
      ),
    );
  }
  return false;
};

function isIncludeCustomerTagsCondition(
  setting: QuantityBreakDiscount,
  customerData: CustomerData | undefined,
) {
  if (!customerData) return false;

  return setting.applyCustomerValueJson.some((tag) =>
    customerData.tags?.includes(tag),
  );
}

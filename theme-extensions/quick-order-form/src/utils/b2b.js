export function findB2BPricingSetting(
  currentCustomerTag,
  currentMarketHandle,
  currentProduct,
  b2bPriceSettings,
) {
  // Chunked metafield may be `{ __chunked: true }` until merged — not an array.
  if (!Array.isArray(b2bPriceSettings) || b2bPriceSettings.length === 0)
    return null;

  const now = new Date();

  // Helper function to check if the setting applies to the customer
  function appliesToCustomer(setting) {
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
  function appliesToMarket(setting) {
    if (setting.applyMarketsType === "ALL_MARKETS") {
      return true;
    } else if (setting.applyMarketsType === "SPECIFIC_MARKETS") {
      return setting.applyMarketsValue.includes(currentMarketHandle);
    } else {
      return false;
    }
  }

  // Helper function to check if the setting applies to the product
  function appliesToProduct(setting) {
    if (setting.b2bPricingType === "PRICE_RULE") {
      if (setting.applyProductType === "ALL_PRODUCTS") {
        return true;
      } else if (setting.applyProductType === "SPECIFIC_PRODUCTS") {
        return setting.applyProductValue.some(
          (p) => p.id === currentProduct.id,
        );
      } else if (setting.applyProductType === "SPECIFIC_COLLECTIONS") {
        return currentProduct.collections.nodes.some((c) =>
          setting.applyProductValue.some((pc) => pc.id === c.id),
        );
      } else {
        return false; // Handles unlisted types like SPECIFIC_COLLECTIONS
      }
    } else if (setting.b2bPricingType === "PRICE_LIST") {
      return setting.b2bPricingSetting.some((p) => p.id === currentProduct.id);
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

/** Applies campaign {@link priceDisplayType} to variant row (original column + isB2BVariant). */
function attachB2bVariantPrice(variant, b2bAmount, priceSetting) {
  const pdt = priceSetting.priceDisplayType;
  const orig = variant.price.amount;
  const changed = String(b2bAmount) !== String(orig);
  const isB2BVariant =
    pdt === "SHOW_NEW_PRICE"
      ? changed
      : changed ||
        pdt === "SHOW_NEW_PRICE_AND_ORIGINAL_PRICE" ||
        pdt === "SHOW_NEW_PRICE_AND_COMPARE_AT_PRICE" ||
        pdt == null;

  return {
    ...variant,
    price: {
      ...variant.price,
      amount: b2bAmount,
      originalAmount: orig,
      b2bPriceDisplayType: pdt,
      ...(changed && { ruleId: priceSetting.id }),
    },
    isB2BVariant,
  };
}

export function convertProductToB2bPrice(
  currentCustomerTag,
  currentMarketHandle,
  product,
  b2bPriceSettings,
) {
  const priceSetting = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    product,
    b2bPriceSettings,
  );

  if (!priceSetting) return product;

  function calculateNewPrice(originalPrice, b2bPricingSetting) {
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
    originalPrice,
    productId,
    variantId,
    applyProductValue,
    b2bPricingSetting,
  ) {
    const product = applyProductValue.find((p) => p.id === productId);
    if (!product) return originalPrice;

    const variant = product.variants.find((v) => v.id === variantId);
    if (!variant) return originalPrice;

    return calculateNewPrice(originalPrice, b2bPricingSetting);
  }

  function calculateNewPriceSpecificCollection(
    originalPrice,
    collectionIds,
    applyProductValue,
    b2bPricingSetting,
  ) {
    const isMatch = collectionIds.some((id) =>
      applyProductValue.some((p) => p.id === id),
    );

    if (!isMatch) return originalPrice;

    return calculateNewPrice(originalPrice, b2bPricingSetting);
  }

  function calculateNewPricePriceList(
    originalPrice,
    productId,
    variantId,
    b2bPricingSetting,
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
          nodes: product.variants.nodes.map((variant) => {
            const b2bAmount = calculateNewPrice(
              variant.price.amount,
              priceSetting.b2bPricingSetting,
            );

            return attachB2bVariantPrice(variant, b2bAmount, priceSetting);
          }),
        },
      };
    } else if (priceSetting.applyProductType === "SPECIFIC_PRODUCTS") {
      return {
        ...product,
        isB2BProduct: true,
        variants: {
          nodes: product.variants.nodes.map((variant) => {
            const b2bAmount = calculateNewPriceSpecificProduct(
              variant.price.amount,
              product.id,
              variant.id,
              priceSetting.applyProductValue,
              priceSetting.b2bPricingSetting,
            );

            return attachB2bVariantPrice(variant, b2bAmount, priceSetting);
          }),
        },
      };
    } else if (priceSetting.applyProductType === "SPECIFIC_COLLECTIONS") {
      return {
        ...product,
        variants: {
          nodes: product.variants.nodes.map((variant) => {
            const b2bAmount = calculateNewPriceSpecificCollection(
              variant.price.amount,
              product.collections.nodes.map((c) => c.id),
              priceSetting.applyProductValue,
              priceSetting.b2bPricingSetting,
            );
            return attachB2bVariantPrice(variant, b2bAmount, priceSetting);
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
          const b2bAmount = calculateNewPricePriceList(
            variant.price.amount,
            product.id,
            variant.id,
            priceSetting.b2bPricingSetting,
          );
          return attachB2bVariantPrice(variant, b2bAmount, priceSetting);
        }),
      },
    };
  } else {
    return product;
  }
}

/**
 * Limits visible variants to those included in the winning B2B campaign
 * (PRICE_LIST variant list, or SPECIFIC_PRODUCTS nested variants).
 */
export function filterVariantsForDisplay(product, b2bPriceSettings) {
  if (!product?.variants?.nodes?.length) return product?.variants?.nodes || [];

  const tags =
    typeof window !== "undefined" ? window.sb2bGlData?.customer?.tags : null;
  const marketHandle =
    typeof window !== "undefined"
      ? window.sb2bGlData?.localization?.market?.handle
      : null;

  const winning = findB2BPricingSetting(
    tags,
    marketHandle,
    product,
    b2bPriceSettings,
  );
  if (!winning) return product.variants.nodes;

  const nodes = product.variants.nodes;

  if (winning.b2bPricingType === "PRICE_LIST") {
    const pl = winning.b2bPricingSetting?.find((p) => p.id === product.id);
    if (!pl?.variants?.length) return nodes;
    const allowed = new Set(pl.variants.map((v) => v.id));
    return nodes.filter((v) => allowed.has(v.id));
  }

  if (
    winning.b2bPricingType === "PRICE_RULE" &&
    winning.applyProductType === "SPECIFIC_PRODUCTS"
  ) {
    const entry = winning.applyProductValue?.find((p) => p.id === product.id);
    if (!entry?.variants?.length) return nodes;
    const allowed = new Set(entry.variants.map((v) => v.id));
    return nodes.filter((v) => allowed.has(v.id));
  }

  return nodes;
}

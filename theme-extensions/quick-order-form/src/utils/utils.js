import { getTranslatedText } from "@/QuickOrderForm";
import { convertProductToB2bPrice, findB2BPricingSetting } from "./b2b";
import { shopifyFormatCurrency } from "./formatMoney";

export function getNodeByPriceAmount(obj, type, getByAttribute = "amount") {
  const nodes = obj.nodes;
  if (!Array.isArray(nodes) || nodes.length === 0) {
    return null;
  }

  let targetNode = nodes[0];
  let targetAmount = parseFloat(targetNode.price[getByAttribute]);

  for (let node of nodes) {
    let amount = parseFloat(node.price[getByAttribute]);
    if (type === "min" && amount < targetAmount) {
      targetAmount = amount;
      targetNode = node;
    } else if (type === "max" && amount > targetAmount) {
      targetAmount = amount;
      targetNode = node;
    }
  }

  return targetNode;
}

export const isDisplayColumn = (column) => {
  const displayedElements =
    window.snapB2bQuickOrderFormData?.quickOrderFormConfig?.displayedElements ||
    [];

  return displayedElements.includes(column);
};

const calculateVariantCustomPrice = (
  variant,
  product,
  priceRule,
  currencyRate,
) => {
  try {
    if (priceRule.b2bPricingType === "PRICE_LIST") {
      const b2bPrice = priceRule.b2bPricingSetting
        .find((item) => item.id === product.id)
        ?.variants?.find((item) => item.id === variant.id)?.newPrice;
      return b2bPrice
        ? Math.min(b2bPrice * currencyRate, +variant.price.amount)
        : +variant.price.amount;
    }
    if (priceRule.b2bPricingType === "PRICE_RULE") {
      const {
        b2bPricingSetting: { first, second, third },
      } = priceRule;
      const adjustPrice =
        (first === "INCREASE" ? 1 : -1) *
        (second === "PERCENTAGE" ? +variant.price.amount / 100 : currencyRate) *
        +third;
      return Math.max(+variant.price.amount + adjustPrice, 0);
    }
  } catch (error) {
    console.error(error);
  }
  return +variant.price.amount;
};

function modifyPriceProduct(product, b2bPricingArr) {
  try {
    let isB2BProduct = false;
    let isB2BVariant = false;

    const matchingPricingConfig = findB2BPricingSetting(
      window.sb2bGlData?.customer?.tags,
      window.sb2bGlData.localization?.market?.handle,
      product,
      b2bPricingArr,
    );

    const modifiedVariants = product.variants.nodes.map((variant) => {
      if (matchingPricingConfig) {
        isB2BProduct = true;
        const priceAmount = calculateVariantCustomPrice(
          variant,
          product,
          matchingPricingConfig,
          window.Shopify?.currency?.rate || 1,
        );
        return {
          ...variant,
          price: {
            ...variant.price,
            amount: priceAmount.toFixed(2), // Format to two decimal places
            originalAmount: variant.price.amount, // Store original price
            ruleId: matchingPricingConfig.id,
          },
          isB2BVariant: true,
        };
      }
      return {
        ...variant,
        isB2BVariant,
        price: {
          ...variant.price,
          originalAmount: variant.price.amount, // Store original price
        },
      };
    });
    return { ...product, variants: { nodes: modifiedVariants }, isB2BProduct };
  } catch (error) {
    console.error(error);
    return product;
  }
}

export function modifyPriceProducts(products, b2bPricingArr) {
  if (!Array.isArray(products)) return [];
  const pricing = Array.isArray(b2bPricingArr) ? b2bPricingArr : [];
  return products.map((item) => ({
    ...item,
    node: convertProductToB2bPrice(
      window.sb2bGlData?.customer?.tags,
      window.sb2bGlData.localization?.market?.handle,
      item.node,
      pricing,
    ),
  }));
}

export const filterActivePriceRules = ({ customer, rules, market }) => {
  return rules.filter(
    ({
      status,
      applyCustomerType,
      applyCustomerValue,
      applyMarketsType,
      applyMarketsValue,
    }) => {
      if (!status) return false;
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
          if (!applyMarketsValue.includes(market)) return false;
      }
      return true;
    },
  );
};

/**
 * Auto round up to nearest number (Ex: set qty increment = 5, input 12 --> round up to 15)
 * @param {number} quantityIncrement Quantity increment
 * @param {number} quantityInput Input
 * @returns Round up number
 */
export const roundUpQuantity = (quantityIncrement = 1, quantityInput = 1) => {
  if (quantityIncrement <= 0) {
    throw new Error("Quantity increment must be greater than zero.");
  }

  return Math.ceil(quantityInput / quantityIncrement) * quantityIncrement;
};

export const validateCartItems = (cartItems, productSettingsMap = null) => {
  const { quickOrderFormConfig } = window.snapB2bQuickOrderFormData;

  const quantityLimitBy =
    quickOrderFormConfig?.setQuantityLimit ?? "by_product_variants"; // "by_product_variants" | "by_product"

  const minValidationMessage = getTranslatedText(
    "minQuantity",
    quickOrderFormConfig?.minValidationMessage,
  );
  const maxValidationMessage = getTranslatedText(
    "maxQuantity",
    quickOrderFormConfig?.maxValidationMessage,
  );

  const errors = [];

  cartItems.forEach((product) => {
    const { variants, id } = product;

    const hasCustomSetting = productSettingsMap && productSettingsMap.has(id);

    // When product has custom settings → always use them (ignore isSetQuantityLimit)
    // When product has no custom settings → only apply if isSetQuantityLimit is enabled
    if (!hasCustomSetting && !quickOrderFormConfig?.isSetQuantityLimit) {
      return;
    }

    let maxQuantity;
    let minQuantity;

    if (hasCustomSetting) {
      const customSettings = productSettingsMap.get(id);
      maxQuantity = Number(customSettings.maxQuantity) || 0;
      minQuantity = Number(customSettings.minQuantity) || 1;
    } else {
      maxQuantity = quickOrderFormConfig?.maxQuantity ?? 0;
      minQuantity = quickOrderFormConfig?.minQuantity ?? 1;
    }

    if (quantityLimitBy === "by_product_variants") {
      for (const variant of variants) {
        const { quantity } = variant;
        if (
          (maxQuantity > 0 && quantity > maxQuantity) ||
          quantity < minQuantity
        ) {
          errors.push({
            refId: id,
            message:
              quantity < minQuantity
                ? minValidationMessage
                    .replaceAll("{min}", minQuantity)
                    .replaceAll("{min_quantity}", minQuantity)
                    .replaceAll("{min_amount}", minQuantity)
                : maxValidationMessage
                    .replaceAll("{max}", maxQuantity)
                    .replaceAll("{max_amount}", maxQuantity)
                    .replaceAll("{max_quantity}", maxQuantity),
          });
          break; // Exit the loop and move to the next product
        }
      }
    } else if (quantityLimitBy === "by_product") {
      const totalQuantity = variants.reduce(
        (sum, variant) => sum + variant.quantity,
        0,
      );
      if (
        (maxQuantity > 0 && totalQuantity > maxQuantity) ||
        totalQuantity < minQuantity
      ) {
        errors.push({
          refId: id,
          message:
            totalQuantity < minQuantity
              ? minValidationMessage
                  .replaceAll("{min}", minQuantity)
                  .replaceAll("{min_quantity}", minQuantity)
                  .replaceAll("{min_amount}", minQuantity)
              : maxValidationMessage
                  .replaceAll("{max}", maxQuantity)
                  .replaceAll("{max_amount}", maxQuantity)
                  .replaceAll("{max_quantity}", maxQuantity),
        });
      }
    }
  });

  return errors;
};

export const validateQuantity = (quantity) => {
  const { quickOrderFormConfig } = window.snapB2bQuickOrderFormData;

  if (!quickOrderFormConfig.isSetQuantityLimit) {
    return;
  }

  if (quantity === 0) {
    return;
  }

  if (quantity < quickOrderFormConfig?.minQuantity) {
    return quickOrderFormConfig?.minValidationMessage?.replace(
      "{min}",
      quickOrderFormConfig?.minQuantity,
    );
  } else if (
    quickOrderFormConfig?.maxQuantity > 0 &&
    quantity > quickOrderFormConfig?.maxQuantity
  ) {
    return quickOrderFormConfig?.maxValidationMessage?.replace(
      "{max}",
      quickOrderFormConfig?.maxQuantity,
    );
  }
};

/**
 *
 * @param {number} amount - Total cart amount
 * @param {Function} getTranslatedText - Translation function
 * @param {Array} cartItems - Array of cart items (optional, for product-specific validation)
 * @param {Map} productSettingsMap - Map of product settings (optional, for product-specific validation)
 * @returns {string | null} Return null if the amount is valid, otherwise return the error message
 * @description Check if the cart amount is valid base on the condition
 */
export const validateAmount = (amount, getTranslatedText) => {
  const { quickOrderFormConfig, moneyFormat } =
    window.snapB2bQuickOrderFormData;

  if (!quickOrderFormConfig.isSetOrderValueLimit) {
    return null;
  }

  // Always use local (global) order value settings
  const minOrderValue = quickOrderFormConfig.minOrderValue || 0;
  const maxOrderValue = quickOrderFormConfig.maxOrderValue || 0;

  if (minOrderValue > 0 && amount < minOrderValue) {
    return getTranslatedText(
      "minAmount",
      quickOrderFormConfig.minOrderValueValidationMessage,
    ).replaceAll(
      "{min_amount}",
      shopifyFormatCurrency(
        minOrderValue * +window.Shopify.currency.rate * 100,
        moneyFormat,
      ),
    );
  }

  if (maxOrderValue > 0 && amount > maxOrderValue) {
    return getTranslatedText(
      "maxAmount",
      quickOrderFormConfig.maxOrderValueValidationMessage,
    ).replaceAll(
      "{max_amount}",
      shopifyFormatCurrency(
        maxOrderValue * +window.Shopify.currency.rate * 100,
        moneyFormat,
      ),
    );
  }

  return null;
};

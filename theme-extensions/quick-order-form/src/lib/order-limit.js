import { shopifyFormatCurrency } from "@/utils/formatMoney";

export async function findOrderLimitSettingMatchConditions(
  orderLimits,
  product,
  customer,
) {
  if (!orderLimits || orderLimits.length === 0) return null;

  for (const orderLimit of orderLimits) {
    if (orderLimit.limitLevel === "PER_PRODUCT") {
      const [isMatchCustomer, isMatchProduct] = await Promise.all([
        isMatchApplyToCustomer(orderLimit, customer),
        isMatchApplyToProduct(orderLimit, product),
      ]);

      if (isMatchCustomer && isMatchProduct) {
        return orderLimit;
      }
    } else {
      const isMatchCustomer = await isMatchApplyToCustomer(
        orderLimit,
        customer,
      );
      if (isMatchCustomer) {
        return orderLimit;
      }
    }
  }

  return null;
}

async function isMatchApplyToCustomer(orderLimit, customer) {
  switch (orderLimit.applyCustomerType) {
    case "ALL_CUSTOMERS": {
      if (orderLimit.excludeCustomers) {
        return validateExcludeCustomer(orderLimit, customer);
      }

      return true;
    }
    case "LOGGED_IN_CUSTOMERS": {
      if (orderLimit.excludeCustomers) {
        return validateExcludeCustomer(orderLimit, customer);
      }

      return !!customer;
    }
    case "SPECIFIC_CUSTOMERS": {
      if (!customer) return false;
      return (
        orderLimit.applyCustomerValue.findIndex(
          (customerCondition) =>
            customerCondition.id.split("/").pop() === customer.id.toString(),
        ) !== -1
      );
    }
    case "CUSTOMER_TAGS": {
      if (!customer) return false;
      return orderLimit.applyCustomerValue.some((tag) =>
        customer.tags.includes(tag),
      );
    }
    case "CUSTOMER_SEGMENTS": {
      if (!customer) return false;

      try {
        const segmentList = orderLimit.applyCustomerValue.map((item) =>
          item.id.split("/").pop(),
        );
        const isCurrentCustomerBelongToAnySegment = await fetch(
          "/apps/snap-b2b/customer-segment-membership?customerId=" +
            window.sb2bGlData.customer.id +
            "&segmentIds=" +
            segmentList.join(","),
        );

        const { isMember } = await isCurrentCustomerBelongToAnySegment.json();

        return isMember;
      } catch (error) {
        console.error("Error checking customer segment membership:", error);
        return false;
      }
    }

    default:
      return false;
  }
}

async function isMatchApplyToProduct(orderLimit, currentProduct) {
  switch (orderLimit.applyProductType) {
    case "ALL_PRODUCTS": {
      if (orderLimit.excludeProducts) {
        if (orderLimit.excludeProductOption === "SPECIFIC_PRODUCTS") {
          return !orderLimit.excludeProductValue.some(
            (product) =>
              product.id.split("/").pop() === currentProduct.id.toString(),
          );
        } else if (orderLimit.excludeProductOption === "SPECIFIC_COLLECTIONS") {
          const response = await fetch(
            "/apps/snap-b2b/check-product-in-collections",
            {
              method: "POST",
              body: JSON.stringify({
                productId: currentProduct.id,
                collectionIds: orderLimit.excludeProductValue.map((item) =>
                  item.id.split("/").pop(),
                ),
              }),
            },
          );
          const { isInAnyCollection } = await response.json();

          return !isInAnyCollection;
        }
      }
      return true;
    }
    case "SPECIFIC_PRODUCTS": {
      return orderLimit.applyProductValue.some(
        (product) =>
          product.id.split("/").pop() === currentProduct.id.toString(),
      );
    }
    case "SPECIFIC_COLLECTIONS": {
      const response = await fetch(
        "/apps/snap-b2b/check-product-in-collections",
        {
          method: "POST",
          body: JSON.stringify({
            productId: currentProduct.id,
            collectionIds: orderLimit.applyProductValue.map((item) =>
              item.id.split("/").pop(),
            ),
          }),
        },
      );
      const { isInAnyCollection } = await response.json();
      return isInAnyCollection;
    }
    default:
      return false;
  }
}

function validateExcludeCustomer(orderLimit, customer) {
  if (!customer) return true;

  if (orderLimit.excludeCustomerOption === "SPECIFIC_CUSTOMERS") {
    return !orderLimit.excludeCustomerValue.some(
      (customerCondition) =>
        customerCondition.id.split("/").pop() === customer.id.toString(),
    );
  } else if (orderLimit.excludeCustomerOption === "CUSTOMER_TAGS") {
    return !orderLimit.excludeCustomerValue.some((tag) =>
      customer.tags.includes(tag),
    );
  }
}

export function isCartItemValidOrderLimitSetting(
  cartItem,
  orderLimitSetting,
  cartItems,
) {
  if (!cartItem || !orderLimitSetting) return true;

  const limitValue = Number(orderLimitSetting.limitValue);
  if (!Number.isFinite(limitValue) || limitValue < 0) return true;

  switch (orderLimitSetting.limitLevel) {
    case "PER_PRODUCT": {
      switch (orderLimitSetting.limitType) {
        case "MIN_ORDER_QUANTITY": {
          const selectedVariants = (cartItem.variants || []).filter(
            (variant) => (variant?.quantity ?? 0) > 0,
          );

          if (selectedVariants.length === 0) return true;

          return selectedVariants.every(
            (variant) => (variant.quantity ?? 0) >= limitValue,
          );
        }
        case "MAX_ORDER_QUANTITY": {
          const selectedVariants = (cartItem.variants || []).filter(
            (variant) => (variant?.quantity ?? 0) > 0,
          );

          if (selectedVariants.length === 0) return true;

          return selectedVariants.every(
            (variant) => (variant.quantity ?? 0) <= limitValue,
          );
        }
        case "MIN_ORDER_AMOUNT": {
          const totalAmount = cartItem.variants.reduce(
            (acc, variant) =>
              acc + variant.quantity * +variant.price.originalAmount,
            0,
          );

          const limitAmount = +limitValue * window.Shopify.currency.rate;

          return totalAmount >= limitAmount;
        }
        case "MAX_ORDER_AMOUNT": {
          const totalAmount = cartItem.variants.reduce(
            (acc, variant) =>
              acc + variant.quantity * +variant.price.originalAmount,
            0,
          );

          const limitAmount = +limitValue * window.Shopify.currency.rate;

          return totalAmount <= limitAmount;
        }
        default:
          return true;
      }
    }
    case "PER_ORDER": {
      switch (orderLimitSetting.limitType) {
        case "MIN_ORDER_QUANTITY": {
          const totalQuantity = cartItems
            .flatMap((p) => p.variants)
            .reduce((sum, v) => sum + (v.quantity || 0), 0);

          return totalQuantity >= limitValue;
        }
        case "MAX_ORDER_QUANTITY": {
          const totalQuantity = cartItems
            .flatMap((p) => p.variants)
            .reduce((sum, v) => sum + (v.quantity || 0), 0);

          return totalQuantity <= limitValue;
        }
        case "MIN_ORDER_AMOUNT": {
          const totalAmount = cartItems
            .flatMap((p) => p.variants)
            .reduce(
              (sum, v) => sum + (v.quantity * +v.price.originalAmount || 0),
              0,
            );

          return totalAmount >= +limitValue * window.Shopify.currency.rate;
        }
        case "MAX_ORDER_AMOUNT": {
          const totalAmount = cartItems
            .flatMap((p) => p.variants)
            .reduce(
              (sum, v) => sum + (v.quantity * +v.price.originalAmount || 0),
              0,
            );

          return totalAmount <= +limitValue * window.Shopify.currency.rate;
        }

        default:
          return true;
      }
    }

    default:
      return true;
  }
}

export function buildOrderLimitModalContent(
  cartItem,
  orderLimitSetting,
  cartItems,
) {
  const limitValue = Number(orderLimitSetting?.limitValue);
  const formatMessage = (template, value) => {
    if (!template)
      return `You must choose <strong>at least ${value} products</strong> for this item`;
    return String(template).replace(/\{\{\s*limit_variant\s*\}\}/g, value);
  };

  const title = "Order is not valid";

  if (orderLimitSetting.limitLevel === "PER_PRODUCT") {
    switch (orderLimitSetting.limitType) {
      case "MIN_ORDER_QUANTITY": {
        const variants = Array.isArray(cartItem?.variants)
          ? cartItem.variants
          : [];
        const failing = variants.filter(
          (v) => (v?.quantity ?? 0) > 0 && (v.quantity ?? 0) < limitValue,
        );

        const message = formatMessage(
          orderLimitSetting?.warningMessage,
          limitValue,
        );

        const heading = "Minimum quantity not met:";

        // Single-variant products show product-level message
        if (variants.length <= 1 && variants[0].title === "Default Title") {
          const qty = variants[0]?.quantity ?? 0;
          return {
            title,
            sections: [
              {
                heading,
                bullets: [
                  {
                    text: `<strong>Product ${cartItem?.title}</strong> — ${message} (You've added ${qty})`,
                  },
                ],
              },
            ],
          };
        }

        // Multi-variant: list only failing variants under the product
        const subBullets = failing.map((v) => ({
          text: `<strong>${v.title}</strong> — ${message} (You've added ${v.quantity ?? 0})`,
        }));

        return {
          title,
          sections: [
            {
              heading,
              bullets: [
                {
                  text: `<strong>Product ${cartItem?.title}</strong>:`,
                  subBullets,
                },
              ],
            },
          ],
        };
      }
      case "MAX_ORDER_QUANTITY": {
        const variants = Array.isArray(cartItem?.variants)
          ? cartItem.variants
          : [];
        const failing = variants.filter(
          (v) => (v?.quantity ?? 0) > 0 && (v.quantity ?? 0) > limitValue,
        );

        const messageBase = orderLimitSetting?.warningMessage;
        const message = messageBase
          ? String(messageBase).replace(
              /\{\{\s*limit_variant\s*\}\}/g,
              limitValue,
            )
          : `You must choose <strong>at most ${limitValue} per variant</strong> for this item`;

        const heading = "Exceeds maximum quantity:";

        // Single-variant products show product-level message
        if (variants.length <= 1 && variants[0].title === "Default Title") {
          const qty = variants[0]?.quantity ?? 0;
          return {
            title,
            sections: [
              {
                heading,
                bullets: [
                  {
                    text: `<strong>Product ${cartItem?.title}</strong> — ${message} (You've added ${qty})`,
                  },
                ],
              },
            ],
          };
        }

        // Multi-variant: list only failing variants under the product
        const subBullets = failing.map((v) => ({
          text: `${v.title} — ${message} (You've added ${v.quantity ?? 0})`,
        }));

        return {
          title,
          sections: [
            {
              heading,
              bullets: [
                {
                  text: `<strong>Product${cartItem?.title}</strong>:`,
                  subBullets,
                },
              ],
            },
          ],
        };
      }
      case "MIN_ORDER_AMOUNT": {
        const variants = Array.isArray(cartItem?.variants)
          ? cartItem.variants
          : [];
        const limitAmount = +limitValue * window.Shopify.currency.rate;

        const failing = variants.filter(
          (v) => v.quantity * +v.price.originalAmount < limitAmount,
        );

        const message = String(orderLimitSetting?.warningMessage).replace(
          /\{\{\s*limit_variant\s*\}\}/g,
          shopifyFormatCurrency(
            limitAmount * 100,
            window.sb2bGlData.shop.money_format,
          ),
        );

        const heading = "Minimum order value not met:";

        // Single-variant products show product-level message
        if (variants.length <= 1 && variants[0].title === "Default Title") {
          const totalAmount =
            (variants[0]?.quantity ?? 0) * +variants[0]?.price.originalAmount;
          const totalAmountFormatted = shopifyFormatCurrency(
            totalAmount * 100,
            window.sb2bGlData.shop.money_format,
          );
          return {
            title,
            sections: [
              {
                heading,
                bullets: [
                  {
                    text: `<strong>Product ${cartItem?.title}</strong> — ${message} (Your total: ${totalAmountFormatted})`,
                  },
                ],
              },
            ],
          };
        }

        // Multi-variant: list only failing variants under the product
        const subBullets = failing.map((v) => ({
          text: `${v.title} — ${message} (Your total: ${shopifyFormatCurrency(v.quantity * +v.price.originalAmount * 100, window.sb2bGlData.shop.money_format)})`,
        }));

        return {
          title,
          sections: [
            {
              heading,
              bullets: [
                {
                  text: `Product ${cartItem?.title}:`,
                  subBullets,
                },
              ],
            },
          ],
        };
      }
      case "MAX_ORDER_AMOUNT": {
        const variants = Array.isArray(cartItem?.variants)
          ? cartItem.variants
          : [];
        const limitAmount = +limitValue * window.Shopify.currency.rate;

        const failing = variants.filter(
          (v) => v.quantity * +v.price.originalAmount > limitAmount,
        );

        const message = String(orderLimitSetting?.warningMessage).replace(
          /\{\{\s*limit_variant\s*\}\}/g,
          shopifyFormatCurrency(
            limitAmount * 100,
            window.sb2bGlData.shop.money_format,
          ),
        );

        const heading = "Exceeds maximum order value:";

        // Single-variant products show product-level message
        if (variants.length <= 1 && variants[0].title === "Default Title") {
          const totalAmount =
            (variants[0]?.quantity ?? 0) * +variants[0]?.price.originalAmount;
          const totalAmountFormatted = shopifyFormatCurrency(
            totalAmount * 100,
            window.sb2bGlData.shop.money_format,
          );
          return {
            title,
            sections: [
              {
                heading,
                bullets: [
                  {
                    text: `<strong>Product ${cartItem?.title}</strong> — ${message} (Your total: ${totalAmountFormatted})`,
                  },
                ],
              },
            ],
          };
        }

        // Multi-variant: list only failing variants under the product
        const subBullets = failing.map((v) => ({
          text: `${v.title} — ${message} (Your total: ${shopifyFormatCurrency(v.quantity * +v.price.originalAmount * 100, window.sb2bGlData.shop.money_format)})`,
        }));

        return {
          title,
          sections: [
            {
              heading,
              bullets: [
                {
                  text: `Product ${cartItem?.title}:`,
                  subBullets,
                },
              ],
            },
          ],
        };
      }
    }
  } else {
    switch (orderLimitSetting.limitType) {
      case "MIN_ORDER_QUANTITY": {
        const limitValue = +orderLimitSetting.limitValue;
        const totalAdded = cartItems
          .flatMap((p) => p.variants)
          .reduce((sum, v) => sum + (v.quantity || 0), 0);

        return {
          title,
          sections: [
            {
              heading: "Minimum order quantity not met:",
              bullets: [
                {
                  text: `You must choose <strong>at least ${limitValue} products</strong> (You’ve added ${totalAdded})`,
                },
              ],
              isBulletList: false,
            },
          ],
        };
      }
      case "MAX_ORDER_QUANTITY": {
        const limitValue = +orderLimitSetting.limitValue;
        const totalAdded = cartItems
          .flatMap((p) => p.variants)
          .reduce((sum, v) => sum + (v.quantity || 0), 0);

        return {
          title,
          sections: [
            {
              heading: "Exceeds maximum order quantity:",
              bullets: [
                {
                  text: `You can only choose <strong>up to ${limitValue} products</strong> (You’ve added ${totalAdded})`,
                },
              ],
              isBulletList: false,
            },
          ],
        };
      }
      case "MIN_ORDER_AMOUNT": {
        const limitValue = shopifyFormatCurrency(
          +orderLimitSetting.limitValue * window.Shopify.currency.rate * 100,
          window.sb2bGlData.shop.money_format,
        );

        const totalAdded = cartItems
          .flatMap((p) => p.variants)
          .reduce(
            (sum, v) => sum + (v.quantity * +v.price.originalAmount || 0),
            0,
          );
        const totalAddedFormatted = shopifyFormatCurrency(
          totalAdded * 100,
          window.sb2bGlData.shop.money_format,
        );

        return {
          title,
          sections: [
            {
              heading: "Minimum order amount not met:",
              bullets: [
                {
                  text: `Your order amount must be <strong>greater than (or equal to) ${limitValue}</strong> (your total: ${totalAddedFormatted})`,
                },
              ],
              isBulletList: false,
            },
          ],
        };
      }
      case "MAX_ORDER_AMOUNT": {
        const limitValue = shopifyFormatCurrency(
          +orderLimitSetting.limitValue * window.Shopify.currency.rate * 100,
          window.sb2bGlData.shop.money_format,
        );

        const totalAdded = cartItems
          .flatMap((p) => p.variants)
          .reduce(
            (sum, v) => sum + (v.quantity * +v.price.originalAmount || 0),
            0,
          );
        const totalAddedFormatted = shopifyFormatCurrency(
          totalAdded * 100,
          window.sb2bGlData.shop.money_format,
        );

        return {
          title,
          sections: [
            {
              heading: "Exceeds maximum order amount:",
              bullets: [
                {
                  text: `Your order amount must be <strong>less than (or equal to) ${limitValue}</strong> (your total: ${totalAddedFormatted})`,
                },
              ],
              isBulletList: false,
            },
          ],
        };
      }

      default:
        break;
    }
  }

  return { title: "Order is not valid", sections: [] };
}

export async function validateOrderLimitAtCheckOut(cartItems) {
  for (const item of cartItems) {
    const orderLimitSetting = await findOrderLimitSettingMatchConditions(
      window.sb2bGlData.orderLimits,
      {
        id: item.id.split("/").pop(),
      },
      window.sb2bGlData.customer,
    );

    if (orderLimitSetting) {
      const isItemValidOrderLimitSetting = isCartItemValidOrderLimitSetting(
        item,
        orderLimitSetting,
        cartItems,
      );

      if (!isItemValidOrderLimitSetting) {
        const modalData = buildOrderLimitModalContent(
          item,
          orderLimitSetting,
          cartItems,
        );
        return {
          success: false,
          modalData,
        };
      }
    }
  }

  return {
    success: true,
    modalData: null,
  };
}

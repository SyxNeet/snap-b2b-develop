import { formatMoney } from "./utils";

export async function findOrderLimitSettingMatchConditions(
  orderLimits: any[],
  product: { id: number; collections: { id: string }[] },
  customer?: {
    id: number;
    tags: string[];
  },
) {
  if (!orderLimits || orderLimits.length === 0) return null;

  for (const orderLimit of orderLimits) {
    if (orderLimit.limitLevel === "PER_PRODUCT") {
      const isMatchCustomer = await isMatchApplyToCustomer(
        orderLimit,
        customer,
      );
      const isMatchProduct = await isMatchApplyToProduct(orderLimit, product);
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

function validateExcludeCustomer(
  orderLimit: any,
  customer?: {
    id: number;
    tags: string[];
  },
) {
  if (!customer) return true;

  if (orderLimit.excludeCustomerOption === "SPECIFIC_CUSTOMERS") {
    return !(orderLimit.excludeCustomerValue as any[]).some(
      (customerCondition: { id: string }) =>
        customerCondition.id.split("/").pop() === customer.id.toString(),
    );
  } else if (orderLimit.excludeCustomerOption === "CUSTOMER_TAGS") {
    return !(orderLimit.excludeCustomerValue as string[]).some((tag) =>
      customer.tags.includes(tag),
    );
  }
}

async function isMatchApplyToProduct(
  orderLimit: any,
  currentProduct: { id: number; collections: { id: string }[] },
) {
  switch (orderLimit.applyProductType) {
    case "ALL_PRODUCTS": {
      if (orderLimit.excludeProducts) {
        if (orderLimit.excludeProductOption === "SPECIFIC_PRODUCTS") {
          return !(orderLimit.excludeProductValue as { id: string }[]).some(
            (product: { id: string }) =>
              product.id.split("/").pop() === currentProduct.id.toString(),
          );
        } else if (orderLimit.excludeProductOption === "SPECIFIC_COLLECTIONS") {
          return !currentProduct.collections.some((item1) =>
            (orderLimit.excludeProductValue as { id: string }[]).some(
              (item2) => item2.id.split("/").pop() === item1.id,
            ),
          );
        }
      }
      return true;
    }
    case "SPECIFIC_PRODUCTS": {
      return (orderLimit.applyProductValue as { id: string }[]).some(
        (product: { id: string }) =>
          product.id.split("/").pop() === currentProduct.id.toString(),
      );
    }
    case "SPECIFIC_COLLECTIONS": {
      return currentProduct.collections.some((item1) =>
        (orderLimit.applyProductValue as { id: string }[]).some(
          (item2) => item2.id.split("/").pop() === item1.id,
        ),
      );
    }
    default:
      return false;
  }
}

async function isMatchApplyToCustomer(
  orderLimit: any,
  customer?: {
    id: number;
    tags: string[];
  },
) {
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
        (orderLimit.applyCustomerValue as any[]).findIndex(
          (customerCondition: { id: string }) =>
            customerCondition.id.split("/").pop() === customer.id.toString(),
        ) !== -1
      );
    }
    case "CUSTOMER_TAGS": {
      if (!customer) return false;
      return (orderLimit.applyCustomerValue as string[]).some((tag) =>
        customer.tags.includes(tag),
      );
    }
    case "CUSTOMER_SEGMENTS": {
      if (!customer) return false;

      try {
        const segmentList = (
          orderLimit.applyCustomerValue as { id: string }[]
        ).map((item) => item.id.split("/").pop());
        const isCurrentCustomerBelongToAnySegment = await fetch(
          "/apps/snap-b2b/customer-segment-membership?customerId=" +
            (window as any).sb2bGlData.customer.id +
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

/**
 * Groups items by product_id.
 * Returns an object where keys are product_id and values are arrays of items.
 */
export function groupItemsByProductId(items: any[]): Record<number, any[]> {
  return items.reduce<Record<number, any[]>>((groups, item) => {
    const key = item.product_id;
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
    return groups;
  }, {});
}

export function groupItemsByKey(
  items: any[],
  key: string,
): Record<string, any[]> {
  return items.reduce<Record<string, any[]>>((groups, item) => {
    const keyValue = item[key];
    if (!groups[keyValue]) groups[keyValue] = [];
    groups[keyValue].push(item);
    return groups;
  }, {});
}

/**
 * Check if every item's quantity is greater than the given number.
 * @param {Array<{ quantity: number, id: number }>} variants
 * @param {number} threshold
 * @returns {boolean}
 */
export function validateLimitOrderQuantity(
  productId: number,
  variants: { quantity: number; id: number; variant_title: string }[],
  operator: ">=" | "<=",
  threshold: number,
  limitType: "MIN_ORDER_QUANTITY" | "MAX_ORDER_QUANTITY",
  limitLevel: "PER_PRODUCT" | "PER_ORDER",
  additional?: {
    orderLimit: any;
    product: any;
  },
): {
  isValid: boolean;
  productId: number;
  variants: { quantity: number; id: number; isValid: boolean }[];
  operator: ">=" | "<=";
  threshold: number;
  limitType: "MIN_ORDER_QUANTITY" | "MAX_ORDER_QUANTITY";
  limitLevel: "PER_PRODUCT" | "PER_ORDER";
  additional?: {
    orderLimit: any;
    product: any;
  };
} {
  if (limitLevel === "PER_PRODUCT") {
    const validatedVariants = variants.map((variant) => {
      const isVariantValid =
        operator === ">="
          ? variant.quantity >= threshold
          : variant.quantity <= threshold;
      return {
        id: variant.id,
        variant_title: variant.variant_title,
        quantity: variant.quantity,
        isValid: isVariantValid,
      };
    });

    const isProductValid = validatedVariants.every(
      (variant) => variant.isValid,
    );

    return {
      isValid: isProductValid,
      productId,
      variants: validatedVariants,
      operator,
      threshold,
      limitType,
      limitLevel,
      additional,
    };
  } else {
    const totalQuantity = variants.reduce(
      (acc, variant) => acc + variant.quantity,
      0,
    );
    const isProductValid =
      operator === ">="
        ? totalQuantity >= threshold
        : totalQuantity <= threshold;
    return {
      isValid: isProductValid,
      productId,
      variants: variants.map((variant) => ({
        id: variant.id,
        variant_title: variant.variant_title,
        quantity: variant.quantity,
        isValid: false,
      })),
      operator,
      threshold,
      limitType,
      limitLevel,
      additional,
    };
  }
}
const customFinalPriceDiscount = ["tk-custom-store.myshopify.com"]
export function validateLimitOrderAmount(
  productId: number,
  variants: {
    original_line_price: number;
    id: number;
    variant_title: string;
    final_line_price: number;
    total_discount: number;
  }[],
  operator: ">=" | "<=",
  threshold: number,
  limitType: "MIN_ORDER_AMOUNT" | "MAX_ORDER_AMOUNT",
  limitLevel: "PER_PRODUCT" | "PER_ORDER",
  additional?: {
    orderLimit: any;
    product: any;
  },
): {
  isValid: boolean;
  productId: number;
  variants: {
    original_line_price: number;
    id: number;
    variant_title: string;
    isValid: boolean;
    final_line_price: number;
    total_discount: number;
  }[];
  operator: ">=" | "<=";
  threshold: number;
  limitType: "MIN_ORDER_AMOUNT" | "MAX_ORDER_AMOUNT";
  limitLevel: "PER_PRODUCT" | "PER_ORDER";
  additional?: {
    orderLimit: any;
    product: any;
  };
} {
  if (limitLevel === "PER_PRODUCT") {
    const validatedVariants = variants.map((variant) => {
      let  isVariantValid = false;
      if(customFinalPriceDiscount.includes(window.sb2bGlData.shop.permanent_domain)){
        isVariantValid = operator === ">="
        ? variant.final_line_price / 100 >= threshold
        : variant.final_line_price / 100 <= threshold;
      } else {
        isVariantValid = operator === ">="
        ? variant.original_line_price / 100 >= threshold
        : variant.original_line_price / 100 <= threshold;
      }
      return {
        id: variant.id,
        original_line_price: variant.original_line_price / 100,
        variant_title: variant.variant_title,
        final_line_price: variant.final_line_price / 100,
        total_discount: variant.total_discount / 100,
        isValid: isVariantValid,
      };
    });

    const isProductValid = validatedVariants.every(
      (variant) => variant.isValid,
    );

    return {
      isValid: isProductValid,
      productId,
      variants: validatedVariants,
      operator,
      threshold,
      limitType,
      limitLevel,
      additional,
    };
  } else {
    let  totalAmount = 0 
    if(customFinalPriceDiscount.includes(window.sb2bGlData.shop.permanent_domain)){
      totalAmount = variants.reduce(
        (acc, variant) => acc + variant.final_line_price / 100,
        0,
      );
    } else {
      totalAmount = variants.reduce(
        (acc, variant) => acc + variant.original_line_price / 100,
        0,
      );
    }
    const isProductValid =
      operator === ">=" ? totalAmount >= threshold : totalAmount <= threshold;
    return {
      isValid: isProductValid,
      productId,
      variants: variants.map((variant) => ({
        id: variant.id,
        original_line_price: variant.original_line_price / 100,
        isValid: false,
        variant_title: variant.variant_title,
        final_line_price: variant.final_line_price / 100,
        total_discount: variant.total_discount / 100,
      })),
      operator,
      threshold,
      limitType,
      limitLevel,
      additional,
    };
  }
}

// Hàm thay placeholder trong message
function formatWarningMessage(msg: string, limitValue: string) {
  return msg.replace(/\{\{limit_variant\}\}/g, limitValue);
}

// Hàm render modal HTML
export function showModal(
  errors: {
    isValid: boolean;
    productId: number;
    variants: Array<{
      id: number;
      original_line_price: number;
      isValid: boolean;
      variant_title: string;
    }>;
    operator: string;
    threshold: number;
    limitType:
      | "MIN_ORDER_QUANTITY"
      | "MAX_ORDER_QUANTITY"
      | "MIN_ORDER_AMOUNT"
      | "MAX_ORDER_AMOUNT";
    limitLevel: "PER_PRODUCT" | "PER_ORDER";
    additional?: {
      orderLimit: any;
      product: any;
    };
  }[],
) {
  const modalEl = document.getElementById("snapb2b-validation-modal");
  if (!modalEl) return;

  const groupedErrors = groupItemsByKey(errors, "limitType");
  const contentHTML = renderErrorList(groupedErrors, errors[0].limitLevel);


  modalEl.innerHTML = `
      <div id="sb__validation-modal" class="sb__overlay">
        <div class="sb__modal">
          <div class="sb__header">
            <h3>Order is not valid</h3>
            <button class="sb__close">✕</button>
          </div>
          <div class="sb__body">${contentHTML}</div>
        </div>
      </div>
    `;

  document.querySelector(".sb__close")?.addEventListener("click", () => {
    modalEl.innerHTML = "";
  });
}

// Tạo nội dung HTML hiển thị lỗi
function renderErrorList(
  groupedErrors: Record<string, any[]>,
  limitLevel: "PER_PRODUCT" | "PER_ORDER",
) {
  const LIMIT_TITLES = {
    MIN_ORDER_QUANTITY: "Minimum quantity not met",
    MAX_ORDER_QUANTITY: "Exceeds maximum quantity",
    MIN_ORDER_AMOUNT: "Minimum order value not met",
    MAX_ORDER_AMOUNT: "Exceeds maximum order value",
  };

  let htmlString = "";

  if (limitLevel === "PER_PRODUCT") {
    for (const [limitType, list] of Object.entries(groupedErrors)) {
      const title =
        LIMIT_TITLES[limitType as keyof typeof LIMIT_TITLES] || limitType;

      const groupItemsHtml = list
        .map((err) => {
          const { product, orderLimit } = err.additional;
          const isAmount =
            orderLimit.limitType === "MIN_ORDER_AMOUNT" ||
            orderLimit.limitType === "MAX_ORDER_AMOUNT";

          const msg = formatWarningMessage(
            orderLimit.warningMessage,
            isAmount
              ? formatMoney(
                  orderLimit.limitValue * +window.Shopify.currency.rate,
                  window.sb2bGlData.shop.money_format,
                )
              : orderLimit.limitValue,
          );

          const variants = err.variants as Array<{
            variant_title?: string;
            quantity: number;
            isValid: boolean;
            original_line_price: number;
          }>;
          const invalidVariants = variants.filter(
            (variant) => !variant.isValid,
          );

          if (
            invalidVariants.length === 1 &&
            !invalidVariants[0].variant_title
          ) {
            return `
              <li>
               <strong>Product ${product.title}</strong> — ${msg} (${isAmount ? "Your total" : "You’ve added"} ${isAmount ? formatMoney(invalidVariants[0].original_line_price ?? 0 * +window.Shopify.currency.rate, window.sb2bGlData.shop.money_format) : invalidVariants[0].quantity})
              </li>`;
          }

          if (orderLimit.limitLevel === "PER_PRODUCT") {
            const variantsHtml = invalidVariants
              .map(
                (v: {
                  variant_title?: string;
                  quantity: number;
                  original_line_price: number;
                  isValid: boolean;
                }) => `
              <li>
                <strong>${v.variant_title}</strong> — ${msg} (${isAmount ? "Your total" : "You’ve added"} ${isAmount ? formatMoney(v.original_line_price ?? 0 * +window.Shopify.currency.rate, window.sb2bGlData.shop.money_format) : v.quantity})
              </li>`,
              )
              .join("");

            return `<li><strong>Product ${product.title}</strong><ul>${variantsHtml}</ul></li>`;
          } else {
            const totalAmount = invalidVariants.reduce(
              (acc, variant) =>
                acc +
                variant.original_line_price * +window.Shopify.currency.rate,
              0,
            );
            const totalQuantity = invalidVariants.reduce(
              (acc, variant) => acc + variant.quantity,
              0,
            );
            return `
            <li>
             <strong>Product ${product.title}</strong> — ${msg} (${isAmount ? "Your total" : "You’ve added"} ${isAmount ? formatMoney(totalAmount, window.sb2bGlData.shop.money_format) : totalQuantity})
            </li>`;
          }
        })
        .join("");

      htmlString += `<div class="sb__error-group">
        <div class="sb__error-title">${title}:</div>
        <ul class="sb__error-list">${groupItemsHtml}</ul>
      </div>`;
    }
  } else {
    const LIMIT_TITLES = {
      MIN_ORDER_QUANTITY: "Minimum order quantity not met",
      MAX_ORDER_QUANTITY: "Exceeds maximum order quantity",
      MIN_ORDER_AMOUNT: "Minimum order amount not met",
      MAX_ORDER_AMOUNT: "Exceeds maximum order amount",
    };

    const title =
      LIMIT_TITLES[Object.keys(groupedErrors)[0] as keyof typeof LIMIT_TITLES];
    const key = Object.keys(groupedErrors)[0];
    const errorItem = groupedErrors[key][0];
    let errorContent = "";

    switch (errorItem.limitType) {
      case "MIN_ORDER_QUANTITY": {
        const totalAdded = errorItem.variants.reduce(
          (acc: number, variant: { quantity: number }) =>
            acc + variant.quantity,
          0,
        );
        errorContent = `You must choose <strong>at least ${errorItem.threshold} products</strong> (You’ve added ${totalAdded})`;
        break;
      }
      case "MAX_ORDER_QUANTITY": {
        const totalAdded = errorItem.variants.reduce(
          (acc: number, variant: { quantity: number }) =>
            acc + variant.quantity,
          0,
        );
        errorContent = `You can only choose <strong>up to ${errorItem.threshold} products</strong> (You’ve added ${totalAdded})`;
        break;
      }
      case "MIN_ORDER_AMOUNT": {
        let totalCartAmount = 0
        if(customFinalPriceDiscount.includes(window.sb2bGlData.shop.permanent_domain)){
          totalCartAmount = errorItem.variants.reduce(
            (acc: number, item: { final_line_price: number }) =>
              acc + item.final_line_price,
            0,
          );
        } else {
          totalCartAmount = errorItem.variants.reduce(
            (acc: number, item: { original_line_price: number }) =>
              acc + item.original_line_price,
            0,
          );
        }
        const limitAmount = +errorItem.threshold;

        errorContent = `Your order amount must be <strong>greater than (or equal to) ${formatMoney(limitAmount, window.sb2bGlData.shop.money_format)}</strong> (your total: ${formatMoney(totalCartAmount, window.sb2bGlData.shop.money_format)})`;
        break;
      }
      case "MAX_ORDER_AMOUNT": {
        let totalCartAmount = 0
        if(customFinalPriceDiscount.includes(window.sb2bGlData.shop.permanent_domain)){
          totalCartAmount = errorItem.variants.reduce(
            (acc: number, item: { final_line_price: number }) =>
              acc + item.final_line_price,
            0,
          );
        } else {
          totalCartAmount = errorItem.variants.reduce(  
            (acc: number, item: { original_line_price: number }) =>
              acc + item.original_line_price,
            0,
          );
        }
        const limitAmount = +errorItem.threshold;

        errorContent = `Your order amount must be <strong>less than (or equal to) ${formatMoney(limitAmount, window.sb2bGlData.shop.money_format)}</strong> (your total: ${formatMoney(totalCartAmount, window.sb2bGlData.shop.money_format)})`;
        break;
      }

      default:
        break;
    }

    htmlString += `<div class="sb__error-group">
    <div class="sb__error-title">${title}:</div>
    <div>${errorContent}</div>
  </div>`;
  }

  return htmlString;
}

export function validateCheckout(
  orderLimit: any,
  variantItems: any[],
  productId: string,
  allCartItems: any[],
) {
  switch (orderLimit.limitLevel) {
    case "PER_PRODUCT": {
      switch (orderLimit.limitType) {
        case "MIN_ORDER_QUANTITY": {
          const validateResult = validateLimitOrderQuantity(
            +productId,
            variantItems,
            ">=",
            +orderLimit.limitValue,
            "MIN_ORDER_QUANTITY",
            "PER_PRODUCT",
            {
              orderLimit,
              product: {
                title: variantItems[0]?.product_title,
              },
            },
          );

          if (!validateResult.isValid) {
            return validateResult;
          }

          break;
        }
        case "MAX_ORDER_QUANTITY": {
          const validateResult = validateLimitOrderQuantity(
            +productId,
            variantItems,
            "<=",
            +orderLimit.limitValue,
            "MAX_ORDER_QUANTITY",
            "PER_PRODUCT",
            {
              orderLimit,
              product: {
                title: variantItems[0]?.product_title,
              },
            },
          );

          if (!validateResult.isValid) {
            return validateResult;
          }

          break;
        }
        case "MIN_ORDER_AMOUNT": {
          const validateResult = validateLimitOrderAmount(
            +productId,
            variantItems,
            ">=",
            +orderLimit.limitValue * +window.Shopify.currency.rate,
            "MIN_ORDER_AMOUNT",
            "PER_PRODUCT",
            {
              orderLimit,
              product: {
                title: variantItems[0]?.product_title,
              },
            },
          );

          if (!validateResult.isValid) {
            return validateResult;
          }
          break;
        }
        case "MAX_ORDER_AMOUNT": {
          const validateResult = validateLimitOrderAmount(
            +productId,
            variantItems,
            "<=",
            +orderLimit.limitValue * +window.Shopify.currency.rate,
            "MAX_ORDER_AMOUNT",
            "PER_PRODUCT",
            {
              orderLimit,
              product: {
                title: variantItems[0]?.product_title,
              },
            },
          );

          if (!validateResult.isValid) {
            return validateResult;
          }
          break;
        }

        default:
          break;
      }
      break;
    }
    case "PER_ORDER": {
      switch (orderLimit.limitType) {
        case "MIN_ORDER_QUANTITY": {
          const validateResult = validateLimitOrderQuantity(
            +productId,
            allCartItems,
            ">=",
            +orderLimit.limitValue,
            "MIN_ORDER_QUANTITY",
            "PER_ORDER",
            {
              orderLimit,
              product: {
                title: allCartItems[0]?.product_title,
              },
            },
          );

          if (!validateResult.isValid) {
            return validateResult;
          }
          break;
        }
        case "MAX_ORDER_QUANTITY": {
          const validateResult = validateLimitOrderQuantity(
            +productId,
            allCartItems,
            "<=",
            +orderLimit.limitValue,
            "MAX_ORDER_QUANTITY",
            "PER_ORDER",
            {
              orderLimit,
              product: {
                title: allCartItems[0]?.product_title,
              },
            },
          );

          if (!validateResult.isValid) {
            return validateResult;
          }
          break;
        }
        case "MIN_ORDER_AMOUNT": {
          const validateResult = validateLimitOrderAmount(
            +productId,
            allCartItems,
            ">=",
            +orderLimit.limitValue * +window.Shopify.currency.rate,
            "MIN_ORDER_AMOUNT",
            "PER_ORDER",
            {
              orderLimit,
              product: {
                title: allCartItems[0]?.product_title,
              },
            },
          );

          if (!validateResult.isValid) {
            return validateResult;
          }
          break;
        }
        case "MAX_ORDER_AMOUNT": {
          const validateResult = validateLimitOrderAmount(
            +productId,
            allCartItems,
            "<=",
            +orderLimit.limitValue * +window.Shopify.currency.rate,
            "MAX_ORDER_AMOUNT",
            "PER_ORDER",
            {
              orderLimit,
              product: {
                title: allCartItems[0]?.product_title,
              },
            },
          );

          if (!validateResult.isValid) {
            return validateResult;
          }
          break;
        }

        default:
          break;
      }
      break;
    }

    default:
      break;
  }
}

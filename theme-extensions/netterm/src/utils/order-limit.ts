import { groupCartItemsByProduct, validateCartItem } from "./order-limit-utils";

export async function validateOrderLimit(orderLimits: any[], customer: any) {
  const cart = await fetch("/cart.js").then((res) => res.json());
  const { items: cartItems } = cart;

  const groupedProducts = groupCartItemsByProduct(cartItems);
  for (const product of groupedProducts) {
    const orderLimitSetting = await findOrderLimitSettingMatchConditions(
      orderLimits,
      {
        id: product.id.toString(),
      },
      customer,
    );
  
    if (orderLimitSetting) {
      const validateCartItemResult = validateCartItem(
        product,
        orderLimitSetting,
        cartItems,
        cart,
      );
      if (!validateCartItemResult.isValid) {
        return validateCartItemResult;
      }
    }
  }

  return {
    isValid: true,
    errors: [],
  };
}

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

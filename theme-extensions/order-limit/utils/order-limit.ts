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
            (window as any).sb2bOrderLimit.currentCustomer.id +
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

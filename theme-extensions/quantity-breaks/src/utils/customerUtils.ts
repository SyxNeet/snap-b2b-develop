import type { ApplyCustomerValue, QuantityBreakDiscount } from "../types";

export interface CustomerData {
  id?: number;
  tags?: string[];
  quantityBreakSegmentMembership?: boolean;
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

function isIncludeCustomerSegmentCondition(
  setting: QuantityBreakDiscount,
  customerData: CustomerData | undefined,
) {
  if (!customerData) return false;
  const id = setting?.id;

  return customerData?.quantityBreakSegmentMembership?.[id];
}

function isIncludeCustomerTagsCondition(
  setting: QuantityBreakDiscount,
  customerData: CustomerData | undefined,
) {
  if (!customerData) return false;

  return setting.applyCustomerValueJson.some((tag) =>
    customerData.tags?.includes(tag),
  );
}

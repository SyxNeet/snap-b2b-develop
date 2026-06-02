import type { DiscountRange, QuantityBreakDiscount } from "../types";

/**
 * Get all settings from global data
 */
export const getAllSettings = () => {
  const pricingSettings = window.sb2bGlData?.pricing_settings ?? [];

  return pricingSettings;
};

/**
 * Sort settings by priority
 */
export const sortSettingsByPriority = (settings: any[]) => {
  return settings.sort((a, b) => a.priority - b.priority);
};

/**
 * Get customer data from global data
 */
export const getCustomerData = () => {
  return window.sb2bGlData?.customer;
};

/**
 * Check if breaks array is empty or invalid
 */
export const isBreaksEmpty = (breaks?: DiscountRange[]): boolean => {
  return !breaks || breaks.length === 0;
};

export const checkTimeConditions = (
  setting: QuantityBreakDiscount,
): boolean => {
  const { startDate, endDate } = setting;
  const now = new Date();
  const startDateTime = new Date(startDate);
  let endDateTime = null
  if(endDate){
     endDateTime = new Date(endDate);
  }
  return now >= startDateTime && ( endDateTime ? now <= endDateTime : true);
};
export const checkTypeConditions = (
  setting: QuantityBreakDiscount,
): boolean => {
  return setting?.settingB2BPricingType === "QUANTITY_BREAK";
};


export const getCustomerSegmentMembership = async (
  segmentIds: string[],
  customerId: string,
) => {
  const response = await fetch(
    `/apps/snap-b2b/customer-segment-membership?customerId=${customerId}&segmentIds=${segmentIds.join(",")}`,
  );
  const { isMember } = await response.json();
  return {
    isMember,
  };
};

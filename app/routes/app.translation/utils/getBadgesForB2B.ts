// Badge mappings for B2B translation fields

// Campaign Pricing badges
export const getCampaignPricingBadges = (fieldType: string): string[] => {
  switch (fieldType) {
    case "discountRange":
      // return ["min_quantity", "max_quantity", "discount_percentage"];
      return [];
    case "unitPrice":
      // return ["price", "currency", "unit"];
      return [];

    case "discount":
      // return ["discount_amount", "discount_percentage", "currency"];
      return [];

    default:
      return [];
  }
};

// Net Terms badges
export const getNetTermsBadges = (fieldType: string): string[] => {
  switch (fieldType) {
    case "contactInformation":
      // return ["customer_name", "email", "phone"];
      return [];

    case "paymentDueOn":
      return ["date"];
    case "confirmationMessage":
      return ["date"];

    case "shippingAddress":
      // return ["address", "city", "country", "postal_code"];
      return [];

    case "shippingMethod":
      // return ["method_name", "delivery_time", "cost"];
      return [];

    case "subtotal":
    case "discounts":
    case "shipping":
    case "tax":
    case "total":
      // return ["amount", "currency"];
      return [];

    case "calculatedAtNextStep":
      // return ["step_name"];
      return [];

    case "confirmationHeading":
      // return ["customer_name", "order_number"];
      return [];

    case "orderNumberLabel":
      return ["number"];
    // return []

    // case "confirmationMessage":
    //   // return ["customer_name", "order_number", "delivery_date"];
    //   return [];

    default:
      return [];
  }
};

// Quick Order Form badges
export const getQuickOrderFormBadges = (fieldType: string): string[] => {
  switch (fieldType) {
    // Search
    case "searchProduct":
    // return ['query'];
    case "noResultsTitle":
    case "noResultsSubtitle":
    // return ['query'];

    // Filter Collection
    case "allSpecificProduct":
    case "allCollections":
    case "searchCollection":
    // case "selectCollection":
      return [];

    // Product info
    case "image":
    // return ['image_url'];
    case "productName":
    // return ['product_name'];
    case "stock":
    // return ['stock'];
    case "originalPrice":
    case "price":
    // return ['price', 'currency'];
    case "productSKU":
    // return ['sku'];
    case "quantity":
      // return ['quantity'];
      return [];

    case "selectVariant":
    case "variant":
      // return ['variant'];
      return [];

    case "cartTotal":
    case "total":
      // return ['amount', 'currency'];
      return [];

    // Buttons
    case "addToCart":
    case "checkout":
    case "chooseVariant":
    case "confirm":
    case "cancel":
    case "removeAll":
    case "previous":
    case "next":
    // return ['product_name', 'quantity'];

    // Notifications
    case "available":
    case "outOfStock":
      return [];

    // return ['product_name'];
    case "itemsSelected":
      return ["Count"];
    case "variantsSelected":
      return ["Count"];
    case "loading":
      return [];

    // Message limit
    case "minQuantity":
      return ["min_quantity"];
    case "maxQuantity":
      return ["max_quantity"];
    case "minAmount":
      return ["min_amount"];
    case "maxAmount":
      return ["max_amount"];
    default:
      return [];
  }
};

// Tax Settings badges
export const getTaxSettingsBadges = (fieldType: string): string[] => {
  switch (fieldType) {
    case "priceExcludeTax":
    case "priceIncludeTax":
      return ["price", "tax display type"];

    default:
      return [];
  }
};

// General B2B badges
export const getB2BBadges = (category: string, fieldType: string): string[] => {
  switch (category) {
    case "campaignPricing":
      return getCampaignPricingBadges(fieldType);
    case "netTerms":
      return getNetTermsBadges(fieldType);
    case "quickOrderForm":
      return getQuickOrderFormBadges(fieldType);
    case "taxSettings":
      return getTaxSettingsBadges(fieldType);
    default:
      return [];
  }
};

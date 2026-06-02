// Transform B2B translation data utilities
// Similar to getTextFloating.ts in Wizz Notification X

export const transformB2BCampaignPricing = (campaignPricingData: any[] | null) => {
  if (!campaignPricingData || !Array.isArray(campaignPricingData) || campaignPricingData.length === 0) {
    return [];
  }

  return campaignPricingData.map((item) => ({
    name: item.name || "Quantity break",
    type: item.type || "QUANTITY_BREAK",
    discountRange: item.discountRange || "Discount range",
    unitPrice: item.unitPrice || "Unit price",
    discount: item.discount || "Discount",
  }));
};

export const transformB2BNetTerms = (netTermsData: any[] | null) => {
  if (!netTermsData || !Array.isArray(netTermsData) || netTermsData.length === 0) {
    return [];
  }

  return netTermsData.map((item) => ({
    name: item.name || "Net terms checkout",
    type: item.type || "NET_TERMS",
    contactInformation: item.contactInformation || "Contact information",
    shippingAddress: item.shippingAddress || "Shipping address",
    shippingMethod: item.shippingMethod || "Shipping method",
    subtotal: item.subtotal || "Subtotal",
    discounts: item.discounts || "Discounts",
    shipping: item.shipping || "Shipping",
    calculatedAtNextStep: item.calculatedAtNextStep || "Calculated at next step",
    tax: item.tax || "Tax",
    total: item.total || "Total",
    confirmationHeading: item.confirmationHeading || "Thank you for your order!",
    orderNumberLabel: item.orderNumberLabel || "Order {number}",
    confirmationMessage: item.confirmationMessage || "We have received your order and will begin preparing it for shipment. Payment for your order is due on {date}",
    payLater: item.payLater || "Pay Later",
    continue: item.continue || "Continue",
    back: item.back || "Back",
    confirm: item.confirm || "Confirm",
    paymentDueOn: item.paymentDueOn || "Your payment is due on {date}",
  }));
};

export const transformB2BQuickOrderForm = (quickOrderFormData: any[] | null) => {
  if (!quickOrderFormData || !Array.isArray(quickOrderFormData) || quickOrderFormData.length === 0) {
    return [];
  }

  return quickOrderFormData.map((item) => ({
    name: item.name || "",
    type: item.type || "QUICK_ORDER_FORM",
    // Search
    searchProduct: item.searchProduct || "Search product",
    noResultsTitle: item.noResultsTitle || "No results title",
    noResultsSubtitle: item.noResultsSubtitle || "No results match your search criteria",

    // Filter Collection
    allSpecificProduct: item.allSpecificProduct || "Specific product",
    allCollections: item.allCollections || "All Products",
    searchCollection: item.searchCollection || "Search collection",
    // selectCollection: item.selectCollection || "Select collection",

    // Product info
    image: item.image || "Image",
    productName: item.productName || "Product name",
    stock: item.stock || "Stock",
    originalPrice: item.originalPrice || "Original price",
    price: item.price || "Price",
    productSKU: item.productSKU || "Product SKU",
    quantity: item.quantity || "Quantity",
    selectVariant: item.selectVariant || "Select variant",
    variant: item.variant || "Variant",
    cartTotal: item.cartTotal || "Cart total",
    total: item.total || "Total",

    // Buttons
    addToCart: item.addToCart || "Add to cart",
    checkout: item.checkout || "Checkout",
    chooseVariant: item.chooseVariant || "Choose variant",
    confirm: item.confirm || "Confirm",
    cancel: item.cancel || "Cancel",
    removeAll: item.removeAll || "Remove all",
    previous: item.previous || "Previous",
    next: item.next || "Next",

    // Notifications
    available: item.available || "Available",
    outOfStock: item.outOfStock || "Out of stock",
    itemsSelected: item.itemsSelected || "{Count} item(s) selected",
    variantsSelected: item.variantsSelected || "{Count} variant(s) selected",
    loading: item.loading || "Loading ...",
    adding: item.adding || "Adding...",

    // Message limit
    minQuantity: item.minQuantity || "You need to buy at least {min}",
    maxQuantity: item.maxQuantity || "You can only buy up to {max}",
    minAmount: item.minAmount || "You need to spend at least {min_amount}",
    maxAmount: item.maxAmount || "You can only spend up to {max_amount}",
  }));
};

export const transformB2BTaxSettings = (
  taxSettingsData: any[] | null,
  legacyTaxExemptFormData?: any[] | null,
) => {
  if (
    !taxSettingsData ||
    !Array.isArray(taxSettingsData) ||
    taxSettingsData.length === 0
  ) {
    return [];
  }

  return taxSettingsData.map((item, index) => {
    const legacy =
      Array.isArray(legacyTaxExemptFormData) &&
      legacyTaxExemptFormData.length > index
        ? legacyTaxExemptFormData[index]
        : undefined;

    return {
      name: item.name || "Tax display",
      type: item.type || "TAX_SETTINGS",
      priceExcludeTax:
        item.priceExcludeTax || "{price} exc. {tax display type}",
      priceIncludeTax:
        item.priceIncludeTax || "{price} inc. {tax display type}",
      taxExemption:
        item.taxExemption ||
        legacy?.taxExemption ||
        "Tax Exemption",
      taxExemptionSubtitle:
        item.taxExemptionSubtitle ||
        legacy?.taxExemptionSubtitle ||
        "(VAT will be deducted at the next step)",
      taxExemptionVatPlaceholder:
        item.taxExemptionVatPlaceholder ||
        legacy?.taxExemptionVatPlaceholder ||
        "Enter VAT Number",
      taxExemptionVatPlaceholderOptional:
        item.taxExemptionVatPlaceholderOptional ||
        legacy?.taxExemptionVatPlaceholderOptional ||
        "Enter VAT Number",
      taxExemptionValidated:
        item.taxExemptionValidated ||
        legacy?.taxExemptionValidated ||
        "Your VAT Number has been validated",
      taxExemptionVatRequired:
        item.taxExemptionVatRequired ||
        legacy?.taxExemptionVatRequired ||
        "Please enter a valid tax ID number to proceed to checkout.",
    };
  });
};

// Main transform function that processes all B2B translation data
export const transformB2BTranslationData = (translationData: any) => {
  if (!translationData || typeof translationData !== 'object') {
    return {
      campaignPricing: [],
      netTerms: [],
      quickOrderForm: [],
      taxSettings: [],
    };
  }

  return {
    campaignPricing: transformB2BCampaignPricing(translationData.campaignPricing),
    netTerms: transformB2BNetTerms(translationData.netTerms),
    quickOrderForm: transformB2BQuickOrderForm(translationData.quickOrderForm),
    taxSettings: transformB2BTaxSettings(
      translationData.taxSettings,
      // Legacy compatibility: merge any existing taxExemptForm section
      translationData.taxExemptForm,
    ),
  };
};

// Helper function to extract translatable text from B2B data
export const extractTranslatableTexts = (b2bData: any): string[] => {
  const texts: string[] = [];

  // Extract from Campaign Pricing
  if (b2bData.campaignPricing && Array.isArray(b2bData.campaignPricing)) {
    b2bData.campaignPricing.forEach((item: any) => {
      if (item.discountRange) texts.push(item.discountRange);
      if (item.unitPrice) texts.push(item.unitPrice);
      if (item.discount) texts.push(item.discount);
    });
  }

  // Extract from Net Terms
  if (b2bData.netTerms && Array.isArray(b2bData.netTerms)) {
    b2bData.netTerms.forEach((item: any) => {
      const fieldsToExtract = [
        'contactInformation', 'shippingAddress', 'shippingMethod', 'subtotal',
        'discounts', 'shipping', 'calculatedAtNextStep', 'tax', 'total',
        'confirmationHeading', 'orderNumberLabel', 'confirmationMessage',
        'payLater', 'continue', 'back', 'confirm'
      ];

      fieldsToExtract.forEach(field => {
        if (item[field]) texts.push(item[field]);
      });
    });
  }

  // Extract from Quick Order Form
  if (b2bData.quickOrderForm && Array.isArray(b2bData.quickOrderForm)) {
    b2bData.quickOrderForm.forEach((item: any) => {
      const fieldsToExtract = [
        // Search
        'searchProduct', 'noResultsTitle', 'noResultsSubtitle',
        // Filter Collection
        'allSpecificProduct', 'allCollections', 'searchCollection', 'selectCollection',
        // Product info
        'image', 'productName', 'stock', 'originalPrice', 'price', 'productSKU', 'quantity', 'selectVariant', 'variant', 'cartTotal', 'total',
        // Buttons
        'addToCart', 'checkout', 'chooseVariant', 'confirm', 'cancel', 'removeAll', 'previous', 'next',
        // Notifications
        'available', 'outOfStock', 'itemsSelected', 'variantsSelected', 'loading', 'adding',
        // Message limit
        'minQuantity', 'maxQuantity', 'minAmount', 'maxAmount',
      ];

      fieldsToExtract.forEach(field => {
        if (item[field]) texts.push(item[field]);
      });
    });
  }

  // Extract from Tax Settings
  if (b2bData.taxSettings && Array.isArray(b2bData.taxSettings)) {
    b2bData.taxSettings.forEach((item: any) => {
      if (item.priceExcludeTax) texts.push(item.priceExcludeTax);
      if (item.priceIncludeTax) texts.push(item.priceIncludeTax);
      if (item.taxExemption) texts.push(item.taxExemption);
      if (item.taxExemptionSubtitle) texts.push(item.taxExemptionSubtitle);
      if (item.taxExemptionVatPlaceholder)
        texts.push(item.taxExemptionVatPlaceholder);
      if (item.taxExemptionVatPlaceholderOptional)
        texts.push(item.taxExemptionVatPlaceholderOptional);
      if (item.taxExemptionValidated) texts.push(item.taxExemptionValidated);
      if (item.taxExemptionVatRequired)
        texts.push(item.taxExemptionVatRequired);
    });
  }

  return texts.filter(text => text && text.trim().length > 0);
};

// Helper function to merge translated texts back into B2B data structure
export const mergeTranslatedTexts = (originalData: any, translatedTexts: string[], targetLanguage: string): any => {
  const result = JSON.parse(JSON.stringify(originalData)); // Deep clone
  let textIndex = 0;

  // Merge Campaign Pricing translations
  if (result.campaignPricing && Array.isArray(result.campaignPricing)) {
    result.campaignPricing.forEach((item: any) => {
      if (item.discountRange && textIndex < translatedTexts.length) {
        item.discountRange = translatedTexts[textIndex++];
      }
      if (item.unitPrice && textIndex < translatedTexts.length) {
        item.unitPrice = translatedTexts[textIndex++];
      }
      if (item.discount && textIndex < translatedTexts.length) {
        item.discount = translatedTexts[textIndex++];
      }
    });
  }

  // Merge Net Terms translations
  if (result.netTerms && Array.isArray(result.netTerms)) {
    result.netTerms.forEach((item: any) => {
      const fieldsToMerge = [
        'contactInformation', 'shippingAddress', 'shippingMethod', 'subtotal',
        'discounts', 'shipping', 'calculatedAtNextStep', 'tax', 'total',
        'confirmationHeading', 'orderNumberLabel', 'confirmationMessage',
        'payLater', 'continue', 'back', 'confirm'
      ];

      fieldsToMerge.forEach(field => {
        if (item[field] && textIndex < translatedTexts.length) {
          item[field] = translatedTexts[textIndex++];
        }
      });
    });
  }

  // Merge Quick Order Form translations
  if (result.quickOrderForm && Array.isArray(result.quickOrderForm)) {
    result.quickOrderForm.forEach((item: any) => {
      const fieldsToMerge = [
        // Search
        'searchProduct', 'noResultsTitle', 'noResultsSubtitle',
        // Filter Collection
        'allSpecificProduct', 'allCollections', 'searchCollection', 'selectCollection',
        // Product info
        'image', 'productName', 'stock', 'originalPrice', 'price', 'productSKU', 'quantity', 'selectVariant', 'variant', 'cartTotal', 'total',
        // Buttons
        'addToCart', 'checkout', 'chooseVariant', 'confirm', 'cancel', 'removeAll', 'previous', 'next',
        // Notifications
        'available', 'outOfStock', 'itemsSelected', 'variantsSelected', 'loading', 'adding',
        // Message limit
        'minQuantity', 'maxQuantity', 'minAmount', 'maxAmount',
      ];

      fieldsToMerge.forEach(field => {
        if (item[field] && textIndex < translatedTexts.length) {
          item[field] = translatedTexts[textIndex++];
        }
      });
    });
  }

  // Merge Tax Settings translations
  if (result.taxSettings && Array.isArray(result.taxSettings)) {
    result.taxSettings.forEach((item: any) => {
      const fieldsToMerge = [
        "priceExcludeTax",
        "priceIncludeTax",
        "taxExemption",
        "taxExemptionSubtitle",
        "taxExemptionVatPlaceholder",
        "taxExemptionVatPlaceholderOptional",
        "taxExemptionValidated",
        "taxExemptionVatRequired",
      ];

      fieldsToMerge.forEach((field) => {
        if (item[field] && textIndex < translatedTexts.length) {
          item[field] = translatedTexts[textIndex++];
        }
      });
    });
  }

  return result;
};

// Helper function to validate B2B translation data structure
export const validateB2BTranslationStructure = (data: any): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (!data || typeof data !== 'object') {
    errors.push('Data must be an object');
    return { valid: false, errors };
  }

  // Validate campaignPricing
  if (data.campaignPricing && !Array.isArray(data.campaignPricing)) {
    errors.push('campaignPricing must be an array');
  }

  // Validate netTerms
  if (data.netTerms && !Array.isArray(data.netTerms)) {
    errors.push('netTerms must be an array');
  }

  // Validate quickOrderForm
  if (data.quickOrderForm && !Array.isArray(data.quickOrderForm)) {
    errors.push('quickOrderForm must be an array');
  }

  // Validate taxSettings
  if (data.taxSettings && !Array.isArray(data.taxSettings)) {
    errors.push('taxSettings must be an array');
  }

  return { valid: errors.length === 0, errors };
};

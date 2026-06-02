import { transformB2BTranslationData } from "./transformB2BTranslation";

export function transformB2BData(b2bTranslationData: any) {
  if (
    !b2bTranslationData ||
    !Array.isArray(b2bTranslationData) ||
    b2bTranslationData.length === 0
  ) {
    return {
      campaignPricing: [],
      netTerms: [],
      quickOrderForm: [],
      taxSettings: [],
    };
  }

  const data = b2bTranslationData[0];

  // Use the comprehensive transformation function
  return transformB2BTranslationData(data.translations?.Default || data);
}

// Helper function to transform campaign pricing settings
export const transformCampaignPricing = (
  campaignPricingSettings: any[] | null,
) => {
  if (!campaignPricingSettings || campaignPricingSettings.length === 0) {
    return [];
  }

  return campaignPricingSettings.map((setting) => ({
    name: setting.name || "Quantity break",
    type: setting.type || "QUANTITY_BREAK",
    discountRange: setting.discountRange || "Discount range",
    unitPrice: setting.unitPrice || "Unit price",
    discount: setting.discount || "Discount",
  }));
};

// Helper function to transform net terms settings
export const transformNetTerms = (netTermsSettings: any[] | null) => {
  if (!netTermsSettings || netTermsSettings.length === 0) {
    return [];
  }

  return netTermsSettings.map((setting) => ({
    name: setting.name || "Net terms checkout",
    type: setting.type || "NET_TERMS",
    contactInformation: setting.contactInformation || "Contact information",
    shippingAddress: setting.shippingAddress || "Shipping address",
    shippingMethod: setting.shippingMethod || "Shipping method",
    subtotal: setting.subtotal || "Subtotal",
    discounts: setting.discounts || "Discounts",
    shipping: setting.shipping || "Shipping",
    calculatedAtNextStep:
      setting.calculatedAtNextStep || "Calculated at next step",
    tax: setting.tax || "Tax",
    total: setting.total || "Total",
    confirmationHeading:
      setting.confirmationHeading || "Thank you for your order!",
    orderNumberLabel: setting.orderNumberLabel || "Order {number}",
    confirmationMessage:
      setting.confirmationMessage ||
      "We have received your order and will begin preparing it for shipment. Payment for your order is due on {date}",
    payLater: setting.payLater || "Pay Later",
    continue: setting.continue || "Continue",
    back: setting.back || "Back",
    confirm: setting.confirm || "Confirm",
  }));
};

// Helper function to transform quick order form settings
export const transformQuickOrderForm = (
  quickOrderFormSettings: any[] | null,
) => {
  if (!quickOrderFormSettings || quickOrderFormSettings.length === 0) {
    return [];
  }

  return quickOrderFormSettings.map((setting) => ({
    name: setting.name || "",
    type: setting.type || "QUICK_ORDER_FORM",
    // Search
    searchProduct: setting.searchProduct || "Search product",
    noResultsTitle: setting.noResultsTitle || "No results title",
    noResultsSubtitle:
      setting.noResultsSubtitle || "No results match your search criteria",

    // Product info
    image: setting.image || "Image",
    productName: setting.productName || "Product name",
    stock: setting.stock || "Stock",
    originalPrice: setting.originalPrice || "Original price",
    price: setting.price || "Price",
    productSKU: setting.productSKU || "Product SKU",
    quantity: setting.quantity || "Quantity",
    selectVariant: setting.selectVariant || "Select variant",
    variant: setting.variant || "Variant",
    cartTotal: setting.cartTotal || "Cart total",
    total: setting.total || "Total",

    // Buttons
    addToCart: setting.addToCart || "Add to cart",
    checkout: setting.checkout || "Checkout",
    chooseVariant: setting.chooseVariant || "Choose variant",
    confirm: setting.confirm || "Confirm",
    cancel: setting.cancel || "Cancel",
    removeAll: setting.removeAll || "Remove all",
    previous: setting.previous || "Previous",
    next: setting.next || "Next",

    // Notifications
    available: setting.available || "Available",
    outOfStock: setting.outOfStock || "Out of stock",
    itemsSelected: setting.itemsSelected || "{Count} item(s) selected",
    variantsSelected: setting.variantsSelected || "{Count} variant(s) selected",
    loading: setting.loading || "Loading ...",
    adding: setting.adding || "Adding...",

    // Message limit
    minQuantity: setting.minQuantity || "You need to buy at least {min}",
    maxQuantity: setting.maxQuantity || "You can only buy up to {max}",
    minAmount: setting.minAmount || "You need to spend at least {min_amount}",
    maxAmount: setting.maxAmount || "You can only spend up to {max_amount}",
  }));
};

// Helper function to transform tax settings
export const transformTaxSettings = (taxSettingsData: any[] | null) => {
  if (!taxSettingsData || taxSettingsData.length === 0) {
    return [];
  }

  return taxSettingsData.map((setting) => ({
    name: setting.name || "Tax display",
    type: setting.type || "TAX_SETTINGS",
    priceExcludeTax:
      setting.priceExcludeTax || "{price} exc. {tax display type}",
    priceIncludeTax:
      setting.priceIncludeTax || "{price} inc. {tax display type}",
  }));
};

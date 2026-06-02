export const dataDefaultB2BTranslate = {
  language: [],
  translations: {
    Default: {
      campaignPricing: [
        {
          name: "Quantity break",
          type: "QUANTITY_BREAK",
          discountRange: "Discount range",
          unitPrice: "Unit price",
          discount: "Discount",
        },
      ],
      netTerms: [
        {
          name: "Net terms checkout",
          type: "NET_TERMS",
          contactInformation: "Contact information",
          shippingAddress: "Shipping address",
          shippingMethod: "Shipping method",
          subtotal: "Subtotal",
          discounts: "Discounts",
          shipping: "Shipping",
          calculatedAtNextStep: "Calculated at next step",
          tax: "Tax",
          total: "Total",
          confirmationHeading: "Thank you for your order!",
          orderNumberLabel: "Order {number}",
          confirmationMessage:
            "We have received your order and will begin preparing it for shipment. Payment for your order is due on {date}",
          payLater: "Pay Later",
          continue: "Continue",
          back: "Back",
          confirm: "Confirm",
          paymentDueOn: "Your payment is due on {date}",
        },
      ],
      quickOrderForm: [
        {
          name: "",
          type: "QUICK_ORDER_FORM",
          // Search
          searchProduct: "Search product",
          noResultsTitle: "No results title",
          noResultsSubtitle: "No results match your search criteria",

          // Filter Collection
          allSpecificProduct: "Specific product",
          allCollections: "All Products",
          searchCollection: "Search collection",
          // selectCollection: "Select collection",

          // Product info
          image: "Image",
          productName: "Product name",
          stock: "Stock",
          originalPrice: "Original price",
          price: "Price",
          productSKU: "Product SKU",
          quantity: "Quantity",
          selectVariant: "Select variant",
          variant: "Variant",
          cartTotal: "Cart total",
          total: "Total",

          addToCart: "Add to cart",
          checkout: "Checkout",
          chooseVariant: "Choose variant",
          confirm: "Confirm",
          cancel: "Cancel",
          removeAll: "Remove all",
          previous: "Previous",
          next: "Next",

          // Notification
          available: "Available",
          outOfStock: "Out of stock",
          itemsSelected: "{Count} item(s) selected",
          variantsSelected: "{Count} variant(s) selected",
          loading: "Loading ...",
          adding: "Adding...",

          // Message limit
          minQuantity: "You need to buy at least {min}",
          maxQuantity: "You can only buy up to {max}",
          minAmount: "You need to spend at least {min_amount}",
          maxAmount: "You can only spend up to {max_amount}",
        },
      ],
      taxSettings: [
        {
          name: "Tax display",
          type: "TAX_SETTINGS",
          priceExcludeTax: "{price} exc. {tax display type}",
          priceIncludeTax: "{price} inc. {tax display type}",

          // Tax Exemption
          taxExemption: "Tax Exemption",
          taxExemptionSubtitle: "(VAT will be deducted at the next step)",
          taxExemptionVatPlaceholder: "Enter VAT Number",
          taxExemptionVatPlaceholderOptional: "Enter VAT Number",
          taxExemptionValidated: "Your VAT Number has been validated",
          taxExemptionVatRequired:
            "Please enter a valid tax ID number to proceed to checkout.",
        },
      ],
    },
  },
};

export const placeholderB2BTranslate = {
  campaignPricing: {
    discountRange: "Discount range",
    unitPrice: "Unit price",
    discount: "Discount",
  },
  netTerms: {
    contactInformation: "Contact information",
    shippingAddress: "Shipping address",
    shippingMethod: "Shipping method",
    subtotal: "Subtotal",
    discounts: "Discounts",
    shipping: "Shipping",
    calculatedAtNextStep: "Calculated at next step",
    tax: "Tax",
    total: "Total",
    confirmationHeading: "Thank you for your order!",
    orderNumberLabel: "Order {number}",
    confirmationMessage:
      "We have received your order and will begin preparing it for shipment. Payment for your order is due on {date}",
    payLater: "Pay Later",
    continue: "Continue",
    back: "Back",
    confirm: "Confirm",
    paymentDueOn: "Your payment is due on {date}",
  },
  quickOrderForm: {
    // Search
    searchProduct: "Search product",
    noResultsTitle: "No results title",
    noResultsSubtitle: "No results match your search criteria",

    // Filter Collection
    allSpecificProduct: "Specific product",
    allCollections: "All Products",
    searchCollection: "Search collection",
    selectCollection: "Select collection",

    // Product info
    image: "Image",
    productName: "Product name",
    stock: "Stock",
    originalPrice: "Original price",
    price: "Price",
    productSKU: "Product SKU",
    quantity: "Quantity",
    selectVariant: "Select variant",
    variant: "Variant",
    cartTotal: "Cart total",
    total: "Total",

    // Button text
    addToCart: "Add to cart",
    checkout: "Checkout",
    chooseVariant: "Choose variant",
    confirm: "Confirm",
    cancel: "Cancel",
    removeAll: "Remove all",
    previous: "Previous",
    next: "Next",

    // Notification
    available: "Available",
    outOfStock: "Out of stock",
    itemsSelected: "{Count} item(s) selected",
    variantsSelected: "{Count} variant(s) selected",
    loading: "Loading ...",
    adding: "Adding...",

    // Message limit
    minQuantity: "You need to buy at least {min}",
    maxQuantity: "You can only buy up to {max}",
    minAmount: "You need to spend at least {min_amount}",
    maxAmount: "You can only spend up to {max_amount}",
  },
  taxSettings: {
    priceExcludeTax: "{price} exc. {tax display type}",
    priceIncludeTax: "{price} inc. {tax display type}",

    // Tax Exemption
    taxExemption: "Tax Exemption",
    taxExemptionSubtitle: "(VAT will be deducted at the next step)",
    taxExemptionVatPlaceholder: "Enter VAT Number",
    taxExemptionVatPlaceholderOptional: "Enter VAT Number",
    taxExemptionValidated: "Your VAT Number has been validated",
    taxExemptionVatRequired:
      "Please enter a valid tax ID number to proceed to checkout.",
  },
};

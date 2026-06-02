const CART_TABLE_STYLE_TO_BASE: Record<string, string> = {
  "full-range-discounts-cart": "full-range-discounts",
  "full-range-discount-prices-cart": "full-range-discount-prices",
  "full-range-discounts-discount-prices-cart":
    "full-range-discounts-discount-prices",
  "from-discounts-cart": "from-discounts",
  "from-discount-prices-cart": "from-discount-prices",
  "from-discounts-discounted-prices-cart": "from-discounts-discounted-prices",
};

function getTableStyleAndShowAddToCart(
  tableStyle: string | undefined,
  showAddToCart: boolean | undefined,
): { tableStyle: string; showAddToCart: boolean } {
  const raw = tableStyle ?? "full-range-discounts";
  const base = CART_TABLE_STYLE_TO_BASE[raw];
  if (base) {
    return { tableStyle: base, showAddToCart: true };
  }
  return {
    tableStyle: raw,
    showAddToCart: showAddToCart ?? false,
  };
}

export function getQuantityBreakFormValue(
  quantityBreakSetting: any,
  isDuplicate = false,
) {
  if (quantityBreakSetting) {
    return {
      discountName: isDuplicate
        ? quantityBreakSetting.name + " (Copy)"
        : quantityBreakSetting.name,
      message: quantityBreakSetting.message,
      description: quantityBreakSetting.description,
      priority: quantityBreakSetting.priority,
      startDateTime: quantityBreakSetting.startDate,
      endDateTime: quantityBreakSetting.endDate,
      setEndDate: false,
      appliesTo: getApplyCustomerType(quantityBreakSetting.applyCustomerType),
      isExcludeCustomers: quantityBreakSetting.isExcludeCustomer,
      excludeCustomerOption: getExcludeCustomerOption(
        quantityBreakSetting.excludeCustomerOption,
      ),
      excludeCustomersValue: quantityBreakSetting.excludeCustomerValue ?? [],
      excludeCustomerTagsValue: quantityBreakSetting.excludeCustomerValue ?? [],
      specificCustomers: quantityBreakSetting.applyCustomerValueJson ?? [],
      customerSegments: quantityBreakSetting.applyCustomerValueJson ?? [],
      customerTags: quantityBreakSetting.applyCustomerValueJson,
      productTarget: getProductTargetOption(
        quantityBreakSetting.applyProductType,
      ),
      specificProducts: quantityBreakSetting.applyProductValue ?? [],
      specificCollections: quantityBreakSetting.applyProductValue ?? [],
      discountRanges: quantityBreakSetting.discountRanges ?? [],
      isSetQuantityTo: quantityBreakSetting.isSetQuantityTo ?? false,
      combinations: quantityBreakSetting.combinations ?? {},
      // Table settings (migrate legacy -cart tableStyle to base style + showAddToCart)
      ...getTableStyleAndShowAddToCart(
        quantityBreakSetting.tableSetting?.tableStyle,
        quantityBreakSetting.tableSetting?.showAddToCart,
      ),
      headerBackgroundColor:
        quantityBreakSetting.tableSetting?.headerBackgroundColor ?? "#303030",
      headerTextColor:
        quantityBreakSetting.tableSetting?.headerTextColor ?? "#ffffff",
      headerTextAlign:
        quantityBreakSetting.tableSetting?.headerTextAlign ?? "center",
      headerTextSize: quantityBreakSetting.tableSetting?.headerTextSize ?? 16,
      tableBackgroundColor:
        quantityBreakSetting.tableSetting?.tableBackgroundColor ?? "#ffffff",
      tableTextColor:
        quantityBreakSetting.tableSetting?.tableTextColor ?? "#303030",
      tableHoverBackgroundColor:
        quantityBreakSetting.tableSetting?.tableHoverBackgroundColor ??
        "#f5f5f5",
      tableHoverTextColor:
        quantityBreakSetting.tableSetting?.tableHoverTextColor ?? "#303030",
      borderRadius: quantityBreakSetting.tableSetting?.borderRadius ?? 0,
      borderWidth: quantityBreakSetting.tableSetting?.borderWidth ?? 1,
      borderColor: quantityBreakSetting.tableSetting?.borderColor ?? "#e1e1e1",
      borderStyle: quantityBreakSetting.tableSetting?.borderStyle ?? "solid",
      isExcludeProducts: quantityBreakSetting.isExcludeProducts ?? false,
      excludeProductOption: getProductTargetOption(
        quantityBreakSetting.excludeProductOption,
      ),
      excludeProductsValue: quantityBreakSetting.excludeProductsValue ?? [],
    };
  }
  return {
    discountName: "",
    message: "",
    description: "",
    priority: undefined,
    startDateTime: new Date().toISOString(),
    endDateTime: "",
    setEndDate: false,
    appliesTo: "all-customers",
    isExcludeCustomers: false,
    excludeCustomerOption: "specific-customers",
    excludeCustomersValue: [],
    excludeCustomerTagsValue: [],
    specificCustomers: [],
    customerSegments: [],
    customerTags: [],
    productTarget: "all-products",
    specificProducts: [],
    specificCollections: [],
    discountRanges: [
      {
        quantityFrom: "1",
        quantityTo: "30",
        discountType: "percentage",
        value: "5",
      },
      {
        quantityFrom: "31",
        quantityTo: "60",
        discountType: "percentage",
        value: "10",
      },
    ],
    isSetQuantityTo: true,
    combinations: {
      productDiscounts: true,
      orderDiscounts: false,
      shippingDiscounts: false,
    },
    // Table settings
    tableStyle: "full-range-discounts-discount-prices",
    showAddToCart: false,
    headerBackgroundColor: "#E1E1E1",
    headerTextColor: "#303030",
    headerTextAlign: "center" as const,
    headerTextSize: 14,
    tableBackgroundColor: "#ffffff",
    tableTextColor: "#303030",
    tableHoverBackgroundColor: "#f5f5f5",
    tableHoverTextColor: "#303030",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e1e1e1",
    borderStyle: "solid" as const,
    isExcludeProducts: false,
    excludeProductOption: "specific-products",
    excludeProductsValue: [],
  };
}

function getProductTargetOption(productTarget: string) {
  switch (productTarget) {
    case "ALL_PRODUCTS":
      return "all-products";
    case "SPECIFIC_PRODUCTS":
      return "specific-products";
    case "SPECIFIC_COLLECTIONS":
      return "specific-collections";
    default:
      return null;
  }
}

function getExcludeCustomerOption(excludeCustomerOption: string) {
  switch (excludeCustomerOption) {
    case "SPECIFIC_CUSTOMERS":
      return "specific-customers";
    case "CUSTOMER_TAGS":
      return "customer-tags";
    default:
      return null;
  }
}

function getApplyCustomerType(applyCustomerType: string) {
  switch (applyCustomerType) {
    case "ALL_CUSTOMERS":
      return "all-customers";
    case "LOGGED_IN_CUSTOMERS":
      return "logged-in-customers";
    case "SPECIFIC_CUSTOMERS":
      return "specific-customers";
    case "CUSTOMER_SEGMENTS":
      return "customer-segments";
    case "CUSTOMER_TAGS":
      return "customer-tags";
    default:
      return "logged-in-customers";
  }
}

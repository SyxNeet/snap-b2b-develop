export interface HidePriceSetting {
  logic: "do_not_hide_price" | "hide_price_only" | "hide_price_and_show_text";
  replacePriceWith?: string;
  hidePriceOnProduct: {
    type: "all_products" | "specific_products" | "specific_collections";
    value: {
      id: string;
      title: string;
      handle: string;
    }[];
  };
  hidePriceOnCustomer: {
    type:
      | "all_customers"
      | "non_logged_in_customers"
      | "customer_tags"
      | "specific_markets";
    value: string[];
    isExcludeCustomer: boolean;
    excludeCustomerOption: "customer-tags";
    excludeCustomersValue: any[];
  };
  isShowRegistrationFormButton: {
    value: "yes" | "no";
    registrationForm: {
      handle: string;
    };
  };
}

export function getDefaultHidePriceSetting(setting: any) {
  return {
    ...setting,
    hidePriceOnCustomer: {
      isExcludeCustomer: false,
      excludeCustomerOption: "customer-tags",
      excludeCustomersValue: [],
      ...setting.hidePriceOnCustomer,
    },
  };
}

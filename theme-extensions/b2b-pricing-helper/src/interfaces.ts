export interface B2BPricingSetting {
  id: number;
  name: string;
  priority: number;
  applyCustomerType:
    | "ALL_CUSTOMERS"
    | "LOGGED_IN_CUSTOMERS"
    | "NON_LOGGED_IN_CUSTOMERS"
    | "CUSTOMER_TAGS";
  applyCustomerValue: string[];
  applyMarketsType: "ALL_MARKETS" | "SPECIFIC_MARKETS";
  applyMarketsValue: string[];
  b2bPricingType: "PRICE_RULE" | "PRICE_LIST";
  b2bPricingSetting:
    | {
        first: "INCREASE" | "DECREASE";
        second: "PERCENTAGE" | "AMOUNT";
        third: string;
      }
    | {
        id: string;
        variants: {
          id: string;
          newPrice: string;
        };
      }[];
  applyProductType:
    | "ALL_PRODUCTS"
    | "SPECIFIC_PRODUCTS"
    | "SPECIFIC_COLLECTIONS";
  applyProductValue:
    | {
        id: string;
        variants: {
          id: string;
        };
      }[]
    | { id: string }[];
  priceDisplayType:
    | "SHOW_NEW_PRICE"
    | "SHOW_NEW_PRICE_AND_COMPARE_AT_PRICE"
    | "SHOW_NEW_PRICE_AND_ORIGINAL_PRICE";
  status: boolean;
  [key: string]: any; // Index signature to satisfy FieldBag constraint,
  startDate?: string;
  endDate?: string;
}

export interface Product {
  id: string;
  variants: Variant[];
  collections: string[];
  [key: string]: any;
}

export interface Variant {
  id: string;
  price: number;
  [key: string]: any;
}
export type B2bVariant = Variant &
  (
    | {
        isB2bVariant: false;
        isQuantityBreakVariant?: boolean;
        quantityBreakSetting?: QuantityBreakSetting;
      }
    | {
        isB2bVariant: true;
        pricingSetting: {
          id: B2BPricingSetting["id"];
          priceDisplayType: B2BPricingSetting["priceDisplayType"];
          discountPercentage?: number;
        };
        originalPrice: number;
      }
  );

interface QuantityBreakSetting {
  id: number;
  name: string;
  message: string;
  discountRanges: DiscountRange[];
}

export interface B2BProduct extends Omit<Product, "variants"> {
  variants: B2bVariant[];
  maxPrice: number;
  price: number;
  isHidden: boolean;
  // has at least one variant with b2b pricing
  isB2bProduct: boolean;
  minPriceVariantId: string;
}

// export type B2bVariant = Variant &
// 	(
// 		| {isCustom: false}
// 		| {
// 				isCustom: true;
// 				customPrice: number;
// 				pricingSetting: {
// 					id: B2BPricingSetting['id'];
// 					priceDisplayType: B2BPricingSetting['priceDisplayType'];
// 				};
// 		  }
// 	);

// export interface B2BProduct {
// 	id: string;
// 	collections: string[];
// 	variants: B2bVariant[];
// }

// /**
//  * Represents a variant with pricing information.
//  */
// export interface CVariant {
// 	/**
// 	 * The unique identifier for the variant.
// 	 * @remarks This is a string representation of an integer ID.
// 	 */
// 	id: string;

// 	/**
// 	 * The identifier for the pricing setting associated with this variant.
// 	 */
// 	pricingSettingId: number;

// 	/**
// 	 * The b2b price of the variant.
// 	 */
// 	price: number;
// }

// export interface LqProduct {
// 	id: number;
// 	collections: {id: number}[];
// 	variants: {
// 		id: number;
// 		price: number;
// 		compare_at_price?: number;
// 	}[];
// }

// export interface LqCart {
// 	attributes: {
// 		[key: string]: any;
// 	};
// 	items: {
// 		id: number;
// 		variant_id: number;
// 		product_id: number;
// 		product: LqProduct;
// 	}[];
// }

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

//Quantity Break Settings

export interface QuantityBreakDiscount {
  // General settings
  discountName: string;
  message: string;
  description: string;
  priority: number;
  shop: string;
  id: number;
  type: "quantity_break";

  // Active dates
  startDateTime: string;
  endDateTime: string;

  // Discount settings - Customer targeting
  appliesToCustomers: {
    type: "all" | "logged-in";
  };

  isExcludeCustomers: boolean;
  excludeCustomers: {
    type: "specific" | "segments" | "tags";
    specificCustomers?: { id: string }[];
    customerSegments?: { id: string }[];
    customerTags?: string[];
  };

  // Product targeting
  appliesToProducts: {
    type: "all" | "specific" | "collections";
    specificProducts?: { id: string }[];
    specificCollections?: { id: string }[];
  };

  // Discount ranges
  discountRanges: DiscountRange[];

  // Combination settings
  combination: {
    productDiscounts: boolean;
    orderDiscounts: boolean;
    shippingDiscounts: boolean;
  };
}

export interface DiscountRange {
  quantityFrom: number;
  quantityTo: number;
  discountType: "percentage" | "fixed_amount";
  value: number;
}

export interface CustomerData {
  id?: number;
  tags?: string[];
  segments?: string[];
}

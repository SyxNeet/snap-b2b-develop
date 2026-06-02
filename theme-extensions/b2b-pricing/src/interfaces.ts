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
  [key: string]: any; // Index signature to satisfy FieldBag constraint
}

export interface Product {
  id: string;
  variants: UnitPriceVariant[];
  collections: string[];
}

export interface UnitPriceVariant {
  id: string;
  price: number;
  compareAtPrice?: number;
  productId: string;
}

export type B2bVariant = UnitPriceVariant &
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
  discountRanges: any[];
}

export interface B2BProduct {
  id: string;
  collections: string[];
  variants: B2bVariant[];
  isHidden: boolean;
  // has at least one variant with b2b pricing
  isB2bProduct: boolean;
  minPriceVariantId: string;
  price: number;
}

/**
 * Represents a variant with pricing information.
 */
export interface CVariant {
  /**
   * The unique identifier for the variant.
   * @remarks This is a string representation of an integer ID.
   */
  id: string;

  /**
   * The identifier for the pricing setting associated with this variant.
   */
  pricingSettingId: number;

  /**
   * The b2b price of the variant.
   */
  price?: number;
  discountPercentage: number;
}

export interface LqProduct {
  id: number;
  collections: { id: number }[];
  variants: {
    id: number;
    price: number;
    compare_at_price?: number;
  }[];
}

export interface LqCart {
  attributes: {
    [key: string]: any;
  };
  items: {
    id: number;
    variant_id: number;
    product_id: number;
    product: LqProduct;
  }[];
}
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

export interface UnitPriceSetting {
  id: string;
  title: string;
  imageUrl: string;
  numberOfUnits: number;
  unitOfMeasurement: string;
  isExpanded: boolean;
  variants: UnitPriceVariant[];
}

export interface UnitPriceVariant {
  id: string;
  title: string;
  numberOfUnits: number;
  unitOfMeasurement: string;
  priceFormat: string;
}

export interface TaxDisplaySetting {
  displayTax: boolean;
  taxDisplay: TaxSetting;
  taxRate: TaxCountry;
}
export interface Customer {
  tags: string[];
  id: number;
}

type ShopUrl = string;

export interface TaxSetting {
  id: number;
  shop: string;
  status: boolean;
  name: string;
  priority: number;
  applyCustomers: ApplyCustomers;
  applyProducts: ApplyProducts;
  taxDisplay: TaxDisplay;
  applyFor: ApplyForPage[];
  createdAt: string;
  updatedAt: string;
  includeTaxInPrice?: boolean;
}

interface ApplyCustomers {
  type: CustomerType[];
  tagValue: string[];
  customerValue: CustomerValue[];
}

type CustomerType =
  | "all_customers"
  | "logged_in_customers"
  | "Non_logged_in_customers"
  | "specific_customers"
  | "customers_with_tag";

interface CustomerValue {
  id: string;
  email: string;
  userName: string;
}

interface ApplyProducts {
  type: ProductApplyType[];
  productSpecific: any[]; // Currently empty in all examples
  collectionSpecific: Collection[];
}

type ProductApplyType =
  | "all_products"
  | "specific_products"
  | "specific_collections";

interface Collection {
  id: string;
  title: string;
}

interface TaxDisplay {
  taxType: string;
  type: "both_prices" | "only_exclude_tax" | "only_include_tax";
  incColor: string;
  exclColor: string;
  exclFontSize: number;
  incFrontSize: number;
}

type ApplyForPage = "index" | "product" | "search" | "collection";

export interface TaxRate {
  id: number;
  shop: string;
  countries: TaxCountry[];
}

export interface TaxCountry {
  id: number;
  code: string;
  name: string;
  tax_rates: number;
  collectionData?: CollectionTaxRate[]; // Optional if no override
}

export interface CollectionTaxRate {
  id: string;
  title: string;
  tax_rate: number;
}

export interface TaxConfiguration {
  taxSetting: TaxSetting[];
  taxRate: TaxRate;
  shop: ShopUrl;
  customer: Customer;
}

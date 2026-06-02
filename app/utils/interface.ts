import { type authenticate } from "~/services/shopify.server";

export interface B2BPriceRule {
  first: "INCREASE" | "DECREASE";
  second: "PERCENTAGE" | "AMOUNT";
  third: string;
}
export interface B2BPriceList {
  products: B2BPriceListProduct;
}
interface B2BPriceListProduct {
  productId: string;
  variants: B2BPriceListProductVariant[];
}
interface B2BPriceListProductVariant {
  variantId: string;
  price: string;
  b2bPrice: string;
}
interface ApplyProductValue {
  productId: string;
  variants: {
    variantId: string;
  }[];
}

export type ApplyCustomerType =
  | "ALL_CUSTOMERS"
  | "LOGGED_IN_CUSTOMERS"
  | "NON_LOGGED_IN_CUSTOMERS"
  | "CUSTOMER_TAGS";

export interface B2BPricingSetting {
  name: string;
  priority: number;
  applyCustomerType: ApplyCustomerType;
  applyCustomerValue: string[];
  applyMarketsType: "ALL_MARKETS" | "SPECIFIC_MARKETS";
  applyMarketsValue: string[];
  b2bPricingType: "PRICE_RULE" | "PRICE_LIST";
  b2bPricingSetting: B2BPriceRule | B2BPriceList;
  applyProductType:
    | "ALL_PRODUCTS"
    | "SPECIFIC_PRODUCTS"
    | "SPECIFIC_COLLECTIONS";
  applyProductValue: ApplyProductValue[] | string[];
  priceDisplayType:
    | "SHOW_NEW_PRICE"
    | "SHOW_NEW_PRICE_AND_COMPARE_AT_PRICE"
    | "SHOW_NEW_PRICE_AND_ORIGINAL_PRICE";
  startDate: string;
  endDate: string;
  [key: string]: any; // Index signature to satisfy FieldBag constraint
}

export interface APIResponse<T> {
  data: T;
  error: string | null;
  success: boolean;
  message: string;
}

type a = Awaited<ReturnType<typeof authenticate.admin>>;

export type admin = a["admin"];

export type Admin = a["admin"];
export type Graphql = a["admin"]["graphql"];
export type Rest = a["admin"]["rest"];

// Global data interface for Shopify B2B
export interface Sb2bGlobalData {
  customer?: {
    tags: string[];
    id: number;
  };
  localization: {
    market: {
      id: number;
      handle: string;
    };
    country: {
      iso_code: string;
    };
  };
  shop: {
    money_format: string;
    money_with_currency_format: string;
    permanent_domain: string;
  };
  request: {
    design_mode: boolean;
    page_type: string;
  };
  settings: any;
  storefront_access_token: string;
  pricing_settings: any[];
  hide_price_setting: any;
  enableCopyright: boolean;
  customSetting: any;
  quantity_breaks_settings?: QuantityBreakDiscount[];
}

// Interface for table styling settings
export interface TableSettings {
  tableStyle: string;
  showAddToCart?: boolean;
  headerBackgroundColor: string;
  headerTextColor: string;
  headerTextAlign: "left" | "center" | "right";
  headerTextSize: number;
  tableBackgroundColor: string;
  tableTextColor: string;
  tableHoverBackgroundColor: string;
  tableHoverTextColor: string;
  borderRadius: number;
  borderWidth: number;
  borderColor: string;
  borderStyle: "none" | "solid" | "dotted" | "dashed" | "double";
}

// Interface for Quantity Break Discount Setup
export interface QuantityBreakDiscount {
  id: number;
  shop: string;
  name: string;
  priority: number;
  applyCustomerType:
    | "ALL_CUSTOMERS"
    | "LOGGED_IN_CUSTOMERS"
    | "SPECIFIC_CUSTOMERS"
    | "CUSTOMER_SEGMENTS"
    | "CUSTOMER_TAGS";
  applyProductType:
    | "ALL_PRODUCTS"
    | "SPECIFIC_PRODUCTS"
    | "SPECIFIC_COLLECTIONS";
  applyProductValue: (ApplyProductValue | ApplyCollectionValue)[];
  startDate: string;
  endDate: string;
  settingB2BPricingType: "QUANTITY_BREAK";
  message: string;
  description: string;
  applyCustomerValueJson: (
    | ApplyCustomerValue
    | ApplyCustomerSegmentValue
    | string
  )[];
  isExcludeCustomer: boolean;
  excludeCustomerOption?: "SPECIFIC_CUSTOMERS" | "CUSTOMER_TAGS";
  excludeCustomerValue?: (ApplyCustomerValue | string)[];
  discountRanges: DiscountRange[];
  combinations: Combinations;
  tableSetting?: TableSettings; // Add table settings to the discount interface

  isSetQuantityTo: boolean;
  isExcludeProducts?: boolean;
  excludeProductOption?: "SPECIFIC_PRODUCTS" | "SPECIFIC_COLLECTIONS";
  excludeProductsValue?: (ApplyProductValue | ApplyCollectionValue)[];
}
interface ApplyCollectionValue {
  id: string;
}
interface ApplyProductValue {
  id: string;
  variants: { id: string }[];
}
interface ApplyCustomerSegmentValue {
  id: string;
  name: string;
  query: string;
  __typename: string;
  creationDate: string;
  lastEditDate: string;
}
export interface ApplyCustomerValue {
  id: string;
  displayName: string;
  defaultEmailAddress?: DefaultEmailAddress;
}

interface DefaultEmailAddress {
  emailAddress: string;
}
interface Combinations {
  orderDiscounts: boolean;
  productDiscounts: boolean;
  shippingDiscounts: boolean;
}
export interface DiscountRange {
  value: string;
  quantityTo: string;
  discountType: "percentage" | "fixed";
  quantityFrom: string;
}

// Component props
export interface QuantityBreaksTableProps {
  moneyFormat: string;
  className?: string;
  tableSettings?: TableSettings;
}

// Table column configuration
export interface TableColumnConfig {
  showQuantityRange: boolean;
  showUnitPrice: boolean;
  showDiscount: boolean;
  showDiscountedPrice: boolean;
  quantityFormat: "full" | "from";
  showAddToCart?: boolean;
}

// Table row props
export interface TableRowProps {
  break: DiscountRange & { unitPrice: string; value: string };
  isHeader?: boolean;
  tableSettings?: TableSettings;
  columnConfig?: TableColumnConfig;
  setting?: QuantityBreakDiscount;
  /** Variant ID (e.g. GID) for Add to Cart when showAddToCart is true */
  variantId?: string;
  isTableLoading?: boolean;
  setTableLoading?: (loading: boolean) => void;
  maxQuantityLimit?: number;
}

// Global window interface extensions
declare global {
  interface Window {
    QuantityBreaksReact: {
      initializeQuantityBreaks: () => void;
    };
  }
}

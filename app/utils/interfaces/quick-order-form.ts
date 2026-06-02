import { type Segment } from "~/components/QuickOrderForm/hooks/customer-segment/use-customer-segment-modal";

export interface ResolvedB2bCatalog {
  hasAllProducts: boolean;
  productIds: string[];
  qofCatalogUpdatedAt: string;
}

export interface QuickOrderForm {
  id: number;
  shop: string;
  status: boolean;
  title: string;
  applyProductType:
    | "ALL_PRODUCTS"
    | "SPECIFIC_PRODUCTS"
    | "SPECIFIC_COLLECTIONS"
    | "ONLY_B2B_PRICING";
  applyProductValue: { id: string; title: string; image: string }[];
  selectedProductCustom: {
    id: string;
    title: string;
    image: string;
    increment: number;
    minQuantity?: number;
    maxQuantity?: number;
  }[];
  selectPricingRule: {
    id: number;
    name: string;
    settingB2BPricingType: string;
    priority: number;
    startDate: string;
    endDate: string;
    applyProductValue: { id: string; title: string; images: string }[];
  }[];
  applyToSegmentList: Segment[];
  blockingTemplate: BlockingTemplate;
  productsPerPage: number;
  displayedElements: (
    | "productImage"
    | "stock"
    | "price"
    | "originalPrice"
    | "sku"
    | "checkoutBtn"
  )[];
  configCheckoutBtn: QuickOrderFormBtnConfig;
  configAddToCartBtn: QuickOrderFormBtnConfig;
  configChooseVariantBtn: QuickOrderFormBtnConfig;
  translations: TextTranslation[];
  // Quantity rule
  isSetQuantityLimit: boolean;
  setQuantityLimit: "by_product" | "by_product_variants";
  minQuantity: number;
  maxQuantity: number;
  quantityIncrement: number;
  minValidationMessage: string;
  maxValidationMessage: string;
  isSetOrderValueLimit: boolean;
  minOrderValue: number;
  maxOrderValue: number;
  minOrderValueValidationMessage: string;
  maxOrderValueValidationMessage: string;
  qofCatalogUpdatedAt?: string;
}

export interface BlockingTemplate {
  titleText: string;
  titleTextColor: string;
  descriptionText: string;
  descriptionTextColor: string;
  backgroundType: "color" | "image";
  backgroundColor?: string;
  logoUrl?: string;
  backgroundImageUrl?: string;
}

export interface QuickOrderFormBtnConfig {
  buttonRadius: number;
  buttonColor: string;
  textColor: string;
}

export interface TextTranslation {
  language: string;
  addToCart: string;
  checkout: string;
  chooseVariant: string;
  confirm: string;
  outOfStock: string;
  countItemSelected: string;
}

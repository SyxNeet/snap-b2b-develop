export interface ProductResourcePicker {
  availablePublicationCount: number;
  createdAt: string;
  descriptionHtml: string;
  handle: string;
  hasOnlyDefaultVariant: boolean;
  id: string;
  images: Image[];
  options: Option[];
  productType: string;
  publishedAt: string;
  tags: string[];
  templateSuffix: null;
  title: string;
  totalInventory: number;
  totalVariants: number;
  tracksInventory: boolean;
  updatedAt: string;
  variants: Variant[];
  vendor: string;
  status?: string;
}

export interface Image {
  id: string;
  originalSrc: string;
}

export interface Option {
  id: string;
  name: string;
  position: number;
  values: string[];
}

export interface Variant {
  availableForSale: boolean;
  barcode: string;
  compareAtPrice: string;
  createdAt: string;
  displayName: string;
  fulfillmentService: FulfillmentService;
  id: string;
  inventoryItem: InventoryItem;
  inventoryManagement: string;
  inventoryPolicy: string;
  inventoryQuantity: number;
  position: number;
  price: string;
  newPrice: string;
  product: InventoryItem;
  requiresShipping: boolean;
  selectedOptions: SelectedOption[];
  sku: string;
  taxable: boolean;
  title: string;
  updatedAt: string;
  weight: number;
  weightUnit: string;
}

export interface FulfillmentService {
  id: string;
  inventoryManagement: boolean;
  productBased: boolean;
  serviceName: string;
  type: string;
}

export interface InventoryItem {
  __typename: string;
  id: string;
}

export interface SelectedOption {
  __typename: string;
  value: string;
}

export interface B2BPricing {
  id: number;
  shop: string;
  status: boolean;
  name: string;
  priority: number;
  applyCustomerType: string;
  applyCustomerValue: any[];
  applyMarketsType: string;
  applyMarketsValue: any[];
  b2bPricingType: string;
  b2bPricingSetting: any;
  applyProductType: string;
  applyProductValue: any[];
  priceDisplayType: string;
  createdAt: string;
  updatedAt: string;
}

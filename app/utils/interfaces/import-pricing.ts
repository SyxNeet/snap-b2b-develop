export interface PriceListCampaign {
  id: number;
  name: string;
  priority: number;
}

export interface ParsedRow {
  [column: string]: string | number;
}

export interface ColumnMapping {
  variantIdColumn: string | null;
  skuColumn: string | null;
  productIdColumn: string | null;
  productHandleColumn: string | null;
  priceColumn: string;
}

export interface SystemField {
  id: "variantId" | "sku" | "productId" | "productHandle" | "price";
  label: string;
  required: boolean;
  description: string;
}

export interface AutoMappingResult {
  column: string;
  confidence: number;
}

export interface AutoMappingData {
  variantId: AutoMappingResult;
  sku: AutoMappingResult;
  productId: AutoMappingResult;
  productHandle: AutoMappingResult;
  price: AutoMappingResult;
}

export interface MappedRow {
  variantIdentifier: string;
  variantIdentifierType: "id" | "sku" | "productId" | "productHandle";
  newPrice: string;
  rowIndex: number;
  skuFallback?: string;
  productIdFallback?: string;
  productHandleFallback?: string;
}

export interface ValidationResult {
  valid: boolean;
  rowIndex: number;
  productTitle?: string;
  variantTitle?: string;
  currentPrice?: string;
  newPrice?: string;
  error?: string;
  productId?: string;
  variantId?: string;
  productHandle?: string;
  variantSku?: string;
  inventoryQuantity?: number;
  totalInventory?: number;
  images?: Array<{
    id: string;
    alt?: string;
    image?: {
      url: string;
    };
  }>;
}

export interface ValidationSummary {
  total: number;
  valid: number;
  invalid: number;
  duplicates?: number;
}

// ===== Import =====
export interface ValidResult {
  productId: string;
  variantId: string;
  productTitle: string;
  variantTitle: string;
  productHandle: string;
  variantSku: string;
  currentPrice: string;
  newPrice: string;
  inventoryQuantity: number;
  totalInventory: number;
  images: Array<{
    id: string;
    alt?: string;
    image?: {
      url: string;
    };
  }>;
}

export interface ImportRequest {
  mode: "new" | "existing";
  campaignName?: string;
  priority?: number;
  campaignId?: number;
  override?: boolean;
  validResults: ValidResult[];
}

export interface ImportResult {
  success: number;
  failed: number;
  campaignId?: number;
  errors?: Array<{
    row?: number;
    productTitle?: string;
    reason: string;
  }>;
}

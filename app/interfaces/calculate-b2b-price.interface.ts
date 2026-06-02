export type RequestData = {
  marketHandle: string;
  customerTag?: string[];
  productsInCart: Array<{
    variantId: number;
    quantity: number;
  }>;
  customer: {
    tags: string[];
    id: number;
    isExcludeQuantiySegments?: boolean;
    name?: string;
    email?: string;
    quantityBreakSegmentMembership?: Record<any, any>;
  };
};

export interface ShopifyProductGraphql {
  id: string;
  variants: Variants;
  collections: {
    nodes: { id: string }[];
  };
}
interface Variants {
  nodes: VariantNode[];
}
export interface VariantNode {
  id: string;
  price: string;
  originalPrice?: string;
  discountAmount?: number;
  priceSettingId?: number;
  discountType?: string;
  discountValue?: string;
}

export type GetProductDetailsResponse = Array<{
  id: string;
  collections: {
    nodes: Array<{
      id: string;
    }>;
  };
  variants: {
    nodes: Array<{
      id: string;
      price: string;
    }>;
  };
}>;

export type CartAttributes = {
  variants: Array<{
    id: string;
    discountAmount: number;
    pricingSettingId: number;
  }>;
};

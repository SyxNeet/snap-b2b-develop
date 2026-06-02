import type {
  B2BPricingSetting,
  B2BProduct,
  HidePriceSetting,
  Product,
} from "./interfaces";

declare global {
  interface Window {
    sb2bGlData: {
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

      settings: {
        cart_type?: string;
      };

      storefront_access_token: string;

      pricing_settings: B2BPricingSetting[];
      hide_price_setting?: HidePriceSetting;
      quantity_breaks_settings?: QuantityBreakDiscount[];
    };
    Shopify: any;
    sb2bHelper: {
      convertB2bProducts(products: Product[],activeHidePriceSetting: any,activeSettings: any): Promise<B2BProduct[]>;
    };
    [key: string]: any;
  }
}

// At least one export statement
export {};

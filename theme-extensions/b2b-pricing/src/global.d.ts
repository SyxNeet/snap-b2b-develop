import type {
  B2BPricingSetting,
  LqCart,
  LqProduct,
  UnitPriceSetting,
} from "./interfaces";

declare global {
  interface Window {
    
    sb2bGlData: {
      customSetting: {
        reloadPageWhenVariantChange: boolean;
      };
      customer?: {
        tags: string[];
        id: number;
        isIncludeCustomerSegments?: boolean;
        name?: string;
        email?: string;
      };

      quantity_breaks_settings: QuantityBreakDiscount[];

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
      unitPriceSettings: UnitPriceSetting[];
      shippingRules: any[];
    };

    sb2bCpData: {
      cart: LqCart;
      product?: LqProduct & {
        selected_or_first_available_variant: { id: number };
      };
      search?: {
        products: LqProduct[];
      };
      collection?: {
        products: LqProduct[];
      };
    };
    Shopify: {
      shop: string;
      currency: {
        rate: string;
      };
    };
    [key: string]: any;
  }
}

// At least one export statement
export {};

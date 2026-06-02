import type { AssetUrls, FormSetting } from "./types";

declare global {
  interface Window {
    snapB2bRegistrationFormData?: {
      currentForm?: FormSetting;
      allFormIds?: number[];
    };
    // Broaden to avoid conflicts with other project-wide types
    sb2bGlData?: {
      translationData?: Record<string, any>;
      currentLanguage?: string;
      isPrimaryLanguage?: boolean;
      enableCopyright?: boolean;
    };
    sb2bAssetUrls?: AssetUrls;
    Shopify?: {
      locale?: string;
      shop?: string;
      [key: string]: any;
    };
  }
}

export {};



import type {
  B2BPricingSetting,
  B2BProduct,
  LqProduct,
  Product,
} from "./interfaces";
import {
  calculateVariantCustomPrice,
  convertLqProductToProduct,
  findPricingSettingByVariantId,
} from "./utils";

self.onmessage = function (e) {
  const { pricingSettings, currencyRate, products, lqProducts } = e.data as {
    products?: Product[];
    pricingSettings: B2BPricingSetting[];
    currencyRate: number;
    lqProducts?: LqProduct[];
  };
  

  let arr: Product[] = products || [];
  if (lqProducts) arr = lqProducts.map((p) => convertLqProductToProduct(p));

  const b2bProducts: B2BProduct[] = arr.map((product) => {
    const b2bVariants = product.variants.map((variant, index, arr) => {
      const pricingSetting = findPricingSettingByVariantId(
        pricingSettings,
        variant.id,
        product,
      );
      return {
        ...variant,
        ...(pricingSetting
          ? {
              isCustom: true,
              pricingSetting: {
                id: pricingSetting.id,
                priceDisplayType: pricingSetting.priceDisplayType,
              },
              customPrice: calculateVariantCustomPrice(
                variant,
                currencyRate,
                pricingSetting,
              ),
            }
          : {}),
      };
    });
    return { ...product, variants: b2bVariants as any };
  });
  self.postMessage(b2bProducts);
};

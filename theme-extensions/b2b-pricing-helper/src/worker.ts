import type {
  B2BPricingSetting,
  B2BProduct,
  B2bVariant,
  HidePriceSetting,
  Product,
} from "./interfaces";
import {
  calculateVariantCustomPrice,
  findPricingSettingByVariantId,
  isHiddenProduct,
} from "./utils";

self.onmessage = function (e) {
  const {
    pricingSettings,
    currencyRate,
    products,
    hidePriceSetting,
    customerTags,
  } = e.data as {
    products: Product[];
    pricingSettings: B2BPricingSetting[];
    currencyRate: number;
    hidePriceSetting?: HidePriceSetting;
    customerTags: any[];
  };

  const b2bProducts: B2BProduct[] = products.map((product) => {
    const isHidden = isHiddenProduct({
      hidePriceSetting,
      product,
    });

    const b2bVariants = product.variants.map((variant) => {
      const pricingSetting = findPricingSettingByVariantId(
        pricingSettings,
        variant.id,
        product,
      );


      if (
        pricingSetting &&
        pricingSetting?.settingB2BPricingType &&
        pricingSetting?.settingB2BPricingType === "QUANTITY_BREAK"
      ) {
        // For quantity breaks, we keep the original price for display
        // The actual discount calculation happens during cart operations
        return {
          ...variant,
          isB2bVariant: false,
          isQuantityBreakVariant: true,
          quantityBreakSetting: {
            id: pricingSetting.id,
            name: pricingSetting.name,
            message: pricingSetting.message,
            discountRanges: pricingSetting.discountRanges,
          },
          // Keep original price - no display price modification for quantity breaks
          price: variant.price,
          source: "quantity break",
        } as B2bVariant;
      }

      const { priceDisplayType, b2bPricingSetting, b2bPricingType, id } =
        pricingSetting || {};
      return {
        ...variant,
        ...(pricingSetting
          ? {
              isB2bVariant: true,
              pricingSetting: {
                id,
                priceDisplayType,
                ...(b2bPricingType === "PRICE_RULE" &&
                (b2bPricingSetting as any)?.second === "PERCENTAGE"
                  ? {
                      discountPercentage: +(b2bPricingSetting as any).third,
                    }
                  : {}),
              },
              price: +calculateVariantCustomPrice(
                variant,
                currencyRate,
                product.id,
                pricingSetting,
              ).toFixed(2),
              originalPrice: variant.price,
              source: "b2b",
            }
          : {
              isB2bVariant: false,
            }),
      } as B2bVariant;
    });
    const prices = b2bVariants.map((v) => v.price);

    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    return {
      ...product,
      variants: b2bVariants,
      price: minPrice,
      minPrice,
      maxPrice,
      priceVaries: minPrice !== maxPrice,
      isHidden,
      check: "lâlalalla",
      isB2bProduct: b2bVariants.some((v) => v.isB2bVariant),
      minPriceVariantId: b2bVariants.find((v) => v.price === minPrice)!.id,
    };
  });
  self.postMessage(b2bProducts);
};

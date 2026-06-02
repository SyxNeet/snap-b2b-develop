import { isDisplayColumn, roundUpQuantity } from "../utils/utils";
import InlineError from "./InlineError";
import { MinusIcon } from "./MinusIcon";
import { PlusIcon } from "./PlusIcon";
import TaxPriceDisplay from "./TaxPriceDisplay";

const VariantsProduct = ({
  item,
  onChangeQuantity,
  quantity,
  moneyFormat,
  errorMessage,
  getTranslatedText,
  isInline,
  quantitySettings,
  taxDisplayConfig,
  b2bProduct,
}) => {
  const { quickOrderFormConfig } = window.snapB2bQuickOrderFormData;

  const quantityLimitBy = quickOrderFormConfig?.setQuantityLimit;
  
  // Use quantitySettings from prop if available, otherwise fallback to global config
  const { increment, maxQuantity } = quantitySettings || {
    increment: (() => {
      const configuredIncrement = Number(quickOrderFormConfig?.quantityIncrement);
      return Number.isFinite(configuredIncrement) && configuredIncrement > 0
        ? configuredIncrement
        : 1;
    })(),
    maxQuantity: Infinity,
  };

  const normalizeMaxQuantity = (configuredMax, stockQuantity) => {
    const maxBySetting =
      Number.isFinite(Number(configuredMax)) && Number(configuredMax) > 0
        ? Number(configuredMax)
        : Infinity;
    const maxByStock =
      Number.isFinite(Number(stockQuantity)) && Number(stockQuantity) > 0
        ? Number(stockQuantity)
        : Infinity;
    return Math.min(maxBySetting, maxByStock);
  };

  const effectiveMaxQuantity = normalizeMaxQuantity(
    maxQuantity,
    item.quantityAvailable,
  );

  const clampQuantity = (nextQuantity) => {
    if (!Number.isFinite(effectiveMaxQuantity)) {
      return nextQuantity;
    }
    return Math.min(nextQuantity, effectiveMaxQuantity);
  };
  

  const getSKUText = (variant) => {
    if (variant.sku) {
      return variant.sku;
    } else {
      if (window.Shopify.shop === "i-npro.myshopify.com") {
        return "";
      }

      return "";
    }
  };

  const getResolvedOriginalAmount = () => {
    if (item.isB2BVariant) {
      const displayType =
        item.pricingSetting?.priceDisplayType ||
        "SHOW_NEW_PRICE_AND_COMPARE_AT_PRICE";

      if (displayType === "SHOW_NEW_PRICE") {
        return null;
      }

      if (displayType === "SHOW_NEW_PRICE_AND_COMPARE_AT_PRICE") {
        return item.compareAtPrice?.amount || item.price.originalAmount || null;
      }

      return item.price.originalAmount || null;
    }

    return item.compareAtPrice?.amount || null;
  };

  return (
    <>
    
      <tr className={isInline ? "sb2b__tw-bg-gray-50" : ""}>
        {isDisplayColumn("productImage") && (
          <td
            data-label={getTranslatedText("image", "Image")}
            className="sb2b__td-product-variant-image"
          >
            <div className="sb2b__block-product-variant-image sb2b__tw-flex xs:sb2b__tw-w-[64px] sb2b__tw-w-[40px] xs:sb2b__tw-h-[64px] sb2b__tw-h-[40px] sb2b__tw-rounded-[8px] sb2b__tw-overflow-hidden">
              <img
                className="sb2b__item-product-image sb2b__tw-max-w-full sb2b__tw-max-h-full sb2b__tw-object-cover sb2b__tw-object-center sb2b__tw-aspect-square"
                src={item.image.url}
                alt="productImage"
                loading="lazy"
              />
            </div>
          </td>
        )}

        <td
          data-label={getTranslatedText("variant", "Variant")}
          className={`sb2b__td-product-variant-name ${!isDisplayColumn("productImage") && "sb2b__td-product-variant-name-hide-td-image"} sb2b__tw-min-w-[100px]`}
        >
          <p className="sb2b--text sb2b__qof-text-line-clamp-2">{item.title}</p>
        </td>

        {isDisplayColumn("stock") && (
          <td
            data-label={getTranslatedText("stock", "Stock")}
            className={`sb2b__td-product-variant-stock ${!isDisplayColumn("productImage") && "sb2b__td-product-variant-stock-hide-td-image"}`}
          >
            <p
              className={`sb2b__qof-text-wrap sb2b--text sb2b__tw-text-nowrap ${!item.availableForSale && "sb2b__tw-text-[#EC0101]"} sb2b__tw-flex sb2b__tw-flex-wrap sb2b__tw-gap-[4px]`}
            >
              {/* <span className="sb2b__td-product-stock-label-tablets sb2b__tw-hidden">
                {getTranslatedText("stock", "Stock")}:
              </span> */}
              {item.availableForSale
                ? item.quantityAvailable <= 0
                  ? getTranslatedText("available", "Available")
                  : item.quantityAvailable
                : getTranslatedText("outOfStock", "Out of stock")}
            </p>
          </td>
        )}

        {isDisplayColumn("originalPrice") && (
          <td
            data-label={getTranslatedText("originalPrice", "Original Price")}
            className="sb2b__td-product-variant-original-price"
          >
            <p className="sb2b--text sb2b__qof-price-wrap !sb2b__tw-text-gray-500 sb2b__tw-gap-1 sb2b__tw-flex-col">
              {getResolvedOriginalAmount() ? (
                <TaxPriceDisplay
                  price={getResolvedOriginalAmount()}
                  b2bProduct={b2bProduct}
                  taxDisplayConfig={taxDisplayConfig}
                  moneyFormat={moneyFormat}
                  isOriginalPrice={true}
                  hideCurrent={true}
                />
              ) : null}
            </p>
          </td>
        )}

        {isDisplayColumn("price") && (
          <td
            data-label={getTranslatedText("price", "Price")}
            className="sb2b__td-product-variant-price"
          >
            <p className="sb2b--text sb2b__qof-price-wrap sb2b__tw-flex sb2b__tw-flex-wrap sb2b__tw-gap-[4px] sb2b__tw-flex-col">
              <span className="sb2b__td-product-price-label-tablets sb2b__tw-hidden">
                {getTranslatedText("price", "Price")}:
              </span>
              <TaxPriceDisplay
                price={item.price.amount}
                b2bProduct={b2bProduct}
                taxDisplayConfig={taxDisplayConfig}
                moneyFormat={moneyFormat}
                showPriceAsPrimary={true}
              />
            </p>
          </td>
        )}

        {isDisplayColumn("sku") && (
          <td
            data-label={getTranslatedText("productSKU", "SKU")}
            className={`sb2b__td-product-variant-sku ${!isDisplayColumn("productImage") && "sb2b__td-product-variant-sku-hide-td-image"}`}
          >
            <p className="sb2b__qof-text-wrap sb2b--text sb2b__tw-flex sb2b__tw-flex-wrap sb2b__tw-gap-[4px] sb2b__tw-min-w-[35px]">
              {/* <span className="sb2b__td-product-sku-label-tablets sb2b__tw-hidden">
                {getTranslatedText("productSKU", "Product SKU")}:
              </span> */}
              {getSKUText(item)}
            </p>
          </td>
        )}

        <td
          data-label={getTranslatedText("quantity", "Quantity")}
          className={`sb2b__td-product-variant-quantity ${!isDisplayColumn("productImage") && "sb2b__td-product-variant-quantity-hide-td-image"}`}
        >
          <div className="sb2b__td-product-quantity-label-tablets sb2b__tw-hidden sb2b__tw-mb-[4px]">
            <p className="sb2b--text">{getTranslatedText("quantity", "Quantity")}:</p>
          </div>
          <div
            className={`sb2b__block-quantity sb2b__tw-flex sb2b__tw-items-center sb2b__tw-justify-between sb2b__tw-gap-[8px] sb2b__tw-border sb2b__tw-border-solid sb2b__tw-border-[#C2C2C2] sb2b__tw-w-full sb2b__tw-max-w-[130px] ${!item.availableForSale && "sb2b__tw-opacity-[0.3] sb2b__tw-cursor-not-allowed"}`}
          >
            <button
              className="sb2b__tw-p-[8px] sb2b__tw-inline-flex sb2b__tw-border-none sb2b__tw-outline-none sb2b__tw-bg-transparent sb2b__tw-text-[#4A4A4A] hover:sb2b__tw-text-[#004299] disabled:sb2b__tw-cursor-not-allowed disabled:sb2b__tw-text-[#C2C2C2]"
              type="button"
              disabled={!item.availableForSale}
              onClick={() => {
                const newQuantity = quantity - increment;
                onChangeQuantity({
                  ...item,
                  quantity: newQuantity >= 0 ? newQuantity : 0,
                });
              }}
            >
              <MinusIcon />
            </button>

            <input
              className="sb2b__input-quantity sb2b--text sb2b__tw-flex !sb2b__tw-min-w-[40px] !sb2b__tw-max-w-[70px] sb2b__tw-justify-center sb2b__tw-text-center disabled:sb2b__tw-cursor-not-allowed"
              type="number"
              max={Number.isFinite(effectiveMaxQuantity) ? effectiveMaxQuantity : undefined}
              value={quantity}
              onChange={(e) => {
                if (/^\d+$/.test(e.target.value) && e.target.value >= 0) {
                  const inputQuantity = parseInt(e.target.value);
                  onChangeQuantity({
                    ...item,
                    quantity: clampQuantity(inputQuantity),
                  });
                }
              }}
              onBlur={() => {
                if (quantity === 0) {
                  return; 
                }
                
                const roundedQuantity = roundUpQuantity(increment, quantity);
                

                onChangeQuantity({
                  ...item,
                  quantity: clampQuantity(roundedQuantity),
                });
              }}
              disabled={!item.availableForSale}
            />

            <button
              className="sb2b__tw-p-[8px] sb2b__tw-inline-flex sb2b__tw-border-none sb2b__tw-outline-none sb2b__tw-bg-transparent sb2b__tw-text-[#4A4A4A] hover:sb2b__tw-text-[#004299] disabled:sb2b__tw-cursor-not-allowed disabled:sb2b__tw-text-[#C2C2C2]"
              type="button"
              onClick={() => {
                const newQuantity = quantity + increment;
                onChangeQuantity({
                  ...item,
                  quantity: clampQuantity(newQuantity),
                });
              }}
              disabled={!item.availableForSale || (Number.isFinite(effectiveMaxQuantity) && quantity >= effectiveMaxQuantity)}
            >
              <PlusIcon />
            </button>
          </div>
        </td>
      </tr>

      {quantityLimitBy === "by_product_variants" && errorMessage && (
        <tr className="sb2b__tr-product-error">
          <td
            colSpan={7}
            data-label="InlineErrorModal"
            className="sb2b__td-product-variants-error"
            style={{ paddingBlock: "0 12px" }}
          >
            <div className="sb2b__block--error-limit-product-variants sb2b__tw-w-full sb2b__tw-flex sb2b__tw-justify-end">
              <InlineError errorMessage={errorMessage} />
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

export default VariantsProduct;

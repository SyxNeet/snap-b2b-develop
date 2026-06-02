import { filterVariantsForDisplay } from "../utils/b2b";
import { shopifyFormatCurrency } from "../utils/formatMoney";
import {
  getNodeByPriceAmount,
  isDisplayColumn,
  roundUpQuantity,
} from "../utils/utils";
import ChooseVariantsBtn from "./ChooseVariantsBtn";
import EditSelectedVariantBtn from "./EditSelectedVariantBtn";
import InlineError from "./InlineError";
import SelectQuantity from "./SelectQuantity";
import VariantsProduct from "./VariantsProduct";
import TaxPriceDisplay from "./TaxPriceDisplay";
import { useState, useMemo } from "react";

const createProductSettingsMap = (customSettings = []) => {
  return new Map(customSettings.map((setting) => [setting.id, setting]));
};

const getProductQuantitySettings = (productId, settingsMap, globalConfig) => {
  const customSetting = settingsMap.get(productId);
  if (customSetting) {
    const maxQty = Number(customSetting.maxQuantity);

    return {
      increment: Number(customSetting.increment) || 1,
      minQuantity: Number(customSetting.minQuantity) || 1,
      maxQuantity: maxQty > 0 ? maxQty : Infinity,
      isCustom: true,
    };
  }

  // Fallback to global settings
  const globalIncrement = Number(globalConfig?.quantityIncrement);
  const globalMinQty = globalConfig?.isSetQuantityLimit
    ? Number(globalConfig?.minQuantity) || 1
    : 1;
  const globalMaxQty = globalConfig?.isSetQuantityLimit
    ? Number(globalConfig?.maxQuantity) || 0
    : 0;
  return {
    increment:
      Number.isFinite(globalIncrement) && globalIncrement > 0
        ? globalIncrement
        : 1,
    minQuantity: globalMinQty,
    maxQuantity: globalMaxQty > 0 ? globalMaxQty : Infinity,
    isCustom: false,
  };
};

const ProductList = ({
  products,
  onAddToCart,
  onChooseVariants,
  cartItems,
  moneyFormat,
  quickOrderFormConfig,
  b2bPricingConfig,
  cartErrors,
  translations,
  getTranslatedText,
  taxDisplayConfig,
}) => {
  const productSettingsMap = useMemo(() => {
    const fromProp = quickOrderFormConfig?.selectedProductCustom;
    const fromWindow =
      window.snapB2bQuickOrderFormData?.quickOrderFormConfig
        ?.selectedProductCustom;
    const customSettings = fromProp || fromWindow || [];
    const map = createProductSettingsMap(customSettings);
    return map;
  }, [
    quickOrderFormConfig?.selectedProductCustom,
    JSON.stringify(
      window.snapB2bQuickOrderFormData?.quickOrderFormConfig
        ?.selectedProductCustom || [],
    ),
  ]);
  return products.map((edge, index) => {
      const node = edge.node;
      const {
        id,
        featuredImage,
        priceRange: { minVariantPrice },
        title,
        handle,
        onlineStoreUrl,
        variants,
        totalInventory,
        availableForSale,
        compareAtPriceRange,
        isB2BProduct,
      } = node;

      const filteredNodes = filterVariantsForDisplay(
        node,
        b2bPricingConfig ?? [],
      );
      const variantsForRow = { ...variants, nodes: filteredNodes };

      const totalSelectedVariants =
        cartItems.find((item) => item.id === id)?.variants.length || 0;

      const quantity =
        cartItems.find((item) => item.id === id)?.variants[0].quantity || 0;

      const errorMessage = cartErrors?.find(
        (item) => item.refId === id,
      )?.message;

      const cartItem = cartItems.find((item) => item.id === id);
      const b2bProduct = {
        id,
        collections: products[index]?.node?.collections?.nodes || [],
      };
      // Get product-specific quantity settings with fallback to global config
      const quantitySettings = getProductQuantitySettings(
        id,
        productSettingsMap,
        quickOrderFormConfig,
      );
      return (
        <ProductRow
          getTranslatedText={getTranslatedText}
          compareAtPriceRange={compareAtPriceRange}
          quickOrderFormConfig={quickOrderFormConfig}
          quantitySettings={quantitySettings}
          onlineStoreUrl={onlineStoreUrl}
          availableForSale={availableForSale}
          translations={translations}
          moneyFormat={moneyFormat}
          key={index}
          handle={handle}
          id={id}
          totalInventory={totalInventory}
          currencyCode={minVariantPrice.currencyCode}
          featuredImage={featuredImage}
          index={index}
          title={title}
          variants={variantsForRow}
          errorMessage={errorMessage}
          cartErrors={cartErrors}
          cartItem={cartItem}
          onAddToCart={(item) => {
            onAddToCart(item);
          }}
          onChooseVariants={onChooseVariants}
          totalSelectedVariants={totalSelectedVariants}
          quantity={quantity}
          isB2BProduct={isB2BProduct}
          b2bProduct={b2bProduct}
          taxDisplayConfig={taxDisplayConfig}
          configChooseVariantBtn={
            quickOrderFormConfig?.configChooseVariantBtn ||
            window.snapB2bQuickOrderFormData?.quickOrderFormConfig
              ?.configChooseVariantBtn
          }
        />
      );
    });
};

const ProductRow = ({
  id,
  featuredImage,
  title,
  currencyCode,
  handle,
  variants,
  errorMessage,
  onAddToCart,
  compareAtPriceRange,
  onChooseVariants,
  onlineStoreUrl,
  totalSelectedVariants,
  quantity,
  moneyFormat,
  totalInventory,
  translations,
  availableForSale,
  quickOrderFormConfig,
  quantitySettings,
  isB2BProduct,
  b2bProduct,
  taxDisplayConfig,
  configChooseVariantBtn,
  getTranslatedText,
  cartItem,
  cartErrors,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const { increment, minQuantity, maxQuantity, isCustom } = quantitySettings;
  const normalizeMaxQuantity = (maxQuantity, stockQuantity) => {
    const configuredMax =
      Number.isFinite(Number(maxQuantity)) && Number(maxQuantity) > 0
        ? Number(maxQuantity)
        : Infinity;
    const stockMax =
      Number.isFinite(Number(stockQuantity)) && Number(stockQuantity) > 0
        ? Number(stockQuantity)
        : Infinity;
    return Math.min(configuredMax, stockMax);
  };

  const productMaxQuantity = normalizeMaxQuantity(
    quantitySettings?.maxQuantity,
    totalInventory,
  );

  const clampQuantity = (nextQuantity) => {
    if (!Number.isFinite(productMaxQuantity)) {
      return nextQuantity;
    }
    return Math.min(nextQuantity, productMaxQuantity);
  };

  const getResolvedOriginalAmount = (variant) => {
    if (variant.isB2BVariant) {
      const displayType =
        variant.pricingSetting?.priceDisplayType ||
        "SHOW_NEW_PRICE_AND_COMPARE_AT_PRICE";

      if (displayType === "SHOW_NEW_PRICE") {
        return null;
      }

      if (displayType === "SHOW_NEW_PRICE_AND_COMPARE_AT_PRICE") {
        return variant.compareAtPrice?.amount || variant.price.originalAmount || null;
      }

      return variant.price.originalAmount || null;
    }

    return variant.compareAtPrice?.amount || null;
  };

  const handleAddToCart = (quantity) => {
    const item = {
      id,
      title,
      variants:
        quantity > 0
          ? variants.nodes.map(({ id, title, price }) => ({
              id,
              title,
              price,
              quantity,
            }))
          : [],
      currencyCode,
    };
    onAddToCart(item);
  };

  const handleUpdateVariantQuantity = (updatedVariant) => {
    const currentVariants = variants.nodes.map((v) => {
      const inCart = cartItem?.variants?.find((cv) => cv.id === v.id);
      return {
        ...v,
        quantity: inCart ? inCart.quantity : 0,
      };
    });

    const newVariants = currentVariants.map((v) =>
      v.id === updatedVariant.id
        ? { ...v, quantity: updatedVariant.quantity }
        : v,
    );

    const variantsToAdd = newVariants
      .filter((v) => v.quantity > 0)
      .map(({ id, title, price, quantity }) => ({
        id,
        title,
        price,
        quantity,
      }));

    const item = {
      id,
      title,
      variants: variantsToAdd,
      currencyCode,
    };
    onAddToCart(item);
  };

  const getSKUText = (variants) => {
    if (variants.nodes.length === 1) {
      if (window.Shopify.shop === "i-npro.myshopify.com") {
        return "";
      }

      return variants.nodes[0].sku || "";
    } else {
      if (window.Shopify.shop === "i-npro.myshopify.com") {
        return "";
      }

      return "";
    }
  };

  const isVariantSelectorInline =
    configChooseVariantBtn?.isVariantSelectorInline === true ||
    configChooseVariantBtn?.isVariantSelectorInline === "true";

  const colSpan = [
    isDisplayColumn("productImage"),
    true, // Product Name / Variant
    isDisplayColumn("stock"),
    isDisplayColumn("originalPrice"),
    isDisplayColumn("price"),
    isDisplayColumn("sku"),
    true, // Quantity
  ].filter(Boolean).length;

  return (
    <>
      <tr>
        {isDisplayColumn("productImage") && (
          <td
            data-label={getTranslatedText("image", "Image")}
            className="sb2b__td-product-image"
          >
            <div className="sb2b__block-product-image sb2b__tw-flex sb2b__tw-w-[64px] sb2b__tw-h-[64px] sb2b__tw-rounded-[8px] sb2b__tw-overflow-hidden">
              <img
                className="sb2b__item-product-image sb2b__tw-max-w-full sb2b__tw-max-h-full sb2b__tw-object-cover sb2b__tw-object-center sb2b__tw-aspect-square"
                src={featuredImage?.url}
                alt="productImage"
                width={64}
                height={64}
                loading="lazy"
              />
            </div>
          </td>
        )}

        <td
          data-label={getTranslatedText("productName", "Product name")}
          className={`sb2b__td-product-name ${!isDisplayColumn("productImage") && "sb2b__td-product-name-hide-td-image"}  sb2b__tw-min-w-[150px]`}
        >
          <a
            className="sb2b__qof-text-line-clamp-2 sb2b--text sb2b__tw-no-underline hover:sb2b__tw-underline"
            target="_blank"
            href={
              onlineStoreUrl
                ? onlineStoreUrl
                : `${document.location.origin}${window.Shopify.routes.root}products/${handle}`
            }
          >
            {title}
          </a>
        </td>

        {isDisplayColumn("stock") && (
          <td
            data-label={getTranslatedText("stock", "Stock")}
            className={`sb2b__td-product-stock ${!isDisplayColumn("productImage") && "sb2b__td-product-stock-hide-td-image"}`}
          >
            <p
              className={`sb2b__qof-text-wrap sb2b--text ${!availableForSale && "sb2b__tw-text-[#EC0101]"} sb2b__tw-flex sb2b__tw-flex-wrap sb2b__tw-gap-[4px]`}
            >
              <span className="sb2b__td-product-stock-label-tablets sb2b__tw-hidden">
                {getTranslatedText("stock", "Stock")}:
              </span>
              {availableForSale
                ? totalInventory <= 0
                  ? getTranslatedText("available", "Available")
                  : totalInventory
                : getTranslatedText("outOfStock", "Out of stock")}
            </p>
          </td>
        )}

        {isDisplayColumn("originalPrice") && (
          <td
            data-label={getTranslatedText("originalPrice", "Original Price")}
            className="sb2b__td-product-original-price"
          >
            <p className="sb2b--text sb2b__qof-price-wrap !sb2b__tw-text-gray-500 sb2b__tw-gap-1 sb2b__tw-flex-col">
              {(() => {
                const resolvedOriginalPrices = variants.nodes
                  .map((variant) => getResolvedOriginalAmount(variant))
                  .filter((value) => value !== null && value !== undefined);

                if (resolvedOriginalPrices.length === 0) return null;

                const minOriginal = Math.min(
                  ...resolvedOriginalPrices.map((value) => +value),
                );
                const maxOriginal = Math.max(
                  ...resolvedOriginalPrices.map((value) => +value),
                );

                return minOriginal === maxOriginal ? (
                  <TaxPriceDisplay
                    price={minOriginal}
                    b2bProduct={b2bProduct}
                    taxDisplayConfig={taxDisplayConfig}
                    moneyFormat={moneyFormat}
                    isOriginalPrice={true}
                    hideCurrent={true}
                  />
                ) : (
                  <div className="sb2b__tw-flex sb2b__tw-gap-1">
                    <TaxPriceDisplay
                      price={minOriginal}
                      b2bProduct={b2bProduct}
                      taxDisplayConfig={taxDisplayConfig}
                      moneyFormat={moneyFormat}
                      isOriginalPrice={true}
                      hideCurrent={true}
                    />
                    <span> - </span>
                    <TaxPriceDisplay
                      price={maxOriginal}
                      b2bProduct={b2bProduct}
                      taxDisplayConfig={taxDisplayConfig}
                      moneyFormat={moneyFormat}
                      isOriginalPrice={true}
                      hideCurrent={true}
                    />
                  </div>
                );
              })()}
            </p>
          </td>
        )}

        {isDisplayColumn("price") && (
          <td
            data-label={getTranslatedText("price", "Price")}
            className="sb2b__td-product-price"
          >
            <p className="sb2b--text sb2b__qof-price-wrap sb2b__tw-flex sb2b__tw-flex-wrap sb2b__tw-gap-[4px] sb2b__tw-flex-col">
              <span className="sb2b__td-product-price-label-tablets sb2b__tw-hidden">
                {getTranslatedText("price", "Price")}:
              </span>
              {variants.nodes.length > 1 ? (
                getNodeByPriceAmount(variants, "min").price.amount ===
                getNodeByPriceAmount(variants, "max").price.amount ? (
              <TaxPriceDisplay
                price={getNodeByPriceAmount(variants, "min").price.amount}
                b2bProduct={b2bProduct}
                taxDisplayConfig={taxDisplayConfig}
                moneyFormat={moneyFormat}
                showPriceAsPrimary={true}
              />
            ) : (
                  <div className="sb2b__tw-flex sb2b__tw-gap-1">
                    <TaxPriceDisplay
                      price={getNodeByPriceAmount(variants, "min").price.amount}
                      b2bProduct={b2bProduct}
                      taxDisplayConfig={taxDisplayConfig}
                      moneyFormat={moneyFormat}
                      showPriceAsPrimary={true}
                    />
                    <span> - </span>
                    <TaxPriceDisplay
                      price={getNodeByPriceAmount(variants, "max").price.amount}
                      b2bProduct={b2bProduct}
                      taxDisplayConfig={taxDisplayConfig}
                      moneyFormat={moneyFormat}
                      showPriceAsPrimary={true}
                    />
                  </div>
                )
              ) : (
                <TaxPriceDisplay
                  price={getNodeByPriceAmount(variants, "min").price.amount}
                  b2bProduct={b2bProduct}
                  taxDisplayConfig={taxDisplayConfig}
                  moneyFormat={moneyFormat}
                  showPriceAsPrimary={true}
                />
              )}
            </p>
          </td>
        )}

        {isDisplayColumn("sku") && (
          <td
            data-label={getTranslatedText("productSKU", "Product SKU")}
            className={`sb2b__td-product-sku ${!isDisplayColumn("productImage") && "sb2b__td-product-sku-hide-td-image"}`}
          >
            <p className="sb2b__qof-text-wrap sb2b--text sb2b__tw-flex sb2b__tw-flex-wrap sb2b__tw-gap-[4px]">
              {/* <span className="sb2b__td-product-sku-label-tablets sb2b__tw-hidden">
                {getTranslatedText("productSKU", "Product SKU")}:
              </span> */}
              {getSKUText(variants)}
            </p>
          </td>
        )}

        <td
          data-label={getTranslatedText("quantity", "Quantity")}
          className={`sb2b__td-product-quantity ${!isDisplayColumn("productImage") && "sb2b__td-product-quantity-hide-td-image"}`}
        >
          <div className="sb2b__td-product-quantity-label-tablets sb2b__tw-hidden sb2b__tw-mb-[4px]">
            <p className="sb2b--text">
              {getTranslatedText("quantity", "Quantity")}:
            </p>
          </div>
          {variants.nodes.length > 1 ? (
            totalSelectedVariants > 0 ? (
              <EditSelectedVariantBtn
                totalVariants={totalSelectedVariants}
                onEditVariants={() => {
                  if (isVariantSelectorInline) {
                    setIsExpanded(!isExpanded);
                  } else {
                    onChooseVariants(id);
                  }
                }}
                getTranslatedText={getTranslatedText}
                isInline={isVariantSelectorInline}
                isExpanded={isExpanded}
              />
            ) : (
              <ChooseVariantsBtn
                disabled={!availableForSale}
                onClick={() => {
                  if (isVariantSelectorInline) {
                    setIsExpanded(!isExpanded);
                  } else {
                    onChooseVariants(id);
                  }
                }}
                chooseVariant={translations?.chooseVariant}
                configChooseVariantBtn={configChooseVariantBtn}
              />
            )
          ) : (
            <SelectQuantity
              disabled={!availableForSale}
              maxQuantity={productMaxQuantity}
              onChangeQuantity={(e) => {
                const inputQuantity = parseInt(e.target.value) || 0;
                handleAddToCart(clampQuantity(inputQuantity));
              }}
              onBlur={() => {
                if (quantity === 0) {
                  return;
                }

                const roundedQuantity = roundUpQuantity(increment, quantity);
                handleAddToCart(clampQuantity(roundedQuantity));
              }}
              quantity={quantity}
              onDecrease={() => {
                const newQuantity = quantity - increment;
                handleAddToCart(newQuantity >= 0 ? newQuantity : 0);
              }}
              onIncrease={() => {
                const newQuantity = quantity + increment;
                handleAddToCart(clampQuantity(newQuantity));
              }}
            />
          )}
        </td>
      </tr>

      {isExpanded && isVariantSelectorInline && (
        <tr className={isExpanded ? "sb2b__tr-expanded" : ""}>
          <td colSpan={colSpan} className="td-pd-inline-varients">
            <div className="sb2b__inline-table-scroll">
              <table className="sb2b__qof__table-list-product sb2b__tw-table sb2b__tw-m-auto sb2b__tw-w-full sb2b__tw-outline-none sb2b__tw-border-collapse sb2b__tw-bg-white sb2b__tw-z-[1]">
                <thead>
                  <tr className="tr-inline-varient">
                    {isDisplayColumn("productImage") && (
                      <th className="sb2b__td-small-hide">
                        <p className="sb2b--title-table">
                          {getTranslatedText("image", "Image")}
                        </p>
                      </th>
                    )}

                    <th className="sb2b__tw-hidden sb2b__td-product-name-visible ">
                      <p className="sb2b--title-table">
                        {getTranslatedText("variant", "Variant")}
                      </p>
                    </th>
                    <th className="sb2b__td-small-hide">
                      <p className="sb2b--title-table">
                        {getTranslatedText("variant", "Variant")}
                      </p>
                    </th>

                    {isDisplayColumn("stock") && (
                      <th className="sb2b__td-small-hide">
                        <p className="sb2b--title-table">
                          {getTranslatedText("stock", "Stock")}
                        </p>
                      </th>
                    )}

                    {isDisplayColumn("originalPrice") && (
                      <th className="sb2b__th-original-price sb2b__tw-ml-auto sb2b__tw-min-w-[145px]">
                        <p className="sb2b--title-table">
                          {getTranslatedText("originalPrice", "Original price")}
                        </p>
                      </th>
                    )}

                    {isDisplayColumn("price") && (
                      <th className="sb2b__th-price">
                        <p className="sb2b--title-table">
                          {getTranslatedText("price", "Price")}
                        </p>
                      </th>
                    )}

                    {isDisplayColumn("sku") && (
                      <th className="sb2b__td-small-hide">
                        <p className="sb2b--title-table">
                          {getTranslatedText("productSKU", "SKU")}
                        </p>
                      </th>
                    )}

                    <th className="sb2b__td-small-hide">
                      <p className="sb2b--title-table">
                        {getTranslatedText("quantity", "Quantity")}
                      </p>
                    </th>
                  </tr>
                </thead>
              </table>
              <div className="tr-inline-varient-body-scroll">
                <table className="sb2b__qof__table-list-product sb2b__tw-table sb2b__tw-m-auto sb2b__tw-w-full sb2b__tw-outline-none sb2b__tw-border-collapse sb2b__tw-bg-white sb2b__tw-z-[1]">
                  <tbody>
                    {variants.nodes.map((variant, idx) => {
                      const quantity =
                        cartItem?.variants?.find((v) => v.id === variant.id)
                          ?.quantity || 0;
                      const itemWithQuantity = { ...variant, quantity };
                      const variantErrorMessage = cartErrors?.find(
                        (item) => item.refId === variant.id,
                      )?.message;

                      return (
                        <VariantsProduct
                          key={idx}
                          item={itemWithQuantity}
                          quantity={quantity}
                          moneyFormat={moneyFormat}
                          getTranslatedText={getTranslatedText}
                          onChangeQuantity={handleUpdateVariantQuantity}
                          errorMessage={variantErrorMessage}
                          isInline={true}
                          quantitySettings={quantitySettings}
                          taxDisplayConfig={taxDisplayConfig}
                          b2bProduct={b2bProduct}
                        />
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </td>
        </tr>
      )}

      {errorMessage && (
        <tr className="sb2b__tr-product-error">
          <td
            colSpan={7}
            data-label="InlineError"
            className="sb2b__td-product-error"
            style={{ paddingBlock: "0 12px" }}
          >
            <div className="sb2b__block--product-error sb2b__tw-w-full sb2b__tw-flex sb2b__tw-justify-end">
              <InlineError errorMessage={errorMessage} />
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

export default ProductList;

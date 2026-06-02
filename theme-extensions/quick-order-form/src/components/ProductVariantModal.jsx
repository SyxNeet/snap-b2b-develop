import { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";
import { shopifyFormatCurrency } from "../utils/formatMoney";
import { isDisplayColumn } from "../utils/utils";
import { CloseIcon } from "./CloseIcon";
import { DeleteIcon } from "./DeleteIcon";
import InlineError from "./InlineError";
import VariantsProduct from "./VariantsProduct";

export function ProductVariantModal({
  isModalOpen,
  product,
  onCancel,
  onAddToCart,
  cartItems,
  moneyFormat,
  b2bPricingConfig,
  getTranslatedText,
  quantitySettings,
  taxDisplayConfig,
}) {
  const { quickOrderFormConfig } = window.snapB2bQuickOrderFormData;

  const {
    minQuantity = quickOrderFormConfig?.minQuantity ?? 1,
    maxQuantity = quickOrderFormConfig?.maxQuantity ?? 0,
  } = quantitySettings || {};

  // Set up configuration values
  const quantityLimitBy = quickOrderFormConfig?.setQuantityLimit;
  const minValidationMessage = getTranslatedText(
    "minQuantity",
    quickOrderFormConfig?.minValidationMessage,
  );
  const maxValidationMessage = getTranslatedText(
    "maxQuantity",
    quickOrderFormConfig?.maxValidationMessage,
  );

  const itemInCart = cartItems.find((item) => item.id === product.id);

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

  // Create productVariants with quantity info
  const productVariants =
    product?.variants?.nodes?.map((item) => ({
      ...item,
      quantity:
        itemInCart?.variants.find((v) => v.id === item.id)?.quantity ?? 0,
    })) ?? [];

  const [variants, setVariants] = useState(productVariants);
  const [selectedVariants, setSelectedVariants] = useState(
    itemInCart?.variants ?? [],
  );

  const modalRef = useRef(null);

  // Currency and total amount calculation
  const currencyCode = product?.priceRange?.minVariantPrice?.currencyCode;
  const totalAmount = selectedVariants.reduce((acc, item) => {
    return acc + item.price.amount * item.quantity;
  }, 0);

  // Validation for cart items
  const validateCartItems = (items) => {
    const errors = [];

    if (!quickOrderFormConfig?.isSetQuantityLimit) {
      return errors;
    }

    if (quantityLimitBy === "by_product_variants") {
      items.forEach((element) => {
        if (element.quantity < minQuantity) {
          errors.push({
            refId: element.id,
            message: minValidationMessage
              ?.replaceAll("{min}", minQuantity)
              .replaceAll("{min_amount}", minQuantity)
              .replaceAll("{min_quantity}", minQuantity),
          });
        } else if (maxQuantity > 0 && element.quantity > maxQuantity) {
          errors.push({
            refId: element.id,
            message: maxValidationMessage
              ?.replaceAll("{max}", maxQuantity)
              .replaceAll("{max_amount}", maxQuantity)
              .replaceAll("{max_quantity}", maxQuantity),
          });
        }
      });
    } else {
      const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
      if (totalQuantity < minQuantity) {
        errors.push({
          message: minValidationMessage
            ?.replaceAll("{min}", minQuantity)
            .replaceAll("{min_amount}", minQuantity)
            .replaceAll("{min_quantity}", minQuantity),
          refId: product.id,
        });
      } else if (maxQuantity > 0 && totalQuantity > maxQuantity) {
        errors.push({
          message: maxValidationMessage
            ?.replaceAll("{max}", maxQuantity)
            .replaceAll("{max_amount}", maxQuantity)
            .replaceAll("{max_quantity}", maxQuantity),
          refId: product.id,
        });
      }
    }
    return errors;
  };

  const errorItems = validateCartItems(selectedVariants);

  const updateVariantQuantity = (nextItem) => {
    const effectiveMaxQuantity = normalizeMaxQuantity(
      maxQuantity,
      nextItem.quantityAvailable,
    );

    return {
      ...nextItem,
      quantity: Number.isFinite(effectiveMaxQuantity)
        ? Math.min(nextItem.quantity, effectiveMaxQuantity)
        : nextItem.quantity,
    };
  };

  // Handling click outside modal
  const windowOnClick = (event) => {
    // Check if the user clicks outside the modal (note the condition contains a modal element)
    if (modalRef.current && !modalRef.current.contains(event.target)) {
      onCancel();
    }
  };
  useEffect(() => {
    if (isModalOpen) {
      document.addEventListener("mousedown", windowOnClick);
      document.body.style.overflow = "hidden";
    } else {
      document.removeEventListener("mousedown", windowOnClick);
      document.body.style.overflow = "auto";
    }
    // Returns the initial state when the component is unmounted
    return () => {
      document.removeEventListener("mousedown", windowOnClick);
      document.body.style.overflow = "auto";
    };
  }, [isModalOpen]);
  // Return null if modal is not open
  if (!isModalOpen) return null;

  return ReactDOM.createPortal(
    <div
      className={`sb2b__quick-order-form-product-variant-modal-overlay sb2b__quick-order-form-font-family ${isModalOpen ? "sb2b__quick-order-form-product-variant-show-modal" : ""}`}
    >
      <div
        className="sb2b__quick-order-form-product-variant-modal-content "
        ref={modalRef}
      >
        <button
          className="sb2b__quick-order-form-product-variant-modal-button-close"
          onClick={onCancel}
        >
          <span className="sb2b__quick-order-form-product-variant-modal-icon-close sb2b__tw-flex">
            <CloseIcon />
          </span>
        </button>

        <div className="sb2b__quick-order-form-product-variant-modal-header sb2b__tw-flex sb2b__tw-pr-[42px] sb2b__tw-pb-[40px]">
          <h3 className="sb2b__product-variant-modal-header-text sb2b--heading sb2b__tw-m-0 sb2b__tw-p-0">
            {getTranslatedText("selectVariant", "Select variant")}
          </h3>
        </div>

        <div className="sb2b__quick-order-form-product-variant-modal-body sb2b__tw-max-h-[58dvh] sb2b__tw-overflow-y-auto sb2b__tw-pr-[12px] sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-gap-[4px] sb2b__tw-w-full sb2b__tw-overflow-hidden">
          <div className="sb2b__quick-order-form-product-variant-modal-group-info-variant-table sb2b__tw-flex sb2b__tw-flex-row sb2b__tw-gap-[20px]">
            {/* Title Product */}
            <div className="sb2b__quick-order-form-product-variant-modal-info-variant sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-gap-[16px] sb2b__tw-max-w-[162px]">
              {isDisplayColumn("productImage") && (
                <>
                  <div className="sb2b__qof-variant-modal-product-image sb2b__tw-flex sb2b__tw-flex-shrink-0 sb2b__tw-w-[162px] sb2b__tw-h-[162px] sb2b__tw-rounded-[8px] sb2b__tw-overflow-hidden">
                    <img
                      className="sb2b__tw-max-w-full sb2b__tw-max-h-full sb2b__tw-object-cover sb2b__tw-object-center sb2b__tw-aspect-square"
                      src={product?.featuredImage.url}
                      alt="productImage"
                      loading="lazy"
                    />
                  </div>
                  <p className="sb2b__qof-variant-modal-product-title sb2b--text sb2b__tw-text-pretty sb2b__tw-text-center">
                    {product.title}
                  </p>
                </>
              )}
            </div>

            {/* Table List Variant Product */}
            <div className="sb2b__quick-order-form-product-variant-modal-group-table-total-price sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-gap-[20px] sb2b__tw-w-full sb2b__tw-h-fit">
              <div className="sb2b__quick-order-form-table-list-variant-product sb2b__tw-block">
                <table className="sb2b__qof__table-list-product sb2b__tw-table sb2b__tw-m-auto sb2b__tw-w-full sb2b__tw-outline-none sb2b__tw-border-collapse sb2b__tw-bg-white sb2b__tw-z-[1]">
                  <thead>
                    <tr>
                      {isDisplayColumn("productImage") && (
                        <th className="sb2b__td-small-hide">
                          <p className="sb2b--title-table">
                            {getTranslatedText("image", "Image")}
                          </p>
                        </th>
                      )}

                      <th>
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
                            {getTranslatedText(
                              "originalPrice",
                              "Original price",
                            )}
                          </p>
                        </th>
                      )}

                      {isDisplayColumn("price") && (
                        <th className="sb2b__th-variant-price">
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
                  <tbody>
                    {variants.map((item, index) => {
                      const errorMessage =
                        typeof errorItems !== "string"
                          ? errorItems?.find(
                              (errorItem) => errorItem.refId === item.id,
                            )?.message
                          : undefined;
                      return (
                        <VariantsProduct
                          errorMessage={errorMessage}
                          getTranslatedText={getTranslatedText}
                          b2bPricingConfig={b2bPricingConfig}
                          moneyFormat={moneyFormat}
                          item={item}
                          key={index}
                          quantity={item.quantity}
                          quantitySettings={quantitySettings}
                          taxDisplayConfig={taxDisplayConfig}
                          onChangeQuantity={(item) => {
                            const normalizedItem = updateVariantQuantity(item);
                            setVariants((variantItems) => {
                              return variantItems.map((e) => {
                                return e.id === normalizedItem.id ? normalizedItem : e;
                              });
                            });

                            if (normalizedItem.quantity === 0) {
                              setSelectedVariants((variantItems) => {
                                return variantItems.filter(
                                  (e) => e.id !== normalizedItem.id,
                                );
                              });
                              return;
                            }

                            setSelectedVariants((variantItems) => {
                              const existItem = variantItems.find(
                                (e) => e.id === normalizedItem.id,
                              );

                              if (existItem) {
                                return variantItems.map((e) => {
                                  return e.id === normalizedItem.id ? normalizedItem : e;
                                });
                              } else {
                                return [...variantItems, normalizedItem];
                              }
                            });
                          }}
                        />
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="sb2b__block-price-remove sb2b__tw-gap-[16px] sb2b__tw-flex sb2b__tw-flex-row sb2b__tw-justify-between sb2b__tw-items-end">
                <div style={{ display: "block" }}>
                  {selectedVariants.length > 0 && (
                    <button
                      className="sb2b__tw-group sb2b__tw-flex sb2b__tw-flex-nowrap sb2b__tw-gap-[8px] sb2b__tw-bg-transparent sb2b__tw-outline-none sb2b__tw-border-none"
                      onClick={() => {
                        setVariants((variantItems) => {
                          return variantItems.map((e) => {
                            return { ...e, quantity: 0 };
                          });
                        });
                        setSelectedVariants([]);
                      }}
                    >
                      <span className="sb2b__tw-flex sb2b__tw-text-[#4A4A4A] group-hover:sb2b__tw-text-[#771414]">
                        <DeleteIcon />
                      </span>
                      <p className="sb2b--text sb2b__tw-underline group-hover:sb2b__tw-text-[#771414]">
                        {getTranslatedText("removeAll", "Remove all")}
                      </p>
                    </button>
                  )}
                </div>

                <div className="sb2b__tw-flex sb2b__tw-flex-nowrap sb2b__tw-gap-[16px] sb2b__tw-items-end">
                  <p className="sb2b--text">
                    {getTranslatedText("total", "Total")}
                  </p>
                  <p className="sb2b--heading">
                    {shopifyFormatCurrency(totalAmount * 100, moneyFormat)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {quantityLimitBy === "by_product" &&
            selectedVariants.length > 0 &&
            errorItems?.length > 0 && (
              <div className="sb2b__block--error-limit-product sb2b__tw-flex sb2b__tw-w-full sb2b__tw-justify-end">
                <InlineError errorMessage={errorItems[0].message} />
              </div>
            )}
        </div>

        <div className="sb2b__quick-order-form-product-variant-modal-block-action sb2b__tw-flex sb2b__tw-gap-[16px] sb2b__tw-pt-[40px] sb2b__tw-justify-end">
          <button
            className="sb2b__btn-cancel sb2b--sub-heading hover:sb2b__tw-contrast-[0.9] sb2b__tw-min-w-[100px] active:sb2b__tw-scale-[0.95] active:sb2b__tw-shadow-inner sb2b__tw-cursor-pointer"
            style={{
              background: "#ffffff",
              color: "#303030",
              borderRadius: "0",
              height: "unset",
            }}
            onClick={onCancel}
          >
            {getTranslatedText("cancel", "Cancel")}
          </button>

          <button
            key="submit"
            className="sb2b__btn-confirm sb2b--sub-heading hover:sb2b__tw-contrast-[0.9] sb2b__tw-min-w-[100px] active:sb2b__tw-scale-[0.95] active:sb2b__tw-shadow-inner disabled:sb2b__tw-opacity-50 disabled:sb2b__tw-cursor-not-allowed sb2b__tw-cursor-pointer"
            loading={false}
            style={{
              background: "#303030",
              color: "#ffffff",
              borderRadius: "0",
              height: "unset",
            }}
            onClick={() => {
              const item = {
                id: product.id,
                title: product.title,
                variants: selectedVariants.map(
                  ({ id, price, quantity, title }) => ({
                    id,
                    price,
                    quantity,
                    title,
                  }),
                ),
                currencyCode,
              };
              onAddToCart(item);
            }}
            disabled={errorItems?.length > 0}
          >
            {getTranslatedText("confirm", "Confirm")}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

import { Modal } from "antd";
import { useContext, useState } from "react";
import { QuickOrderFormContext } from "../contexts/quickOrderForm";
import { shopifyFormatCurrency } from "../utils/formatMoney";
import { isDisplayColumn, roundUpQuantity } from "../utils/utils";
import { DeleteIcon } from "./DeleteIcon";
import InlineError from "./InlineError";
import { MinusIcon } from "./MinusIcon";
import { PlusIcon } from "./PlusIcon";

export function ProductVariantModalOld({
  isLoadingVariantProductModal,
  isShow,
  product,
  onCancel,
  onAddToCart,
  cartItems,
  moneyFormat,
  b2bPricingConfig,
}) {
  const modalStyles = {
    header: {
      marginBottom: "0",
    },
    body: {
      paddingBlock: "40px",
    },
    mask: {
      backdropFilter: "blur(1px)",
      display: "block",
    },
    footer: {
      marginTop: "0",
    },
    content: {
      padding: "20px",
      borderRadius: "12px",
      overFlow: "hidden",
    },
  };
  const { quickOrderFormConfig } = window.snapB2bQuickOrderFormData;
  const quantityLimitBy = quickOrderFormConfig?.setQuantityLimit; // 'by_product_variants' or 'by_product'
  const maxQuantity = quickOrderFormConfig?.maxQuantity ?? 0;
  const minQuantity = quickOrderFormConfig?.minQuantity ?? 1;
  const minValidationMessage = quickOrderFormConfig?.minValidationMessage;
  const maxValidationMessage = quickOrderFormConfig?.maxValidationMessage;

  const itemInCart = cartItems.find((item) => item.id === product.id);

  const productVariants = product.variants.nodes.map((item) => ({
    ...item,
    quantity: itemInCart?.variants.find((v) => v.id === item.id)?.quantity ?? 0,
  }));

  const [variants, setVariants] = useState(productVariants);

  const [selectedVariants, setSelectedVariants] = useState(
    itemInCart?.variants ?? [],
  );
  const currencyCode = product.priceRange.minVariantPrice.currencyCode;
  const totalAmount = selectedVariants.reduce((acc, item) => {
    return acc + item.price.amount * item.quantity;
  }, 0);

  const { translations } = useContext(QuickOrderFormContext);

  const validateCartItems = (items) => {
    const errors = [];

    if (!quickOrderFormConfig.isSetQuantityLimit) {
      return [];
    }

    if (quantityLimitBy === "by_product_variants") {
      items.forEach((element) => {
        if (element.quantity < minQuantity) {
          errors.push({
            refId: element.id,
            message: minValidationMessage?.replace("{min}", minQuantity),
          });
        } else if (maxQuantity > 0 && element.quantity > maxQuantity) {
          errors.push({
            refId: element.id,
            message: maxValidationMessage?.replace("{max}", maxQuantity),
          });
        }
      });

      return errors;
    } else {
      const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
      if (totalQuantity < minQuantity) {
        errors.push({
          message: minValidationMessage?.replace("{min}", minQuantity),
          refId: product.id,
        });
      } else if (maxQuantity > 0 && totalQuantity > maxQuantity) {
        errors.push({
          message: maxValidationMessage?.replace("{max}", maxQuantity),
          refId: product.id,
        });
      }

      return errors;
      // const isError =
      //   totalQuantity < minQuantity ||
      //   (maxQuantity > 0 && totalQuantity > maxQuantity);

      // if (isError) {
      //   return totalQuantity < minQuantity
      //     ? minValidationMessage?.replace("{min}", minQuantity)
      //     : maxValidationMessage?.replace("{max}", maxQuantity);
      // }
    }
  };

  const errorItems = validateCartItems(selectedVariants);

  return (
    <Modal
      title={
        <h3 className="sb2b--heading sb2b__tw-m-0 sb2b__tw-p-0">
          Select variant
        </h3>
      }
      centered
      open={isShow}
      loading={isLoadingVariantProductModal}
      styles={modalStyles}
      mask={true}
      width="993px"
      footer={
        <div className="sb2b__tw-flex sb2b__tw-gap-[16px] sb2b__tw-justify-end">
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
            {translations?.cancel || 'Cancel'}
          </button>

          <button
            key="submit"
            className="sb2b__btn-add-to-cart sb2b--sub-heading hover:sb2b__tw-contrast-[0.9] sb2b__tw-min-w-[100px] active:sb2b__tw-scale-[0.95] active:sb2b__tw-shadow-inner disabled:sb2b__tw-opacity-50 disabled:sb2b__tw-cursor-not-allowed sb2b__tw-cursor-pointer"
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
            {translations.confirm}
          </button>
        </div>
      }
      onOk={() => {}}
      onCancel={onCancel}
    >
      <div className="sb2b__qof-product-variant-modal-body sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-gap-[4px]  sb2b__tw-w-full sb2b__tw-overflow-hidden">
        <div className="sb2b__qof-product-variant-modal-container sb2b__tw-flex sb2b__tw-flex-row sb2b__tw-gap-[20px]">
          {/* Title Product */}
          <div className="sb2b__qof-product-variant-modal-content sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-gap-[16px] sb2b__tw-max-w-[162px]">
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
                <p className="sb2b__qof-variant-modal-product-title sb2b--text sb2b__tw-text-pretty">
                  {product.title}
                </p>
              </>
            )}
          </div>

          {/* Table List Variant Product */}
          <div className="sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-gap-[20px] sb2b__tw-w-full sb2b__tw-h-fit">
            <div className="sb2b__quick-order-form-table-list-variant-product sb2b__tw-block">
              <table className="sb2b__qof__table-list-product sb2b__tw-table sb2b__tw-m-auto sb2b__tw-w-full sb2b__tw-outline-none sb2b__tw-border-collapse sb2b__tw-bg-white sb2b__tw-z-[1]">
                <thead>
                  <tr>
                    <th>
                      <p className="sb2b--title-table">Variant</p>
                    </th>
                    {isDisplayColumn("productImage") && (
                      <th className="sb2b__td-small-hide"></th>
                    )}
                    {isDisplayColumn("stock") && (
                      <th className="sb2b__td-small-hide">
                        <p className="sb2b--title-table">Stock</p>
                      </th>
                    )}
                    {isDisplayColumn("originalPrice") && (
                      <th className="sb2b__th-variant-original-price sb2b__tw-ml-auto sb2b__tw-min-w-[145px]">
                        <p className="sb2b--title-table">Original price</p>
                      </th>
                    )}
                    {isDisplayColumn("price") && (
                      <th className="sb2b__th-variant-price">
                        <p className="sb2b--title-table">Price</p>
                      </th>
                    )}
                    <th className="sb2b__td-small-hide">
                      <p className="sb2b--title-table">Quantity</p>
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
                        translations={translations}
                        b2bPricingConfig={b2bPricingConfig}
                        moneyFormat={moneyFormat}
                        item={item}
                        key={index}
                        quantity={item.quantity}
                        onChangeQuantity={(item) => {
                          setVariants((variantItems) => {
                            return variantItems.map((e) => {
                              return e.id === item.id ? item : e;
                            });
                          });

                          if (item.quantity === 0) {
                            setSelectedVariants((variantItems) => {
                              return variantItems.filter(
                                (e) => e.id !== item.id,
                              );
                            });
                            return;
                          }

                          setSelectedVariants((variantItems) => {
                            const existItem = variantItems.find(
                              (e) => e.id === item.id,
                            );

                            if (existItem) {
                              return variantItems.map((e) => {
                                return e.id === item.id ? item : e;
                              });
                            } else {
                              return [...variantItems, item];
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
                      {translations?.removeAll || 'Remove all'}
                    </p>
                  </button>
                )}
              </div>

              <div className="sb2b__tw-flex sb2b__tw-flex-nowrap sb2b__tw-gap-[16px] sb2b__tw-items-end">
                <p className="sb2b--text">Total:</p>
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
    </Modal>
  );
}

const VariantsProduct = ({
  item,
  onChangeQuantity,
  quantity,
  moneyFormat,
  translations,
  errorMessage,
}) => {
  const { quickOrderFormConfig } = window.snapB2bQuickOrderFormData;

  const quantityLimitBy = quickOrderFormConfig?.setQuantityLimit; // 'by_product_variants' or 'by_product'
  const quantityIncrement = quickOrderFormConfig?.quantityIncrement ?? 1;

  return (
    <>
      <tr>
        {isDisplayColumn("productImage") && (
          <td data-label="Image" className="sb2b__td-product-variant-image">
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
          data-label="Variant"
          className={`sb2b__td-product-variant-name ${!isDisplayColumn("productImage") && "sb2b__td-product-variant-name-hide-td-image"} sb2b__tw-min-w-[100px]`}
        >
          <p className="sb2b--text sb2b__qof-text-line-clamp-2">{item.title}</p>
        </td>

        {isDisplayColumn("stock") && (
          <td
            data-label="Stock"
            className={`sb2b__td-product-variant-stock ${!isDisplayColumn("productImage") && "sb2b__td-product-variant-stock-hide-td-image"}`}
          >
            <p
              className={`sb2b__qof-text-wrap sb2b--text sb2b__tw-text-nowrap ${!item.availableForSale && "sb2b__tw-text-[#EC0101]"} sb2b__tw-flex sb2b__tw-flex-wrap sb2b__tw-gap-[4px]`}
            >
              <span className="sb2b__td-product-stock-label-tablets sb2b__tw-hidden">
                Stock:
              </span>
              {item.availableForSale
                ? item.quantityAvailable <= 0
                  ? "Available"
                  : item.quantityAvailable
                : translations.outOfStock}
            </p>
          </td>
        )}

        {isDisplayColumn("originalPrice") && (
          <td
            data-label="Original Price"
            className="sb2b__td-product-variant-original-price"
          >
            <p className="sb2b--text sb2b__qof-price-wrap !sb2b__tw-text-gray-500 sb2b__tw-line-through">
              {item.isB2BVariant
                ? shopifyFormatCurrency(
                    item.price.originalAmount * 100,
                    moneyFormat,
                  )
                : item.compareAtPrice &&
                  shopifyFormatCurrency(
                    item.compareAtPrice.amount * 100,
                    moneyFormat,
                  )}
            </p>
          </td>
        )}

        {isDisplayColumn("price") && (
          <td data-label="Price" className="sb2b__td-product-variant-price">
            <p className="sb2b--text sb2b__qof-price-wrap">
              {shopifyFormatCurrency(item.price.amount * 100, moneyFormat)}
            </p>
          </td>
        )}

        <td
          data-label="Quantity"
          className={`sb2b__td-product-variant-quantity ${!isDisplayColumn("productImage") && "sb2b__td-product-variant-quantity-hide-td-image"}`}
        >
          <div
            className={`sb2b__block-quantity sb2b__tw-flex sb2b__tw-items-center sb2b__tw-justify-between sb2b__tw-gap-[8px] sb2b__tw-border sb2b__tw-border-solid sb2b__tw-border-[#C2C2C2] sb2b__tw-w-full sb2b__tw-max-w-[130px] ${!item.availableForSale && "sb2b__tw-opacity-[0.3] sb2b__tw-cursor-not-allowed"}`}
          >
            <button
              className="sb2b__tw-p-[8px] sb2b__tw-inline-flex sb2b__tw-border-none sb2b__tw-outline-none sb2b__tw-bg-transparent sb2b__tw-text-[#4A4A4A] hover:sb2b__tw-text-[#004299] disabled:sb2b__tw-cursor-not-allowed"
              type="button"
              disabled={!item.availableForSale}
              onClick={() => {
                if (quantity > 0) {
                  onChangeQuantity({
                    ...item,
                    quantity: quantity - quantityIncrement,
                  });
                }
              }}
            >
              <MinusIcon />
            </button>

            <input
              className="sb2b__input-quantity sb2b--text sb2b__tw-flex !sb2b__tw-min-w-[40px] !sb2b__tw-max-w-[70px] sb2b__tw-justify-center sb2b__tw-text-center disabled:sb2b__tw-cursor-not-allowed"
              type="number"
              value={quantity}
              onChange={(e) => {
                if (/^\d+$/.test(e.target.value) && e.target.value >= 0) {
                  onChangeQuantity({
                    ...item,
                    quantity: parseInt(e.target.value),
                  });
                }
              }}
              onBlur={() => {
                const roundedQuantity = roundUpQuantity(
                  quantityIncrement,
                  quantity,
                );

                onChangeQuantity({
                  ...item,
                  quantity: roundedQuantity,
                });
              }}
              disabled={!item.availableForSale}
            />

            <button
              className="sb2b__tw-p-[8px] sb2b__tw-inline-flex sb2b__tw-border-none sb2b__tw-outline-none sb2b__tw-bg-transparent sb2b__tw-text-[#4A4A4A] hover:sb2b__tw-text-[#004299] disabled:sb2b__tw-cursor-not-allowed"
              type="button"
              onClick={() => {
                onChangeQuantity({
                  ...item,
                  quantity: quantity + quantityIncrement,
                });
              }}
              disabled={!item.availableForSale}
            >
              <PlusIcon />
            </button>
          </div>
        </td>
      </tr>

      {quantityLimitBy === "by_product_variants" && errorMessage && (
        <tr className="sb2b__tr-product-error">
          <td
            colSpan={6}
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

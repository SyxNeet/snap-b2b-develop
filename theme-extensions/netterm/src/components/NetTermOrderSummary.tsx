import React from "react";
import type { CartData } from "../types/cart";
import type { CalculatedOrder } from "../types/caculatedOrder";
import { formatMoney } from "../utils/format-money";
import { getTranslatedText } from "../utils/translation";

const NetTermOrderSummary: React.FC<{
  cart: CartData;
  calculatedDraftOrder: CalculatedOrder | null;
  moneyFormat: string;
}> = ({ cart, calculatedDraftOrder, moneyFormat }) => {
  const { items, items_subtotal_price } = cart;

  const cartLevelDiscount = cart.cart_level_discount_applications;
  const cartLevelDiscountList = cartLevelDiscount.map((discount) => {
    return {
      title: discount.title,
      value: discount.value,
    };
  });

  return (
    <div className="sb2b__netterm-order-summary-container w2-flex w2-flex-col w2-gap-[16px] w2-bg-[#F6F5F3] w2-h-full w2-rounded-[0px] w2-p-[32px]">
      {/* Product Info Section */}
      {items.map((item) => {
        const itemLevelDiscount = item.discounts;
        const productDiscounts = itemLevelDiscount.filter(
          (discount) =>
            !cartLevelDiscountList.some(
              (cartDiscount) => cartDiscount.title == discount.title,
            ),
        );
        return (
          <div className="sb2b__netterm-product-item w2-flex w2-justify-start w2-items-center w2-gap-[16px]">
            <div className="sb2b__netterm-product-image w2-w-[80px] w2-h-[80px] w2-flex-shrink-0 w2-rounded-[0px] w2-aspect-square w2-overflow-hidden">
              <img
                src={item.featured_image.url}
                alt="Product"
                className="sb2b__netterm-product-img w2-w-full w2-h-full w2-object-cover w2-object-center"
              />
            </div>

            <div className="sb2b__netterm-product-info w2-flex w2-flex-col w2-items-start w2-justify-start w2-gap-[4px]">
              <div className="sb2b__netterm-product-details w2-flex w2-flex-col w2-gap-[4px]">
                <span className="sb2b__netterm-product-title w2-text-[14px] w2-font-[550] w2-text-[#303030]">
                  {item.product_title}
                </span>
                <span className="sb2b__netterm-product-price w2-text-[14px] w2-font-[450] w2-text-[#616161]">
                  {formatMoney(item.price / 100, moneyFormat)}
                </span>
                <span className="sb2b__netterm-product-variant w2-text-[14px] w2-font-[450] w2-text-[#616161]">
                  {item.variant_title}
                </span>
              </div>

              <div className="sb2b__netterm-product-quantity w2-flex w2-flex-wrap w2-flex-col w2-gap-[4px] w2-items-start">
                <span className="sb2b__netterm-product-qty w2-text-[14px] w2-font-[450] w2-text-[#616161]">
                  Qty: {item.quantity}
                </span>
                <div className="sb2b__netterm-product-prices w2-flex w2-flex-wrap w2-gap-[4px] w2-items-center">
                  {item.original_line_price > item.final_line_price && (
                    <span className="sb2b__netterm-product-original-price w2-text-[14px] w2-text-nowrap w2-line-through w2-font-[450] w2-text-[#616161]">
                      {formatMoney(item.original_line_price / 100, moneyFormat)}
                    </span>
                  )}
                  <span className="sb2b__netterm-product-final-price w2-text-[14px] w2-text-nowrap w2-font-[450] w2-text-[#616161]">
                    {formatMoney(item.final_line_price / 100, moneyFormat)}
                  </span>
                </div>
                <span className="sb2b__netterm-product-discounts w2-text-[14px] w2-font-[450] w2-text-[#616161]">
                  {productDiscounts
                    .map((discount) => discount.title)
                    .join(", ")}
                </span>
              </div>
            </div>
          </div>
        );
      })}

      {/* Divider */}
      <span className="sb2b__netterm-divider w2-bg-[#CCCCCC] w2-w-full w2-h-[1px]"></span>

      {/* Order Summary */}
      <div className="sb2b__netterm-summary-details w2-flex w2-flex-col w2-gap-[12px]">
        <div className="sb2b__netterm-subtotal-row w2-flex w2-flex-wrap w2-justify-between w2-items-center w2-gap-[4px]">
          <span className="sb2b__netterm-subtotal-label w2-text-[14px] w2-font-[450] w2-text-[#616161]">
            {getTranslatedText('subtotal', 'Subtotal')}
          </span>
          <span className="sb2b__netterm-subtotal-value w2-text-[14px] w2-font-[450] w2-text-[#616161]">
            {formatMoney(items_subtotal_price / 100, moneyFormat)}
          </span>
        </div>

        <div className="sb2b__netterm-discounts-row w2-flex w2-flex-wrap w2-justify-between w2-items-center w2-gap-[4px]">
          <span className="sb2b__netterm-discounts-label w2-text-[14px] w2-font-[450] w2-text-[#616161]">
            {getTranslatedText('discounts', 'Discounts')}
          </span>
          <div className="sb2b__netterm-discounts-list w2-flex w2-flex-col w2-gap-[4px] w2-text-[14px] w2-font-[450] w2-text-[#616161]">
            {cartLevelDiscount.map((discount) => {
              return (
                <span
                  key={discount.title}
                  className="sb2b__netterm-discount-item"
                >
                  {discount.title} (-
                  {formatMoney(
                    discount.total_allocated_amount / 100,
                    moneyFormat,
                  )}
                  )
                </span>
              );
            })}
          </div>
        </div>

        {/* Discounts */}
        {/* <div className="sb2b__netterm-total-discount w2-flex w2-justify-between w2-items-center w2-gap-[4px]">
          <span className="w2-text-[14px] w2-font-[450] w2-text-[#616161]">
            Total discount
          </span>
          <span className="w2-text-[14px] w2-font-[450] w2-text-[#616161]">
            {cart.total_discount / 100} {currency}
          </span>
        </div> */}

        <div className="sb2b__netterm-shipping-row w2-flex w2-flex-wrap w2-justify-between w2-items-center w2-gap-[4px]">
          <span className="sb2b__netterm-shipping-label w2-text-[14px] w2-font-[450] w2-text-[#616161]">
            {getTranslatedText('shipping', 'Shipping')}
          </span>
          <span className="sb2b__netterm-shipping-value w2-text-[14px] w2-font-[450] w2-text-[#616161]">
            {calculatedDraftOrder
              ? formatMoney(
                  parseFloat(
                    calculatedDraftOrder?.shippingLine.originalPriceSet
                      .presentmentMoney.amount,
                  ),
                  moneyFormat,
                )
              :  getTranslatedText('calculatedAtNextStep', 'Calculated at next step')}
          </span>
        </div>

        <div className="sb2b__netterm-tax-row w2-flex w2-flex-wrap w2-justify-between w2-items-center w2-gap-[4px]">
          <span className="sb2b__netterm-tax-label w2-text-[14px] w2-font-[450] w2-text-[#616161]">
            {getTranslatedText('tax', 'Tax')}
          </span>
          <span className="sb2b__netterm-tax-value w2-text-[14px] w2-font-[450] w2-text-[#616161]">
            {calculatedDraftOrder
              ? formatMoney(
                  parseFloat(
                    calculatedDraftOrder?.totalTaxSet.presentmentMoney.amount,
                  ),
                  moneyFormat,
                )
              : getTranslatedText('calculatedAtNextStep', 'Calculated at next step')}
          </span>
        </div>
      </div>

      {/* Divider */}
      <span className="sb2b__netterm-divider w2-bg-[#CCCCCC] w2-w-full w2-h-[1px]"></span>

      {/* Total */}
      <div className="sb2b__netterm-total-row w2-flex w2-justify-between w2-items-center w2-gap-[4px]">
        <span className="sb2b__netterm-total-label w2-text-[15px] w2-font-[550] w2-text-[#303030]">
          {getTranslatedText('total', 'Total')}
        </span>
        <span className="sb2b__netterm-total-value w2-text-[15px] w2-font-[550] w2-text-[#303030]">
          {calculatedDraftOrder
            ? formatMoney(
                parseFloat(
                  calculatedDraftOrder?.totalPriceSet.presentmentMoney.amount,
                ),
                moneyFormat,
              )
            : formatMoney(cart.total_price / 100, moneyFormat)}
        </span>
      </div>
    </div>
  );
};

export default NetTermOrderSummary;

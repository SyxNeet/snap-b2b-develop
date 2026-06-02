import type { OrderError } from "../components/OrderLimitModal";
import { formatMoney } from "./format-money";

type CartItem = {
  product_id: number;
  product_title: string;
  variant_id: number;
  [key: string]: any; // cho phép các field khác
};

type GroupedProduct = {
  id: number;
  title: string;
  product_has_only_default_variant: boolean;
  variants: Record<string, any>[];
};

type OrderLimitSetting = {
  id: number;
  shop: string;
  name: string;
  priority: number;
  isActive: boolean;
  applyCustomerType: string;
  applyCustomerValue: Array<any>;
  excludeCustomers: boolean;
  excludeCustomerOption: string;
  excludeCustomerValue: Array<any>;
  applyProductType: string;
  applyProductValue: Array<any>;
  excludeProducts: boolean;
  excludeProductOption: string;
  excludeProductValue: Array<any>;
  limitLevel: "PER_PRODUCT" | "PER_ORDER";
  limitType:
    | "MIN_ORDER_QUANTITY"
    | "MAX_ORDER_QUANTITY"
    | "MIN_ORDER_AMOUNT"
    | "MAX_ORDER_AMOUNT";
  limitValue: string;
  warningIcon: string;
  warningMessage: string;
  backgroundColor: string;
  textColor: string;
  textSize: number;
  createdAt: string;
  updatedAt: string;
};

export function groupCartItemsByProduct(items: CartItem[]): GroupedProduct[] {
  const map = new Map<number, GroupedProduct>();

  for (const item of items) {
    const productId = item.product_id;
    const productTitle = item.product_title;
    const product_has_only_default_variant =
      item.product_has_only_default_variant;

    if (!map.has(productId)) {
      map.set(productId, {
        id: productId,
        title: productTitle,
        product_has_only_default_variant,
        variants: [],
      });
    }

    // clone object variant, bỏ product_id và product_title cho gọn
    const { product_id, product_title, ...variant } = item;

    map.get(productId)!.variants.push(variant);
  }

  return Array.from(map.values());
}

export function validateCartItem(
  product: GroupedProduct,
  orderLimitSetting: OrderLimitSetting,
  cartItems: any[],
  cart: any,
): {
  isValid: boolean;
  errors: OrderError[];
} {
  switch (orderLimitSetting.limitLevel) {
    case "PER_PRODUCT":
      switch (orderLimitSetting.limitType) {
        case "MIN_ORDER_QUANTITY": {
          // validate every variant_id with quantity >= orderLimitSetting.limitValue
          const invalidVariants = product.variants.filter(
            (variant) => variant.quantity < +orderLimitSetting.limitValue,
          );
          if (invalidVariants.length > 0) {
            if (product.product_has_only_default_variant) {
              const errors = invalidVariants.map((variant) => ({
                productName: "Product " + product.title,
                message: orderLimitSetting.warningMessage.replaceAll(
                  "{{limit_variant}}",
                  orderLimitSetting.limitValue,
                ),
                addedNumber: variant.quantity,
              }));

              return {
                isValid: false,
                errors: [
                  {
                    id: "minQty",
                    type: "MIN_QUANTITY",
                    label: "Minimum quantity not met:",
                    color: "red",
                    items: errors,
                  },
                ],
              };
            } else {
              const variantsErrors = invalidVariants.map((variant) => ({
                title: variant.variant_title,
                message: orderLimitSetting.warningMessage.replaceAll(
                  "{{limit_variant}}",
                  orderLimitSetting.limitValue,
                ),
                addedNumber: variant.quantity,
              }));

              return {
                isValid: false,
                errors: [
                  {
                    id: "minQty",
                    type: "MIN_QUANTITY",
                    label: "Minimum quantity not met:",
                    color: "red",
                    items: [
                      {
                        productName: "Product " + product.title,
                        variants: variantsErrors,
                      },
                    ],
                  },
                ],
              };
            }
          }
          break;
        }
        case "MAX_ORDER_QUANTITY": {
          const invalidVariants = product.variants.filter(
            (variant) => variant.quantity > +orderLimitSetting.limitValue,
          );
          if (invalidVariants.length > 0) {
            if (product.product_has_only_default_variant) {
              const errors = invalidVariants.map((variant) => ({
                productName: "Product " + product.title,
                message: orderLimitSetting.warningMessage.replaceAll(
                  "{{limit_variant}}",
                  orderLimitSetting.limitValue,
                ),
                addedNumber: variant.quantity,
              }));

              return {
                isValid: false,
                errors: [
                  {
                    id: "maxQty",
                    type: "MAX_QUANTITY",
                    label: "Exceeds maximum quantity:",
                    color: "red",
                    items: errors,
                  },
                ],
              };
            } else {
              const variantsErrors = invalidVariants.map((variant) => ({
                title: variant.variant_title,
                message: orderLimitSetting.warningMessage.replaceAll(
                  "{{limit_variant}}",
                  orderLimitSetting.limitValue,
                ),
                addedNumber: variant.quantity,
              }));

              return {
                isValid: false,
                errors: [
                  {
                    id: "maxQty",
                    type: "MAX_QUANTITY",
                    label: "Exceeds maximum quantity:",
                    color: "red",
                    items: [
                      {
                        productName: "Product " + product.title,
                        variants: variantsErrors,
                      },
                    ],
                  },
                ],
              };
            }
          }
          break;
        }
        case "MIN_ORDER_AMOUNT": {
          const limitValue =
            +orderLimitSetting.limitValue * +window.Shopify.currency.rate;

          const invalidVariants = product.variants.filter((variant) => {
            return +variant.original_line_price / 100 < limitValue;
          });

          if (invalidVariants.length > 0) {
            if (product.product_has_only_default_variant) {
              const errors = invalidVariants.map((variant) => ({
                productName: "Product " + product.title,
                message: orderLimitSetting.warningMessage.replaceAll(
                  "{{limit_variant}}",
                  formatMoney(limitValue, window.sb2bGlData.shop.money_format),
                ),
                addedNumber: formatMoney(
                  +variant.original_line_price / 100,
                  window.sb2bGlData.shop.money_format,
                ),
              }));

              return {
                isValid: false,
                errors: [
                  {
                    id: "minAmount",
                    type: "MIN_AMOUNT",
                    label: "Minimum order value not met:",
                    color: "red",
                    items: errors,
                  },
                ],
              };
            } else {
              const variantsErrors = invalidVariants.map((variant) => ({
                title: variant.variant_title,
                message: orderLimitSetting.warningMessage.replaceAll(
                  "{{limit_variant}}",
                  formatMoney(limitValue, window.sb2bGlData.shop.money_format),
                ),
                addedNumber: formatMoney(
                  +variant.original_line_price / 100,
                  window.sb2bGlData.shop.money_format,
                ),
              }));

              return {
                isValid: false,
                errors: [
                  {
                    id: "minAmount",
                    type: "MIN_AMOUNT",
                    label: "Minimum order value not met:",
                    color: "red",
                    items: [
                      {
                        productName: "Product " + product.title,
                        variants: variantsErrors,
                      },
                    ],
                  },
                ],
              };
            }
          }
          break;
        }
        case "MAX_ORDER_AMOUNT": {
          const limitValue =
            +orderLimitSetting.limitValue * +window.Shopify.currency.rate;

          const invalidVariants = product.variants.filter((variant) => {
            return +variant.original_line_price / 100 > limitValue;
          });

          if (invalidVariants.length > 0) {
            if (product.product_has_only_default_variant) {
              const errors = invalidVariants.map((variant) => ({
                productName: "Product " + product.title,
                message: orderLimitSetting.warningMessage.replaceAll(
                  "{{limit_variant}}",
                  formatMoney(limitValue, window.sb2bGlData.shop.money_format),
                ),
                addedNumber: formatMoney(
                  +variant.original_line_price / 100,
                  window.sb2bGlData.shop.money_format,
                ),
              }));

              return {
                isValid: false,
                errors: [
                  {
                    id: "maxAmount",
                    type: "MAX_AMOUNT",
                    label: "Exceeds maximum order value:",
                    color: "red",
                    items: errors,
                  },
                ],
              };
            } else {
              const variantsErrors = invalidVariants.map((variant) => ({
                title: variant.variant_title,
                message: orderLimitSetting.warningMessage.replaceAll(
                  "{{limit_variant}}",
                  formatMoney(limitValue, window.sb2bGlData.shop.money_format),
                ),
                addedNumber: formatMoney(
                  +variant.original_line_price / 100,
                  window.sb2bGlData.shop.money_format,
                ),
              }));

              return {
                isValid: false,
                errors: [
                  {
                    id: "maxAmount",
                    type: "MAX_AMOUNT",
                    label: "Exceeds maximum order value:",
                    color: "red",
                    items: [
                      {
                        productName: "Product " + product.title,
                        variants: variantsErrors,
                      },
                    ],
                  },
                ],
              };
            }
          }
          break;
        }
        default:
          break;
      }
      break;
    case "PER_ORDER":
      switch (orderLimitSetting.limitType) {
        case "MIN_ORDER_QUANTITY": {
          const totalQuantity = cartItems.reduce(
            (acc, item) => acc + item.quantity,
            0,
          );
          if (totalQuantity < +orderLimitSetting.limitValue) {
            return {
              isValid: false,
              errors: [
                {
                  id: "globalMinQty",
                  type: "MIN_ORDER_QUANTITY",
                  label: "Minimum order quantity not met:",
                  color: "red",
                  items: [
                    {
                      message: `You must choose at least ${orderLimitSetting.limitValue} products (You’ve added ${totalQuantity})`,
                    },
                  ],
                },
              ],
            };
          }
          break;
        }
        case "MAX_ORDER_QUANTITY": {
          const totalQuantity = cartItems.reduce(
            (acc, item) => acc + item.quantity,
            0,
          );
          if (totalQuantity > +orderLimitSetting.limitValue) {
            return {
              isValid: false,
              errors: [
                {
                  id: "globalMaxQty",
                  type: "MAX_ORDER_QUANTITY",
                  label: "Exceeds maximum order quantity:",
                  color: "red",
                  items: [
                    {
                      message: `You can only choose up to ${orderLimitSetting.limitValue} products (You’ve added ${totalQuantity})`,
                    },
                  ],
                },
              ],
            };
          }
          break;
        }
        case "MIN_ORDER_AMOUNT": {
          const totalAmount = cart.original_total_price / 100;
          const limitAmount =
            +orderLimitSetting.limitValue * +window.Shopify.currency.rate;
          if (totalAmount < limitAmount) {
            return {
              isValid: false,
              errors: [
                {
                  id: "globalMinAmount",
                  type: "MIN_ORDER_AMOUNT",
                  label: "Minimum order amount not met:",
                  color: "red",
                  items: [
                    {
                      message: `Your order amount must be greater than (or equal to) ${formatMoney(limitAmount, window.sb2bGlData.shop.money_format)} (your total: ${formatMoney(totalAmount, window.sb2bGlData.shop.money_format)})`,
                    },
                  ],
                },
              ],
            };
          }
          break;
        }
        case "MAX_ORDER_AMOUNT": {
          const totalAmount = cart.original_total_price / 100;
          const limitAmount =
            +orderLimitSetting.limitValue * +window.Shopify.currency.rate;
          if (totalAmount > limitAmount) {
            return {
              isValid: false,
              errors: [
                {
                  id: "globalMaxAmount",
                  type: "MAX_ORDER_AMOUNT",
                  label: "Exceeds maximum order amount:",
                  color: "red",
                  items: [
                    {
                      message: `Your order amount must be less than (or equal to) ${formatMoney(limitAmount, window.sb2bGlData.shop.money_format)} (your total: ${formatMoney(totalAmount, window.sb2bGlData.shop.money_format)})`,
                    },
                  ],
                },
              ],
            };
          }
          break;
        }
        default:
          break;
      }
      break;
    default:
      break;
  }

  return {
    isValid: true,
    errors: [],
  };
}

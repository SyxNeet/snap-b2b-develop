export function validateOrderLimit(
  orderLimit: any,
  quantity: number,
  variantId: string,
) {
  switch (orderLimit.limitType) {
    case "MIN_ORDER_QUANTITY": {
      return quantity >= +orderLimit.limitValue;
    }
    case "MAX_ORDER_QUANTITY": {
      return quantity <= +orderLimit.limitValue;
    }
    case "MIN_ORDER_AMOUNT": {
      const variant = (
        window as any
      ).sb2bOrderLimit.currentProduct.variants.find(
        (variant: any) => variant.id.toString() === variantId.toString(),
      );
      const variantPrice = variant?.price / 100;

      return (
        quantity * variantPrice >=
        +orderLimit.limitValue * (window as any).Shopify.currency.rate
      );
    }
    case "MAX_ORDER_AMOUNT": {
      const variantPrice =
        (window as any).sb2bOrderLimit.currentProduct.variants.find(
          (variant: any) => variant.id.toString() === variantId.toString(),
        )?.price / 100;

      return (
        quantity * variantPrice <=
        +orderLimit.limitValue * (window as any).Shopify.currency.rate
      );
    }
    default:
      return true;
  }
}

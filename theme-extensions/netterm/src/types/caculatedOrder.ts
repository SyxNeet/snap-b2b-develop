export interface CalculatedOrder {
    customer: null; // hoặc bạn có thể thay bằng kiểu Customer nếu có
    billingAddressMatchesShippingAddress: boolean;
    totalPriceSet: MoneySet;
    lineItems: LineItem[];
    totalTaxSet: MoneySet;
    totalDiscountsSet: MoneySet;
    shippingLine: ShippingLine;
    presentmentCurrencyCode: string;
  }
  
  interface MoneySet {
    presentmentMoney: Money;
    shopMoney: Money;
  }
  
  interface Money {
    amount: string;
    currencyCode: string;
  }
  
  interface LineItem {
    appliedDiscount: AppliedDiscount;
    discountedTotalSet: MoneySet;
    product: {
      id: string;
      title: string;
    };
    quantity: number;
    requiresShipping: boolean;
    sku: string;
    taxable: boolean;
    title: string;
    variantTitle: string;
    variant: {
      id: string;
    };
    weight: {
      value: number;
      unit: string;
    };
  }
  
  interface AppliedDiscount {
    amountSet: MoneySet;
    value: number;
    valueType: 'PERCENTAGE' | 'FIXED_AMOUNT' | string; // thêm các loại khác nếu cần
    description: string;
  }
  
  interface ShippingLine {
    id: string | null;
    custom: boolean;
    shippingRateHandle: string | null;
    title: string;
    originalPriceSet: MoneySet;
  }
  
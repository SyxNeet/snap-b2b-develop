export interface Merchant {
  otherSettings: OtherSettings;
}

export interface OtherSettings {
  installedThemeIds: number[];
}
export type AppSubscription = {
  id: string;
  name: string;
  test: boolean;
  status: "ACTIVE" | "CANCELLED" | "EXPIRED" | string;
  trialDays: number;
  createdAt: string; // ISO date string
  currentPeriodEnd: string; // ISO date string
  returnUrl: string;
  lineItems: AppSubscriptionLineItem[];
};

export type AppSubscriptionLineItem = {
  id: string;
  plan: {
    pricingDetails: PricingDetails;
  };
};

export type PricingDetails = {
  price: {
    amount: number;
    currencyCode: string;
  };
  interval: "EVERY_30_DAYS" | "ANNUAL" | string;
  discount: Discount | null;
};

export type Discount = {
  amount: number;
  currencyCode: string;
};

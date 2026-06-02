export interface ISubscription {
  id: string;
  shop: string;
  name: string;
  status: string;
  test: boolean;
  trialDays: number;
  currentPeriodEnd: Date | null;
  createdAt: Date;
  updatedAt: Date;
} 
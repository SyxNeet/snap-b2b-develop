export interface TaxExemptFormData {
  id?: number;
  status: boolean;
  name: string;
  priority: number;
  applyCustomers: {
    type: string[];
    tagValue: string[];
    customerValue: any[];
    segmentIds?: string[];
    excludeEnabled?: boolean;
    excludeCustomers?: any[];
  };
  config?: {
    addDiscountToExcludeTax?: boolean;
    vatApis?: string[];
    autoAddTags?: string[];
    vatExemptRequired?: boolean;
    autoExemptForValidVat?: boolean;
    euCountries?: string[];
  };
}

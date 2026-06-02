export interface TaxFormData {
  id: number;
  status: boolean;
  name: string;
  priority: string;
  applyCustomers: {
    type: string[];
    tagValue: any[];
    customerValue: any[];
  };
  applyProducts: {
    type: string[];
    productSpecific: any[];
    collectionSpecific: any[];
  };
  taxDisplay: {
    taxType: string;
    type: string;
    exclColor: string;
    incColor: string;
    exclFontSize: number;
    incFrontSize: number;
  };
  applyFor: string[];
  includeTaxInPrice?: boolean;
}

export interface CollectionData {
  id: string;
  title: string;
  tax_rate: number;
}

export interface Country {
  id: string;
  name: string;
  code: string;
  tax_rates: number;
  collectionData: CollectionData[];
}

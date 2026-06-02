export type AutoTagRule = {
  id: number;
  shop: string;
  ruleName: string;
  priority: number;
  eventStart: string;
  combination: string;
  conditions: Array<{
    type: string;
    field: string;
    value: string;
    operator: string;
  }>;
  actions: Array<{
    newTag: string;
    afterUnit: string;
    tagsInput: string;
    actionType: string;
    autoAction: string;
    afterNumber: string;
    autoSchedule: boolean;
    scheduleDate: string;
    scheduleType: string;
  }>;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type ShopifyCustomerCreatePayload = {
  id: number;
  created_at: string;
  updated_at: string;
  first_name: string;
  last_name: string;
  state: string;
  note: string;
  verified_email: boolean;
  multipass_identifier: any;
  tax_exempt: boolean;
  email: any;
  phone: any;
  currency: string;
  addresses: Array<{
    id: number;
    customer_id: number;
    first_name: string;
    last_name: string;
    company: string;
    address1: string;
    address2: string;
    city: string;
    province: string;
    country: string;
    zip: string;
    phone: string;
    name: string;
    province_code: any;
    country_code: string;
    country_name: string;
    default: boolean;
  }>;
  tax_exemptions: Array<any>;
  admin_graphql_api_id: string;
  default_address: {
    id: number;
    customer_id: number;
    first_name: string;
    last_name: string;
    company: string;
    address1: string;
    address2: string;
    city: string;
    province: string;
    country: string;
    zip: string;
    phone: string;
    name: string;
    province_code: any;
    country_code: string;
    country_name: string;
    default: boolean;
  };
};

export type ShopifyOrderCreatePayload = {
  id: number;
  admin_graphql_api_id: string;
  app_id: number;
  browser_ip: string;
  buyer_accepts_marketing: boolean;
  ca_ncel_reason: any;
  cancelled_at: any;
  cart_token: string;
  checkout_id: number;
  checkout_token: string;
  client_details: {
    accept_language: string;
    browser_height: any;
    browser_ip: string;
    browser_width: any;
    session_hash: any;
    user_agent: string;
  };
  closed_at: any;
  company: any;
  confirmation_number: string;
  confirmed: boolean;
  contact_email: string;
  created_at: string;
  currency: string;
  current_shipping_price_set: {
    shop_money: {
      amount: string;
      currency_code: string;
    };
    presentment_money: {
      amount: string;
      currency_code: string;
    };
  };
  current_subtotal_price: string;
  current_subtotal_price_set: {
    shop_money: {
      amount: string;
      currency_code: string;
    };
    presentment_money: {
      amount: string;
      currency_code: string;
    };
  };
  current_total_additional_fees_set: any;
  current_total_discounts: string;
  current_total_discounts_set: {
    shop_money: {
      amount: string;
      currency_code: string;
    };
    presentment_money: {
      amount: string;
      currency_code: string;
    };
  };
  current_total_duties_set: any;
  current_total_price: string;
  current_total_price_set: {
    shop_money: {
      amount: string;
      currency_code: string;
    };
    presentment_money: {
      amount: string;
      currency_code: string;
    };
  };
  current_total_tax: string;
  current_total_tax_set: {
    shop_money: {
      amount: string;
      currency_code: string;
    };
    presentment_money: {
      amount: string;
      currency_code: string;
    };
  };
  customer_locale: string;
  device_id: any;
  discount_codes: Array<any>;
  duties_included: boolean;
  email: string;
  estimated_taxes: boolean;
  financial_status: string;
  fulfillment_status: any;
  landing_site: string;
  landing_site_ref: any;
  location_id: any;
  merchant_business_entity_id: string;
  merchant_of_record_app_id: any;
  name: string;
  note: any;
  note_attributes: Array<any>;
  number: number;
  order_number: number;
  order_status_url: string;
  original_total_additional_fees_set: any;
  original_total_duties_set: any;
  payment_gateway_names: Array<string>;
  phone: any;
  po_number: any;
  presentment_currency: string;
  processed_at: string;
  reference: any;
  referring_site: string;
  source_identifier: any;
  source_name: string;
  source_url: any;
  subtotal_price: string;
  subtotal_price_set: {
    shop_money: {
      amount: string;
      currency_code: string;
    };
    presentment_money: {
      amount: string;
      currency_code: string;
    };
  };
  tags: string;
  tax_exempt: boolean;
  tax_lines: Array<any>;
  taxes_included: boolean;
  test: boolean;
  token: string;
  total_cash_rounding_payment_adjustment_set: {
    shop_money: {
      amount: string;
      currency_code: string;
    };
    presentment_money: {
      amount: string;
      currency_code: string;
    };
  };
  total_cash_rounding_refund_adjustment_set: {
    shop_money: {
      amount: string;
      currency_code: string;
    };
    presentment_money: {
      amount: string;
      currency_code: string;
    };
  };
  total_discounts: string;
  total_discounts_set: {
    shop_money: {
      amount: string;
      currency_code: string;
    };
    presentment_money: {
      amount: string;
      currency_code: string;
    };
  };
  total_line_items_price: string;
  total_line_items_price_set: {
    shop_money: {
      amount: string;
      currency_code: string;
    };
    presentment_money: {
      amount: string;
      currency_code: string;
    };
  };
  total_outstanding: string;
  total_price: string;
  total_price_set: {
    shop_money: {
      amount: string;
      currency_code: string;
    };
    presentment_money: {
      amount: string;
      currency_code: string;
    };
  };
  total_shipping_price_set: {
    shop_money: {
      amount: string;
      currency_code: string;
    };
    presentment_money: {
      amount: string;
      currency_code: string;
    };
  };
  total_tax: string;
  total_tax_set: {
    shop_money: {
      amount: string;
      currency_code: string;
    };
    presentment_money: {
      amount: string;
      currency_code: string;
    };
  };
  total_tip_received: string;
  total_weight: number;
  updated_at: string;
  user_id: any;
  billing_address: {
    first_name: string;
    address1: string;
    phone: any;
    city: string;
    zip: any;
    province: any;
    country: string;
    last_name: string;
    address2: any;
    company: any;
    latitude: number;
    longitude: number;
    name: string;
    country_code: string;
    province_code: any;
  };
  customer: {
    id: number;
    created_at: string;
    updated_at: string;
    first_name: string;
    last_name: string;
    state: string;
    note: string;
    verified_email: boolean;
    multipass_identifier: any;
    tax_exempt: boolean;
    email: string;
    phone: any;
    currency: string;
    tax_exemptions: Array<any>;
    admin_graphql_api_id: string;
    default_address: {
      id: number;
      customer_id: number;
      first_name: string;
      last_name: string;
      company: any;
      address1: string;
      address2: any;
      city: string;
      province: any;
      country: string;
      zip: any;
      phone: any;
      name: string;
      province_code: any;
      country_code: string;
      country_name: string;
      default: boolean;
    };
  };
  discount_applications: Array<any>;
  fulfillments: Array<any>;
  line_items: Array<{
    id: number;
    admin_graphql_api_id: string;
    attributed_staffs: Array<any>;
    current_quantity: number;
    fulfillable_quantity: number;
    fulfillment_service: string;
    fulfillment_status: any;
    gift_card: boolean;
    grams: number;
    name: string;
    price: string;
    price_set: {
      shop_money: {
        amount: string;
        currency_code: string;
      };
      presentment_money: {
        amount: string;
        currency_code: string;
      };
    };
    product_exists: boolean;
    product_id: number;
    properties: Array<any>;
    quantity: number;
    requires_shipping: boolean;
    sales_line_item_group_id: any;
    sku: string;
    taxable: boolean;
    title: string;
    total_discount: string;
    total_discount_set: {
      shop_money: {
        amount: string;
        currency_code: string;
      };
      presentment_money: {
        amount: string;
        currency_code: string;
      };
    };
    variant_id: number;
    variant_inventory_management: any;
    variant_title: any;
    vendor: string;
    tax_lines: Array<any>;
    duties: Array<any>;
    discount_allocations: Array<any>;
  }>;
  payment_terms: any;
  refunds: Array<any>;
  shipping_address: {
    first_name: string;
    address1: string;
    phone: any;
    city: string;
    zip: any;
    province: any;
    country: string;
    last_name: string;
    address2: any;
    company: any;
    latitude: number;
    longitude: number;
    name: string;
    country_code: string;
    province_code: any;
  };
  shipping_lines: Array<{
    id: number;
    carrier_identifier: any;
    code: string;
    current_discounted_price_set: {
      shop_money: {
        amount: string;
        currency_code: string;
      };
      presentment_money: {
        amount: string;
        currency_code: string;
      };
    };
    discounted_price: string;
    discounted_price_set: {
      shop_money: {
        amount: string;
        currency_code: string;
      };
      presentment_money: {
        amount: string;
        currency_code: string;
      };
    };
    is_removed: boolean;
    phone: any;
    price: string;
    price_set: {
      shop_money: {
        amount: string;
        currency_code: string;
      };
      presentment_money: {
        amount: string;
        currency_code: string;
      };
    };
    requested_fulfillment_service_id: any;
    source: string;
    title: string;
    tax_lines: Array<any>;
    discount_allocations: Array<any>;
  }>;
  returns: Array<any>;
};

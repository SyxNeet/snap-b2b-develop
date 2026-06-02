export interface CartData {
  token: string;
  note: string;
  attributes: {
    snap_b2b_data: string; // JSON string, nên bạn có thể tạo thêm type nếu muốn parse
    reward: string;
    addons: string; // JSON string
    author: string;
    marketId: string;
    cartId: string;
  };
  original_total_price: number;
  total_price: number;
  total_discount: number;
  total_weight: number;
  item_count: number;
  items: Item[];
  requires_shipping: boolean;
  currency: string;
  items_subtotal_price: number;
  cart_level_discount_applications: CartLevelDiscount[];
  discount_codes: any[]; // empty array, nếu có thể chứa object thì cần định nghĩa thêm
}

export interface Item {
  id: number;
  properties: Record<string, any>;
  quantity: number;
  variant_id: number;
  key: string;
  title: string;
  price: number;
  original_price: number;
  presentment_price: number;
  discounted_price: number;
  line_price: number;
  original_line_price: number;
  total_discount: number;
  discounts: Discount[];
  sku: string;
  grams: number;
  vendor: string;
  taxable: boolean;
  product_id: number;
  product_has_only_default_variant: boolean;
  gift_card: boolean;
  final_price: number;
  final_line_price: number;
  url: string;
  featured_image: {
    aspect_ratio: number;
    alt: string;
    height: number;
    url: string;
    width: number;
  };
  image: string;
  handle: string;
  requires_shipping: boolean;
  product_type: string;
  product_title: string;
  product_description: string;
  variant_title: string;
  variant_options: string[];
  options_with_values: {
    name: string;
    value: string;
  }[];
  line_level_discount_allocations: LineLevelDiscountAllocation[];
  line_level_total_discount: number;
  quantity_rule: {
    min: number;
    max: number | null;
    increment: number;
  };
  has_components: boolean;
}

export interface Discount {
  amount: number;
  title: string;
}

export interface LineLevelDiscountAllocation {
  amount: number;
  discount_application: DiscountApplication;
}

export interface DiscountApplication {
  type: string;
  key: string;
  title: string;
  description: string | null;
  value: string;
  created_at: string;
  value_type: string;
  allocation_method: string;
  target_selection: string;
  target_type: string;
  total_allocated_amount: number;
}

export interface CartLevelDiscount {
  type: string;
  key: string;
  title: string;
  description: string | null;
  value: string;
  created_at: string;
  value_type: string;
  allocation_method: string;
  target_selection: string;
  target_type: string;
  total_allocated_amount: number;
}

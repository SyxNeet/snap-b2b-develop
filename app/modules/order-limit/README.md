# Order Limit Module

This module provides a comprehensive Order Limit management system for the B2B application, allowing merchants to set minimum/maximum quantity and value constraints on orders.

## Features

### Form Validation
- Built with **zod** schema validation
- **react-hook-form** for form state management
- Type-safe form data with TypeScript

### UI Components (Shopify Polaris)
1. **General Settings**
   - Name field
   - Priority (0-99, where 0 is highest priority)

2. **Applies to Customers**
   - All customers
   - Logged-in customers
   - Specific customers (with customer picker)
   - Customer tags (autocomplete)
   - Customer segments (browse modal)
   - Exclude customers options

3. **Applies to Products**
   - All products
   - Specific products (resource picker)
   - Specific collection (collection picker)
   - Exclude products options

4. **Limit Order Settings**
   - Level options:
     - Per variant
     - Per product
     - Per order
   - Type options:
     - Minimum Order Quantity
     - Maximum Order Quantity
     - Minimum Order Value
     - Maximum Order Value

5. **Campaign Status Card**
   - Active/Inactive toggle
   - Product preview with quantity validation message

### File Structure

```
app/modules/order-limit/
├── schemas/
│   └── order-limit.schema.ts       # Zod validation schema and types
└── README.md                       # This file

app/components/Order/OrderLimitForm/
├── GeneralSettings.tsx             # Name and priority fields
├── AppliesCustomers.tsx            # Customer selection logic
├── AppliesProducts.tsx             # Product selection logic
├── LimitOrderSettings.tsx          # Limit configuration
├── CampaignStatusCard.tsx          # Status toggle and preview
└── index.tsx                       # Component exports

app/routes/
└── app.order_.order-limit.$id.tsx  # Main route with tabs and form provider
```

## Usage

Navigate to `/app/order/order-limit/new` to create a new order limit or `/app/order/order-limit/:id` to edit an existing one.

The form includes:
- Two tabs: "Order Limit settings" and "Advanced settings"
- Real-time form validation
- Integration with existing customer/product selection components
- Responsive layout with sticky preview card

## Development Notes

### TODO Items
1. Implement database persistence (currently using placeholder)
2. Add Advanced settings tab functionality
3. Connect to backend API for saving/loading order limits
4. Add list view for managing multiple order limits
5. Implement order validation logic in checkout flow

### Form Data Type

```typescript
type OrderLimitFormData = {
  name: string;
  priority: number;
  isActive: boolean;
  applyCustomerType: "ALL_CUSTOMERS" | "LOGGED_IN_CUSTOMERS" | "SPECIFIC_CUSTOMERS" | "CUSTOMER_TAGS" | "CUSTOMER_SEGMENTS";
  applyCustomerValue?: any;
  excludeCustomers: boolean;
  excludeSpecificCustomers?: any[];
  excludeCustomerTags?: string[];
  applyProductType: "ALL_PRODUCTS" | "SPECIFIC_PRODUCTS" | "SPECIFIC_COLLECTION";
  applyProductValue?: any;
  excludeProducts: boolean;
  excludeSpecificProducts?: any[];
  excludeSpecificCollections?: any[];
  limitLevel: "PER_VARIANT" | "PER_PRODUCT" | "PER_ORDER";
  limitType: "MINIMUM_ORDER_QUANTITY" | "MAXIMUM_ORDER_QUANTITY" | "MINIMUM_ORDER_VALUE" | "MAXIMUM_ORDER_VALUE";
  minimumValue?: number;
  maximumValue?: number;
}
```

## Dependencies

- `@shopify/polaris` - UI components
- `react-hook-form` - Form state management
- `zod` - Schema validation
- `@hookform/resolvers` - Zod resolver for react-hook-form
- Existing common components: `SelectSpecificCustomer`, `SelectCustomerTags`, `SelectCustomerSegment`, `SelectSpecificProduct`, `SelectSpecificCollection`


import { z } from "zod";

// Define the schema for Order Limit form validation
export const orderLimitSchema = z
  .object({
    // General settings
    name: z.string().trim().min(1, "Cannot leave blank"),
    priority: z.number().min(0).max(99).nullable(),
    isActive: z.boolean(),

    // Applies to Customers
    applyCustomerType: z.enum([
      "ALL_CUSTOMERS",
      "LOGGED_IN_CUSTOMERS",
      "SPECIFIC_CUSTOMERS",
      "CUSTOMER_TAGS",
      "CUSTOMER_SEGMENTS",
    ]),
    applyCustomerValue: z.array(z.any()).optional(),

    // Exclude customers
    excludeCustomers: z.boolean(),
    excludeCustomerOption: z.enum(["SPECIFIC_CUSTOMERS", "CUSTOMER_TAGS"]),
    excludeCustomerValue: z.array(z.any()),

    // Applies to Products
    applyProductType: z.enum([
      "ALL_PRODUCTS",
      "SPECIFIC_PRODUCTS",
      "SPECIFIC_COLLECTIONS",
    ]),
    applyProductValue: z.any().optional(),

    // Exclude products
    excludeProducts: z.boolean(),
    excludeProductOption: z.enum(["SPECIFIC_PRODUCTS", "SPECIFIC_COLLECTIONS"]),
    excludeProductValue: z.array(z.any()).optional(),

    // Limit Order settings
    limitLevel: z.enum(["PER_PRODUCT", "PER_ORDER"]),
    limitType: z.enum([
      "MIN_ORDER_QUANTITY",
      "MAX_ORDER_QUANTITY",
      "MIN_ORDER_AMOUNT",
      "MAX_ORDER_AMOUNT",
    ]),
    limitValue: z.string(),

    // Advanced settings
    warningIcon: z.string().optional(),
    warningMessage: z.string().trim().min(1, "Cannot leave blank"),
    backgroundColor: z.string().optional(),
    textColor: z.string().optional(),
    textSize: z.number().optional(),
    previewProduct: z.any().optional(),
  })
  .superRefine((data, ctx) => {
    // Validate applyCustomerValue when specific customer types are selected
    if (
      ["SPECIFIC_CUSTOMERS", "CUSTOMER_TAGS", "CUSTOMER_SEGMENTS"].includes(
        data.applyCustomerType,
      )
    ) {
      const isValid =
        data.applyCustomerValue &&
        Array.isArray(data.applyCustomerValue) &&
        data.applyCustomerValue.length > 0;

      if (!isValid) {
        let message = "";
        switch (data.applyCustomerType) {
          case "SPECIFIC_CUSTOMERS":
            message = "Please select at least one customer";
            break;
          case "CUSTOMER_TAGS":
            message = "Please select at least one tag";
            break;
          case "CUSTOMER_SEGMENTS":
            message = "Please select at least one segment";
            break;
        }
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message,
          path: ["applyCustomerValue"],
        });
      }
    }

    // Validate excludeCustomerValue when excludeCustomers is enabled
    if (
      data.excludeCustomers &&
      (data.applyCustomerType === "ALL_CUSTOMERS" ||
        data.applyCustomerType === "LOGGED_IN_CUSTOMERS")
    ) {
      const isValid =
        data.excludeCustomerValue &&
        Array.isArray(data.excludeCustomerValue) &&
        data.excludeCustomerValue.length > 0;

      if (!isValid) {
        let message = "";
        switch (data.excludeCustomerOption) {
          case "SPECIFIC_CUSTOMERS":
            message = "Please select at least one customer";
            break;
          case "CUSTOMER_TAGS":
            message = "Please select at least one tag";
            break;
        }
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message,
          path: ["excludeCustomerValue"],
        });
      }
    }

    // Validate applyProductValue when specific product types are selected
    if (
      ["SPECIFIC_PRODUCTS", "SPECIFIC_COLLECTIONS"].includes(
        data.applyProductType,
      ) &&
      data.limitLevel === "PER_PRODUCT"
    ) {
      let isValid = false;
      if (Array.isArray(data.applyProductValue)) {
        isValid = data.applyProductValue.length > 0;
      } else {
        isValid =
          data.applyProductValue !== null &&
          data.applyProductValue !== undefined;
      }

      if (!isValid) {
        let message = "";
        switch (data.applyProductType) {
          case "SPECIFIC_PRODUCTS":
            message = "Please select at least one product";
            break;
          case "SPECIFIC_COLLECTIONS":
            message = "Please select at least one collection";
            break;
        }
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message,
          path: ["applyProductValue"],
        });
      }
    }

    // Validate excludeProductValue when excludeProducts is enabled
    if (
      data.excludeProducts &&
      data.limitLevel === "PER_PRODUCT" &&
      data.applyProductType === "ALL_PRODUCTS"
    ) {
      const isValid =
        data.excludeProductValue &&
        Array.isArray(data.excludeProductValue) &&
        data.excludeProductValue.length > 0;

      if (!isValid) {
        let message = "";
        switch (data.excludeProductOption) {
          case "SPECIFIC_PRODUCTS":
            message = "Please select at least one product";
            break;
          case "SPECIFIC_COLLECTIONS":
            message = "Please select at least one collection";
            break;
        }
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message,
          path: ["excludeProductValue"],
        });
      }
    }

    // Validate priority
    if (data.priority === null || data.priority === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Cannot leave blank",
        path: ["priority"],
      });
    } else if (data.priority < 0 || data.priority > 99) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Priority must be between 0 and 99",
        path: ["priority"],
      });
    }

    // Validate limitValue
    if (
      data.limitValue === null ||
      data.limitValue === undefined ||
      data.limitValue === ""
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Cannot leave blank",
        path: ["limitValue"],
      });
    } else if (Number(data.limitValue) <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Limit value must be greater than 0",
        path: ["limitValue"],
      });
    }
  });

export type OrderLimitFormData = z.infer<typeof orderLimitSchema>;

export const defaultOrderLimitValues: OrderLimitFormData = {
  name: "",
  priority: null,
  isActive: true,
  applyCustomerType: "ALL_CUSTOMERS",
  applyProductType: "ALL_PRODUCTS",
  excludeCustomers: false,
  excludeCustomerOption: "SPECIFIC_CUSTOMERS",
  excludeCustomerValue: [],
  excludeProductOption: "SPECIFIC_PRODUCTS",
  excludeProductValue: [],
  excludeProducts: false,
  limitLevel: "PER_PRODUCT",
  limitType: "MIN_ORDER_QUANTITY",
  limitValue: "5",
  warningIcon: "simple-line-icons:info",
  warningMessage:
    "You must choose at least {{limit_variant}} products for this item",
  backgroundColor: "#FFF8DB",
  textColor: "#8E1F0B",
  textSize: 12,
  applyCustomerValue: [],
  applyProductValue: [],
  previewProduct: null,
};

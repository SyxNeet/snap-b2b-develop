import { z } from "zod";

// Enum definitions
export const DiscountTypeEnum = z.enum(["percentage", "fixed_amount"]);

// Discount range schema
export const DiscountRangeSchema = z
  .object({
    quantityFrom: z.preprocess(
      (v) => (typeof v === "string" ? Number(v) : v),
      z
        .number({ required_error: "Quantity from is required" })
        .int("Must be an integer")
        .min(1, "Must be at least 1"),
    ),
    quantityTo: z.preprocess(
      (v) => (typeof v === "string" ? Number(v) : v),
      z
        .number({ required_error: "Quantity to is required" })
        .int("Must be an integer")
        .min(1, "Must be at least 1"),
    ),
    discountType: DiscountTypeEnum,
    value: z.preprocess(
      (v) => (typeof v === "string" ? Number(v) : v),
      z
        .number({ required_error: "Discount value is required" })
        .positive("Must be greater than 0"),
    ),
  })
  .superRefine((data, ctx) => {
    // Ensure range is valid
    if (data.quantityTo < data.quantityFrom) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["quantityTo"],
        message: "Quantity to must be greater than or equal to quantity from",
      });
    }

    // Validate discount value according to type
    if (data.discountType === "percentage" && data.value > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["value"],
        message: "Percentage cannot exceed 100",
      });
    }
  });

// Applies to customers
export const AppliesToCustomersSchema = z.object({
  type: z.enum(["all", "logged-in"]),
});

// Exclude customers (conditional structure)
export const ExcludeCustomersSchema = z.object({
  type: z.enum(["specific", "segments", "tags"]),
  specificCustomers: z.array(z.object({ id: z.string() })).optional(),
  customerSegments: z.array(z.object({ id: z.string() })).optional(),
  customerTags: z.array(z.string()).optional(),
});

// Applies to products
export const AppliesToProductsSchema = z.object({
  type: z.enum(["all", "specific", "collections"]),
  specificProducts: z.array(z.object({ id: z.string() })).optional(),
  specificCollections: z.array(z.object({ id: z.string() })).optional(),
});

// Inferred types
export type DiscountRange = z.infer<typeof DiscountRangeSchema>;
export type AppliesToCustomers = z.infer<typeof AppliesToCustomersSchema>;
export type ExcludeCustomers = z.infer<typeof ExcludeCustomersSchema>;
export type AppliesToProducts = z.infer<typeof AppliesToProductsSchema>;

// =====================
// Form-specific schema (matches current UI field names)
// =====================

const FormDiscountTypeEnum = z.enum(["percentage", "fixed"]);

export const FormDiscountRangeSchema = z
  .object({
    quantityFrom: z
      .string()
      .min(1, "Cannot be empty")
      .refine((v) => /^\d+$/.test(v) && parseInt(v, 10) >= 1, {
        message: "Must be integer >= 1",
      }),
    quantityTo: z.string().optional(),
    discountType: FormDiscountTypeEnum,
    value: z
      .string()
      .min(1, "Cannot be empty")
      .refine((v) => /^(?:\d+|\d*\.\d+)$/.test(v) && parseFloat(v) >= 0, {
        message: "Must be a positive number",
      }),
  })
  .superRefine((data, ctx) => {
    // Note: per-range validation for quantityTo is handled at the form level

    if (data.discountType === "percentage") {
      const percentageValue = parseFloat(data.value);
      if (percentageValue < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["value"],
          message: "Percentage cannot be negative",
        });
      } else if (percentageValue > 100) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["value"],
          message: "Percentage cannot exceed 100",
        });
      }
    }
  });

export const QuantityBreakFormSchema = z
  .object({
    discountName: z.string().trim().nonempty("Cannot leave blank"),
    message: z.string().trim().nonempty("Cannot leave blank").default(""),
    description: z.string().optional().default(""),
    priority: z
      .number({
        required_error: "Cannot leave blank",
      })
      .min(0)
      .nullable(),
    startDateTime: z.string().min(1, "Start date is required"),
    endDateTime: z.string().default("").nullable(),
    setEndDate: z.boolean().default(false),

    appliesTo: z.enum([
      "all-customers",
      "logged-in-customers",
      "specific-customers",
      "customer-segments",
      "customer-tags",
    ]),

    isExcludeCustomers: z.boolean().default(false),
    excludeCustomerOption: z
      .enum(["specific-customers", "customer-tags"])
      .nullable(),
    excludeCustomersValue: z.array(z.any()).default([]),
    excludeCustomerTagsValue: z.array(z.any()).default([]),

    specificCustomers: z.array(z.any()).default([]),
    customerSegments: z.array(z.any()).default([]),
    customerTags: z.array(z.any()).default([]),

    productTarget: z.enum([
      "all-products",
      "specific-products",
      "specific-collections",
    ]),
    specificProducts: z.array(z.any()).default([]),
    specificCollections: z.array(z.any()).default([]),
    isExcludeProducts: z.boolean().default(false),
    excludeProductOption: z
      .enum(["specific-products", "specific-collections", "all-products"])
      .nullable(),
    excludeProductsValue: z.array(z.any()).default([]),

    discountRanges: z
      .array(FormDiscountRangeSchema)
      .min(1, "Add at least one discount range"),
    isSetQuantityTo: z.boolean().default(false),

    combinations: z.object({
      productDiscounts: z.boolean(),
      orderDiscounts: z.boolean(),
      shippingDiscounts: z.boolean(),
    }),

    // Table settings
    tableStyle: z.string().default("full-range-discounts"),
    showAddToCart: z.boolean().default(false),
    headerBackgroundColor: z.string().default("#303030"),
    headerTextColor: z.string().default("#ffffff"),
    headerTextAlign: z.enum(["left", "center", "right"]).default("center"),
    headerTextSize: z.number().default(16),
    tableBackgroundColor: z.string().default("#ffffff"),
    tableTextColor: z.string().default("#303030"),
    tableHoverBackgroundColor: z.string().default("#f5f5f5"),
    tableHoverTextColor: z.string().default("#303030"),
    borderRadius: z.number().default(0),
    borderWidth: z.number().default(1),
    borderColor: z.string().default("#e1e1e1"),
    borderStyle: z
      .enum(["none", "solid", "dotted", "dashed", "double"])
      .default("solid"),
  })
  .superRefine((data, ctx) => {
    // Per-range requirement: quantityTo is required only when isSetQuantityTo is true
    if (data.isSetQuantityTo) {
      data.discountRanges.forEach((r, idx) => {
        if (r.quantityTo === undefined || r.quantityTo === "") {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["discountRanges", idx, "quantityTo"],
            message: "Cannot leave blank",
          });
          return;
        }
        const from = parseInt(r.quantityFrom, 10);
        const to = parseInt(r.quantityTo, 10);
        if (Number.isNaN(to) || to < 1) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["discountRanges", idx, "quantityTo"],
            message: "Must be integer >= 1",
          });
        } else if (to <= from) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["discountRanges", idx, "quantityTo"],
            message: "Quantity to must be greater than quantity from",
          });
        }
      });
    }

    // Conditional customer selections
    if (
      data.appliesTo === "specific-customers" &&
      data.specificCustomers.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["specificCustomers"],
        message: "Please select at least one customer",
      });
    }
    if (
      data.appliesTo === "customer-segments" &&
      data.customerSegments.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customerSegments"],
        message: "Please select at least one segment",
      });
    }
    if (data.appliesTo === "customer-tags" && data.customerTags.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customerTags"],
        message: "Please select at least one tag",
      });
    }

    // Exclude customers validation
    if (data.isExcludeCustomers) {
      if (!data.excludeCustomerOption) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["excludeCustomerOption"],
          message: "Please choose an exclude option",
        });
      } else if (
        data.excludeCustomerOption === "specific-customers" &&
        data.excludeCustomersValue.length === 0
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["excludeCustomersValue"],
          message: "Please select at least one customer to exclude",
        });
      } else if (
        data.excludeCustomerOption === "customer-tags" &&
        data.excludeCustomerTagsValue.length === 0
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["excludeCustomerTagsValue"],
          message: "Please select at least one tag to exclude",
        });
      }
    }

    if (data.isExcludeProducts) {
      if (!data.excludeProductOption) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["excludeProductOption"],
          message: "Please choose an exclude option",
        });
      } else {
        if (data.excludeProductsValue.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["excludeProductsValue"],
            message:
              data.excludeProductOption === "specific-products"
                ? "Please select at least one product to exclude"
                : "Please select at least one collection to exclude",
          });
        }
      }
    }

    // Conditional product selections
    if (
      data.productTarget === "specific-products" &&
      data.specificProducts.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["specificProducts"],
        message: "Please select at least one product",
      });
    }
    if (
      data.productTarget === "specific-collections" &&
      data.specificCollections.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["specificCollections"],
        message: "Please select at least one collection",
      });
    }

    // Range sequencing/overlap validation depends on isSetQuantityTo
    if (data.isSetQuantityTo) {
      // Enforce sequential ranges in entered order: next.from > prev.to
      for (let i = 0; i < data.discountRanges.length - 1; i++) {
        const prevTo = parseInt(
          data.discountRanges[i].quantityTo as string,
          10,
        );
        const nextFrom = parseInt(data.discountRanges[i + 1].quantityFrom, 10);
        if (!Number.isNaN(prevTo) && !Number.isNaN(nextFrom)) {
          if (nextFrom <= prevTo) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["discountRanges", i + 1, "quantityFrom"],
              message: `Must be greater than ${prevTo}`,
            });
          }
        }
      }
    } else {
      // When quantityTo is not set, enforce strictly increasing starts in entered order: next.from > prev.from
      for (let i = 0; i < data.discountRanges.length - 1; i++) {
        const currentFrom = parseInt(data.discountRanges[i].quantityFrom, 10);
        const nextFrom = parseInt(data.discountRanges[i + 1].quantityFrom, 10);
        if (!Number.isNaN(currentFrom) && !Number.isNaN(nextFrom)) {
          if (nextFrom <= currentFrom) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["discountRanges", i + 1, "quantityFrom"],
              message: `Must be greater than ${currentFrom}`,
            });
          }
        }
      }
    }
  });

export type QuantityBreakFormValues = z.infer<typeof QuantityBreakFormSchema>;

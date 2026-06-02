import { z } from "zod";

const applyCustomerOptionsEnum = z.enum([
  "LOGGED_IN_CUSTOMERS",
  "SPECIFIC_CUSTOMERS",
  "CUSTOMER_TAGS",
]);

const applyProductOptionEnum = z.enum([
  "ALL_PRODUCTS",
  "SPECIFIC_PRODUCTS",
  "SPECIFIC_COLLECTIONS",
]);

const conditionTypeEnum = z.enum([
  "MIN_ORDER_AMOUNT",
  "MAX_ORDER_AMOUNT",
  "MIN_ORDER_QUANTITY",
  "MAX_ORDER_QUANTITY",
]);

const applyNetTermWithinEnum = z.enum([
  "DUE_ON_RECEIPT",
  "DUE_ON_FULFILLMENT",
  "WITHIN_7_DAYS",
  "WITHIN_15_DAYS",
  "WITHIN_30_DAYS",
  "WITHIN_60_DAYS",
  "WITHIN_90_DAYS",
  "DUE_ON_SPECIFIC_DAY_OF_MONTH",
  "CUSTOM",
]);

const customerConditionSchema = z.discriminatedUnion("applyCustomerOptions", [
  z.object({
    applyCustomerOptions: z.literal(
      applyCustomerOptionsEnum.Enum.LOGGED_IN_CUSTOMERS,
    ),
    applyCustomerValue: z.null(),
  }),
  z.object({
    applyCustomerOptions: z.literal(
      applyCustomerOptionsEnum.Enum.SPECIFIC_CUSTOMERS,
    ),
    applyCustomerValue: z
      .array(
        z.object({
          id: z.string(),
          displayName: z.string(),
          defaultEmailAddress: z.object({
            emailAddress: z.string(),
          }),
        }),
        {
          message: "Please select at least one customer",
        },
      )
      .nonempty("Please select at least one customer"),
  }),
  z.object({
    applyCustomerOptions: z.literal(
      applyCustomerOptionsEnum.Enum.CUSTOMER_TAGS,
    ),
    applyCustomerValue: z
      .array(z.string(), {
        message: "Please select at least one tag",
      })
      .nonempty("Please select at least one tag"),
  }),
]);

const productConditionSchema = z.discriminatedUnion("applyProductOption", [
  z.object({
    applyProductOption: z.literal(applyProductOptionEnum.Enum.ALL_PRODUCTS),
    applyProductValue: z.null(),
  }),
  z.object({
    applyProductOption: z.literal(
      applyProductOptionEnum.Enum.SPECIFIC_PRODUCTS,
    ),
    applyProductValue: z
      .array(
        z.object({
          id: z.string(),
          title: z.string(),
          imageUrl: z.string().optional(),
        }),
        {
          message: "Please select at least one product",
        },
      )
      .nonempty("Please select at least one product"),
  }),
  z.object({
    applyProductOption: z.literal(
      applyProductOptionEnum.Enum.SPECIFIC_COLLECTIONS,
    ),
    applyProductValue: z
      .array(
        z.object({
          id: z.string(),
          title: z.string(),
          imageUrl: z.string().optional(),
        }),
        {
          message: "Please select at least one collection",
        },
      )
      .nonempty("Please select at least one collection"),
  }),
]);

const applyNetTermWithinConditionSchema = z.discriminatedUnion(
  "applyNetTermWithinOption",
  [
    z.object({
      applyNetTermWithinOption: z.literal(
        applyNetTermWithinEnum.Enum.DUE_ON_RECEIPT,
      ),
      applyNetTermWithinValue: z.null(),
    }),
    z.object({
      applyNetTermWithinOption: z.literal(
        applyNetTermWithinEnum.Enum.DUE_ON_FULFILLMENT,
      ),
      applyNetTermWithinValue: z.null(),
    }),
    z.object({
      applyNetTermWithinOption: z.literal(
        applyNetTermWithinEnum.Enum.WITHIN_7_DAYS,
      ),
      applyNetTermWithinValue: z.null(),
    }),
    z.object({
      applyNetTermWithinOption: z.literal(
        applyNetTermWithinEnum.Enum.WITHIN_15_DAYS,
      ),
      applyNetTermWithinValue: z.null(),
    }),
    z.object({
      applyNetTermWithinOption: z.literal(
        applyNetTermWithinEnum.Enum.WITHIN_30_DAYS,
      ),
      applyNetTermWithinValue: z.null(),
    }),
    z.object({
      applyNetTermWithinOption: z.literal(
        applyNetTermWithinEnum.Enum.WITHIN_60_DAYS,
      ),
      applyNetTermWithinValue: z.null(),
    }),
    z.object({
      applyNetTermWithinOption: z.literal(
        applyNetTermWithinEnum.Enum.WITHIN_90_DAYS,
      ),
      applyNetTermWithinValue: z.null(),
    }),
    z.object({
      applyNetTermWithinOption: z.literal(
        applyNetTermWithinEnum.Enum.DUE_ON_SPECIFIC_DAY_OF_MONTH,
      ),
      applyNetTermWithinValue: z.object({
        everyMonth: z.number().int().min(1),
        dayOfMonth: z.number().int().min(1).max(31),
      }),
    }),
    z.object({
      applyNetTermWithinOption: z.literal(applyNetTermWithinEnum.Enum.CUSTOM),
      applyNetTermWithinValue: z
        .object({
          count: z.number().int().min(1),
          time: z.enum(["DAY", "WEEK", "MONTH"]),
        })
        .superRefine((data, ctx) => {
          if (data.time === "DAY") {
            if (data.count > 365) {
              ctx.addIssue({
                path: ["count"],
                code: z.ZodIssueCode.custom,
                message:
                  "The value entered must be a number from 1 to 365 day(s)",
              });
            }
          } else if (data.time === "WEEK") {
            if (data.count > 52) {
              ctx.addIssue({
                path: ["count"],
                code: z.ZodIssueCode.custom,
                message:
                  "The value entered must be a number from 1 to 52 week(s)",
              });
            }
          } else if (data.time === "MONTH") {
            if (data.count > 12) {
              ctx.addIssue({
                path: ["count"],
                code: z.ZodIssueCode.custom,
                message:
                  "The value entered must be a number from 1 to 12 month(s)",
              });
            }
          }
          return true;
        }),
    }),
  ],
);

const saveAsEnum = z.enum([
  "FIRST_NAME",
  "LAST_NAME",
  "EMAIL",
  "PHONE",
  "PASSWORD",
  "COMPANY",
  "ADDRESS",
  "CITY",
  "POSTAL_CODE",
  "NOTES",
  "COUNTRY",
  "STATE",
]);

const formFieldEnum = z.enum([
  "textResponse",
  "paragraph",
  "multipleChoice",
  "checkbox",
  "termsAndConditions",
  "dropdown",
  "fileUpload",
]);

const columnWidthEnum = z.enum(["33", "50", "100"]);

const textResponse = z.object({
  id: z.string(),
  type: z.literal(formFieldEnum.Enum.textResponse),
  label: z.string(),
  placeholder: z.string(),
  description: z.string().optional(),
  saveAs: saveAsEnum,
  columnWidth: columnWidthEnum,
  isRequired: z.boolean(),
  isHideLabel: z.boolean(),
});

const paragraphResponse = z.object({
  id: z.string(),
  label: z.string(),
  placeholder: z.string(),
  description: z.string().optional(),
  columnWidth: columnWidthEnum,
  multiline: z.number().int().min(1),
  isRequired: z.boolean(),
  isHideLabel: z.boolean(),
  saveAs: saveAsEnum,
  type: z.literal(formFieldEnum.Enum.paragraph),
});

const multipleChoiceResponse = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string().optional(),
  errorMessage: z.string().optional(),
  options: z.array(
    z.object({
      value: z.string(),
      isDefaultSelected: z.boolean(),
    }),
  ),
  columnWidth: columnWidthEnum,
  isRequired: z.boolean(),
  type: z.literal(formFieldEnum.Enum.multipleChoice),
});

const checkboxResponse = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string().optional(),
  errorMessage: z.string().optional(),
  options: z.array(
    z.object({
      value: z.string(),
      isDefaultSelected: z.boolean(),
    }),
  ),
  columnWidth: columnWidthEnum,
  isRequired: z.boolean(),
  type: z.literal(formFieldEnum.Enum.checkbox),
});

const termsAndConditionsResponse = z.object({
  id: z.string(),
  label: z.string(),
  errorMessage: z.string().optional(),
  columnWidth: columnWidthEnum,
  isRequired: z.boolean(),
  isCheckedByDefault: z.boolean(),
  type: z.literal(formFieldEnum.Enum.termsAndConditions),
});

const dropdownResponse = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string().optional(),
  options: z.array(
    z.object({
      value: z.string(),
    }),
    {
      message: "Please add at least one option",
    },
  ).nonempty("Please add at least one option"),
  columnWidth: columnWidthEnum,
  isRequired: z.boolean(),
  type: z.literal(formFieldEnum.Enum.dropdown),
});

const fileUploadResponse = z.object({
  id: z.string(),
  label: z.string(),
  isAllowMultiple: z.boolean(),
  description: z.string().optional(),
  columnWidth: columnWidthEnum,
  isRequired: z.boolean(),
  isHideLabel: z.boolean(),
  type: z.literal(formFieldEnum.Enum.fileUpload),
});

const baseFields = z
  .object({
    name: z.string().nonempty("Can not leave blank"),
    priority: z.number().int().min(0),
    conditionType: conditionTypeEnum,
    conditionValue: z.number(),
    isAutoAddTagOrders: z.boolean(),
    orderTag: z.string().optional(),
    isAutoSendInvoice: z.boolean(),
    formName: z.string().nonempty("Can not leave blank"),
    formFields: z.array(
      z.union([
        textResponse,
        paragraphResponse,
        multipleChoiceResponse,
        checkboxResponse,
        termsAndConditionsResponse,
        dropdownResponse,
        fileUploadResponse,
      ]),
    ),
    status: z.enum(["ACTIVE", "INACTIVE"]),
  })
  .superRefine((data, ctx) => {
    const { conditionType, conditionValue, isAutoAddTagOrders, orderTag } =
      data;
    const isQuantityType =
      conditionType === "MIN_ORDER_QUANTITY" ||
      conditionType === "MAX_ORDER_QUANTITY";

    if (isQuantityType && !Number.isInteger(conditionValue)) {
      ctx.addIssue({
        path: ["conditionValue"],
        code: z.ZodIssueCode.custom,
        message: "Value must be an integer for quantity-based conditions",
      });
    }

    if (conditionValue < 0) {
      ctx.addIssue({
        path: ["conditionValue"],
        code: z.ZodIssueCode.custom,
        message: "Value must be greater than zero",
      });
    }

    if (isAutoAddTagOrders && !orderTag) {
      ctx.addIssue({
        path: ["orderTag"],
        code: z.ZodIssueCode.custom,
        message: "Can not leave blank",
      });
    }
  });

export const fullNetTermSchema = baseFields
  .and(customerConditionSchema)
  .and(productConditionSchema)
  .and(applyNetTermWithinConditionSchema);

export interface CustomerSpecificValue {
  id: string;
  displayName: string;
  defaultEmailAddress: {
    emailAddress: string;
  };
}

export interface SpecificProdColValue {
  id: string;
  title: string;
  imageUrl: string;
}

export type CustomerTagValue = string[];

export type CustomerValue = CustomerSpecificValue | CustomerTagValue;

export type NetTermInput = z.infer<typeof fullNetTermSchema>;

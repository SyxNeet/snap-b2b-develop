import {
  NetTermApplyCustomerOption,
  NetTermApplyProductOption,
} from "@prisma/client";
import type { CustomerValue, SpecificProdColValue } from "./types";

interface ApplyNetTermWithinValue {
  time: "DAY" | "WEEK" | "MONTH";
  count: number;
}

interface ApplyNetTermSpecificDayValue {
  dayOfMonth: number;
  everyMonth: number;
}

interface PaymentTermsConfig {
  paymentTermsTemplateId: string;
  paymentSchedules?: Array<{
    issuedAt?: string;
    dueAt?: string;
  }>;
}

export function checkCustomerConditions(netTerm: any, customer: any): boolean {
  const applyCustomerOptions = netTerm.applyCustomerOptions;
  const applyCustomerValue: CustomerValue[] =
    netTerm.applyCustomerValue as CustomerValue[];

  if (!customer) {
    return false;
  }

  if (applyCustomerOptions === NetTermApplyCustomerOption.LOGGED_IN_CUSTOMERS) {
    return true;
  } else if (
    applyCustomerOptions === NetTermApplyCustomerOption.SPECIFIC_CUSTOMERS &&
    netTerm.applyCustomerValue
  ) {
    const isMatch = applyCustomerValue.some(
      (customerValue) =>
        "id" in customerValue &&
        customerValue.id?.includes(customer.id.toString()),
    );

    return isMatch;
  } else if (
    applyCustomerOptions === NetTermApplyCustomerOption.CUSTOMER_TAGS
  ) {
    const customerTags = Array.isArray(netTerm.applyCustomerValue)
      ? netTerm.applyCustomerValue
      : [];

    const isMatch = customer.tags.some((tag: string) =>
      customerTags.includes(tag),
    );

    return isMatch;
  }

  console.log(
    "❌ [checkCustomerConditions] No matching condition found - returning false",
  );
  return false;
}

export function checkAllProductsMeetConditions(
  netTerm: any,
  items: any[],
  itemsWithCollection: any[],
): { isValid: boolean; invalidProducts: any[] } {
  const applyProductOptions = netTerm.applyProductOption;
  const applyProductValue = Array.isArray(netTerm.applyProductValue)
    ? (netTerm.applyProductValue as unknown as SpecificProdColValue[])
    : [];

  let invalidProducts: any[] = [];

  if (applyProductOptions === NetTermApplyProductOption.ALL_PRODUCTS) {
    return { isValid: true, invalidProducts: [] };
  } else if (
    applyProductOptions === NetTermApplyProductOption.SPECIFIC_PRODUCTS &&
    applyProductValue.length > 0
  ) {
    invalidProducts = items.filter(
      (item: any) =>
        !applyProductValue.some((productValue) =>
          productValue.id.includes(item.product_id),
        ),
    );

    return { isValid: invalidProducts.length === 0, invalidProducts };
  } else if (
    applyProductOptions === NetTermApplyProductOption.SPECIFIC_COLLECTIONS &&
    applyProductValue.length > 0
  ) {
    invalidProducts = itemsWithCollection.filter(
      (item: any) =>
        !item.collection_ids.some((collectionId: string) =>
          applyProductValue.some((collectionValue) =>
            collectionValue.id.includes(collectionId),
          ),
        ),
    );

    return { isValid: invalidProducts.length === 0, invalidProducts };
  }

  console.log(
    "❌ [checkAllProductsMeetConditions] No matching condition found - all products are invalid",
  );
  return { isValid: false, invalidProducts: items };
}

export function checkNetTermConditions(
  netTerm: any,
  targetProducts: any[],
  total_price: number,
  shopifyCurrencyRate: number,
): boolean {
  const conditionType = netTerm.conditionType;
  const conditionValue = parseFloat(netTerm.conditionValue.toString());

  const targetProductsTotalAmount = targetProducts.reduce(
    (sum: number, item: any) => {
      return sum + item.original_price * item.quantity;
    },
    0,
  );

  const targetProductsTotalQuantity = targetProducts.reduce(
    (sum: number, item: any) => {
      return sum + item.quantity;
    },
    0,
  );

  const targetProductsTotalAmountInBaseCurrency =
    targetProductsTotalAmount / 100 / shopifyCurrencyRate;

  let result = false;
  switch (conditionType) {
    case "MIN_ORDER_AMOUNT":
      result = targetProductsTotalAmountInBaseCurrency >= conditionValue;

      break;

    case "MAX_ORDER_AMOUNT":
      result = targetProductsTotalAmountInBaseCurrency <= conditionValue;

      break;

    case "MIN_ORDER_QUANTITY":
      result = targetProductsTotalQuantity >= conditionValue;

      break;

    case "MAX_ORDER_QUANTITY":
      result = targetProductsTotalQuantity <= conditionValue;

      break;

    default:
      result = true;
  }

  return result;
}

export async function fetchProductsWithCollections(
  admin: any,
  items: any[],
): Promise<any[]> {
  const productIds = items.map(
    (item: any) => `gid://shopify/Product/${item.product_id}`,
  );

  const collectionResponse = await admin.graphql(
    `
      query GetProductCollections($ids: [ID!]!) {
        nodes(ids: $ids) {
          ... on Product {
            id
            handle
            featuredImage {
              url
            }
            collections(first: 250) {
              nodes {
                id
                title
              }
            }
          }
        }
      }
    `,
    {
      variables: { ids: productIds },
    },
  );

  const collectionData = await collectionResponse.json();
  const productsWithCollections = collectionData.data.nodes;

  return items.map((item: any) => {
    const product = productsWithCollections.find(
      (p: any) => p.id === `gid://shopify/Product/${item.product_id}`,
    );
    return {
      ...item,
      collection_ids: product?.collections?.nodes?.map((c: any) => c.id) || [],
    };
  });
}

export function getPaymentTermsConfig(netTerm: any): {
  config: PaymentTermsConfig;
  dueDate: string;
} {
  const netTermApplyNetTermWithinOption = netTerm.applyNetTermWithinOption;
  const applyNetTermWithinValue: ApplyNetTermWithinValue | null =
    netTerm.applyNetTermWithinValue;
  const applyNetTermSpecificDayValue: ApplyNetTermSpecificDayValue | null =
    netTerm.applyNetTermWithinValue;

  const now = new Date();

  switch (netTermApplyNetTermWithinOption) {
    case "DUE_ON_RECEIPT":
      return {
        config: {
          paymentTermsTemplateId: "gid://shopify/PaymentTermsTemplate/1",
        },
        dueDate: "Due on receipt",
      };
    case "DUE_ON_FULFILLMENT":
      return {
        config: {
          paymentTermsTemplateId: "gid://shopify/PaymentTermsTemplate/9",
        },
        dueDate: "Due on fulfillment",
      };
    case "WITHIN_7_DAYS": {
      const dueDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      return {
        config: {
          paymentTermsTemplateId: "gid://shopify/PaymentTermsTemplate/2",
          paymentSchedules: [{ issuedAt: now.toISOString() }],
        },
        dueDate: dueDate.toLocaleDateString("en-US", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      };
    }
    case "WITHIN_15_DAYS": {
      const dueDate = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);
      return {
        config: {
          paymentTermsTemplateId: "gid://shopify/PaymentTermsTemplate/3",
          paymentSchedules: [{ issuedAt: now.toISOString() }],
        },
        dueDate: dueDate.toLocaleDateString("en-US", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      };
    }
    case "WITHIN_30_DAYS": {
      const dueDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      return {
        config: {
          paymentTermsTemplateId: "gid://shopify/PaymentTermsTemplate/4",
          paymentSchedules: [{ issuedAt: now.toISOString() }],
        },
        dueDate: dueDate.toLocaleDateString("en-US", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      };
    }
    case "WITHIN_45_DAYS": {
      const dueDate = new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000);
      return {
        config: {
          paymentTermsTemplateId: "gid://shopify/PaymentTermsTemplate/8",
          paymentSchedules: [{ issuedAt: now.toISOString() }],
        },
        dueDate: dueDate.toLocaleDateString("en-US", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      };
    }
    case "WITHIN_60_DAYS": {
      const dueDate = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
      return {
        config: {
          paymentTermsTemplateId: "gid://shopify/PaymentTermsTemplate/5",
          paymentSchedules: [{ issuedAt: now.toISOString() }],
        },
        dueDate: dueDate.toLocaleDateString("en-US", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      };
    }
    case "WITHIN_90_DAYS": {
      const dueDate = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
      return {
        config: {
          paymentTermsTemplateId: "gid://shopify/PaymentTermsTemplate/6",
          paymentSchedules: [{ issuedAt: now.toISOString() }],
        },
        dueDate: dueDate.toLocaleDateString("en-US", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      };
    }
    case "DUE_ON_SPECIFIC_DAY_OF_MONTH": {
      if (
        applyNetTermSpecificDayValue &&
        applyNetTermSpecificDayValue.dayOfMonth &&
        applyNetTermSpecificDayValue.everyMonth
      ) {
        const { dayOfMonth, everyMonth } = applyNetTermSpecificDayValue;
        const targetMonth = new Date(
          now.getFullYear(),
          now.getMonth() + everyMonth,
          dayOfMonth,
        );
        return {
          config: {
            paymentTermsTemplateId: "gid://shopify/PaymentTermsTemplate/7",
            paymentSchedules: [{ dueAt: targetMonth.toISOString() }],
          },
          dueDate: targetMonth.toLocaleDateString("en-US", {
            day: "numeric",
            month: "long",
            year: "numeric",
          }),
        };
      } else {
        throw new Error("Invalid DUE_ON_SPECIFIC_DAY_OF_MONTH value structure");
      }
    }
    case "CUSTOM": {
      if (
        applyNetTermWithinValue &&
        applyNetTermWithinValue.time &&
        applyNetTermWithinValue.count
      ) {
        const { time, count } = applyNetTermWithinValue;
        let customDueDate: Date;
        switch (time) {
          case "DAY":
            customDueDate = new Date(
              now.getTime() + count * 24 * 60 * 60 * 1000,
            );
            break;
          case "WEEK":
            customDueDate = new Date(
              now.getTime() + count * 7 * 24 * 60 * 60 * 1000,
            );
            break;
          case "MONTH":
            customDueDate = new Date(
              now.getFullYear(),
              now.getMonth() + count,
              now.getDate(),
            );
            break;
          default:
            throw new Error("Invalid time unit for CUSTOM payment terms");
        }
        return {
          config: {
            paymentTermsTemplateId: "gid://shopify/PaymentTermsTemplate/7",
            paymentSchedules: [{ dueAt: customDueDate.toISOString() }],
          },
          dueDate: customDueDate.toLocaleDateString("en-US", {
            day: "numeric",
            month: "long",
            year: "numeric",
          }),
        };
      } else {
        throw new Error("Invalid CUSTOM value structure");
      }
    }
    default:
      throw new Error(
        `Unknown payment terms option: ${netTermApplyNetTermWithinOption}`,
      );
  }
}

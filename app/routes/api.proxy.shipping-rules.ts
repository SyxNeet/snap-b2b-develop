import { json } from "@remix-run/node";
import prisma from "~/services/db.server";
import {
  getActiveShippingRules,
  getShippingRule,
} from "~/services/shipping-rule.server";
import { authenticate } from "~/services/shopify.server";

/**
 * Calculate shipping rules for cart items, then return the checkout url
 */
export const action = async ({ request }: { request: Request }) => {
  try {
    const { admin, session } = await authenticate.public.appProxy(request);

    if (!admin) {
      return json({ error: "Unauthorized" }, { status: 401 });
    }

    const requestData = await request.json();
    const {
      items,
      currency,
      shopifyCurrencyRate,
      customer,
      item_count,
      total_weight,
      total_price,
    } = requestData;

    const activeShippingRules = await getActiveShippingRules(session.shop);
    const matchingShippingRule = findMatchingShippingRule(
      customer,
      activeShippingRules,
    );

    if (!matchingShippingRule) {
      return json(
        { error: "No matching shipping rule found" },
        { status: 400 },
      );
    }

    const shippingRuleWithRateRanges = await getShippingRule(
      matchingShippingRule.id,
      session.shop,
    );

    // Validate usage count in total
    if (
      shippingRuleWithRateRanges.limitAppliedInTotal &&
      shippingRuleWithRateRanges.limitAppliedInTotalValue
    ) {
      if (
        shippingRuleWithRateRanges.totalUsageCount >=
        +shippingRuleWithRateRanges.limitAppliedInTotalValue
      ) {
        return json(
          { error: "Shipping rule usage count in total exceeded" },
          { status: 400 },
        );
      }
    }

    // Validate usage count per customer
    if (
      shippingRuleWithRateRanges.limitAppliedPerCustomer &&
      shippingRuleWithRateRanges.limitAppliedPerCustomerValue
    ) {
      const usageCount = await prisma.shippingRuleCustomerUsage.findUnique({
        where: {
          shop_shippingRuleId_customerId: {
            shop: session.shop,
            customerId: customer?.id + "",
            shippingRuleId: matchingShippingRule.id,
          },
        },
      });

      if (
        usageCount &&
        usageCount.usageCount >=
          +shippingRuleWithRateRanges.limitAppliedPerCustomerValue
      ) {
        return json(
          { error: "Shipping rule usage count per customer exceeded" },
          { status: 400 },
        );
      }
    }

    // Calculate shipping rate
    const shippingAmount = calculateShippingRate(
      shippingRuleWithRateRanges,
      item_count,
      total_weight,
      total_price,
      shopifyCurrencyRate,
    );

    const createDraftOrderInput = {
      taxExempt: false,
      customAttributes: [
        {
          key: "snapb2b_shipping_rule_id",
          value: matchingShippingRule.id.toString(),
        },
      ],
      lineItems: items.map((item: any) => {
        return {
          variantId: "gid://shopify/ProductVariant/" + item.id,
          quantity: item.quantity,
          priceOverride: {
            amount: item.original_price / 100,
            currencyCode: currency,
          },
          ...(item.discounts.length > 0 && {
            appliedDiscount: {
              title: item.discounts[0].title,
              // amountWithCurrency: {
              //   amount: (item.original_price - item.discounted_price) / 100,
              //   currencyCode: currency,
              // },
              value: calculateDiscountPercentage(
                item.original_price,
                item.discounted_price,
              ),
              valueType: "PERCENTAGE",
            },
          }),
        };
      }),
      shippingLine: {
        title: shippingRuleWithRateRanges.name,
        priceWithCurrency: {
          amount: shippingAmount,
          currencyCode: currency,
        },
      },
      presentmentCurrencyCode: currency,
    };

    const createDraftOrderData = await createDraftOrder(
      admin?.graphql,
      createDraftOrderInput,
    );

    return json({ invoiceUrl: createDraftOrderData });
  } catch (error) {
    return json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 400 },
    );
  }
};

export async function createDraftOrder(
  graphql: any,
  createDraftOrderInput: any,
) {
  const response = await graphql(
    `
      mutation draftOrderCreate($input: DraftOrderInput!) {
        draftOrderCreate(input: $input) {
          draftOrder {
            invoiceUrl
          }
        }
      }
    `,
    {
      variables: {
        input: createDraftOrderInput,
      },
    },
  );

  const responseData = await response.json();
  return responseData.data.draftOrderCreate.draftOrder.invoiceUrl;
}

export function findMatchingShippingRule(
  customer: {
    id: number;
    tags: string[];
  } | null,
  shippingRules: any[],
) {
  // Hàm kiểm tra xem rule có thỏa mãn điều kiện customer không
  function isRuleApplicable(rule: any, customer: any) {
    switch (rule.applyToCustomerType) {
      case "ALL_CUSTOMERS":
        return true;

      case "LOGGED_IN_CUSTOMERS":
        return customer;

      case "NON_LOGGED_IN_CUSTOMERS":
        return !customer;

      case "SPECIFIC_CUSTOMERS": {
        if (!customer) {
          return false;
        }

        return (rule.applyToCustomerValue as { id: string }[]).some(
          (customerValue) =>
            customerValue.id.split("/").pop() === customer.id.toString(),
        );
      }

      case "CUSTOMER_HAS_TAGS": {
        if (!customer) {
          return false;
        }

        return (
          customer.tags &&
          customer.tags.some((tag: string) =>
            rule.applyToCustomerValue.includes(tag),
          )
        );
      }

      default:
        return false;
    }
  }

  for (const rule of shippingRules) {
    if (isRuleApplicable(rule, customer)) {
      return rule;
    }
  }

  return null;
}

export function findRateRanges(
  rateRanges: any[],
  value: number,
  baseOn: string,
) {
  return rateRanges.find((rateRange) => {
    if (baseOn === "WEIGHT_RANGE") {
      let fromInG = rateRange.from;
      let toInG = rateRange.to;

      if (rateRange.unit === "kg") {
        fromInG = rateRange.from * 1000;
        toInG = rateRange.to * 1000;
      } else if (rateRange.unit === "lb") {
        fromInG = rateRange.from * 453.59237;
        toInG = rateRange.to * 453.59237;
      } else if (rateRange.unit === "oz") {
        fromInG = rateRange.from * 28.3495231;
        toInG = rateRange.to * 28.3495231;
      }

      return value >= fromInG && (value <= toInG || toInG === 0);
    }
    return (
      value >= rateRange.from && (value <= rateRange.to || rateRange.to === 0)
    );
  });
}

export function calculateShippingRate(
  shippingRuleWithRateRanges: any,
  item_count: number,
  total_weight: number,
  total_price: number,
  shopifyCurrencyRate: number,
) {
  let findValue = item_count;
  if (shippingRuleWithRateRanges.baseOn === "QUANTITY_RANGE") {
    findValue = item_count;
  } else if (shippingRuleWithRateRanges.baseOn === "AMOUNT_RANGE") {
    findValue = total_price / 100 / shopifyCurrencyRate;
  } else if (shippingRuleWithRateRanges.baseOn === "WEIGHT_RANGE") {
    findValue = total_weight;
  }

  const rateRange = findRateRanges(
    shippingRuleWithRateRanges.rateRanges,
    findValue,
    shippingRuleWithRateRanges.baseOn,
  );

  if (!rateRange) {
    throw new Error("No matching rate range found");
  }

  if (rateRange.rateCalculation === "PERCENTAGE") {
    // total_price Must be divided by 100 because Shopify * 100
    return (
      total_price / 100 -
      calculateDiscountedPrice(total_price / 100, rateRange.value)
    );
  } else if (rateRange.rateCalculation === "AMOUNT") {
    // shippingAmount bằng amount
    return rateRange.value * shopifyCurrencyRate;
  }
}

export function calculateDiscountPercentage(
  original_price: number,
  discounted_price: number,
) {
  if (original_price === 0) {
    throw new Error("Original price cannot be zero.");
  }
  const discount = ((original_price - discounted_price) / original_price) * 100;
  return parseFloat(discount.toFixed(2));
}

export function calculateDiscountedPrice(
  totalPrice: number,
  discountPercentage: number,
) {
  if (discountPercentage < 0 || discountPercentage > 100) {
    throw new Error("Discount percentage must be between 0 and 100.");
  }
  const discountAmount = (totalPrice * discountPercentage) / 100;
  const discountedPrice = totalPrice - discountAmount;
  return discountedPrice;
}

import { json } from "@remix-run/node";
import { caculateDraftOrder } from "~/domains/net-term/service.server";

import prisma from "~/services/db.server";
import {
  getActiveShippingRules,
  getShippingRule,
} from "~/services/shipping-rule.server";
import { authenticate } from "~/services/shopify.server";
import {
  calculateDiscountPercentage,
  calculateShippingRate,
  findMatchingShippingRule,
} from "./api.proxy.shipping-rules";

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
      shipping,
      // Address fields from form
      firstName,
      lastName,
      address,
      apartment,
      city,
      postalCode,
      country,
      province,
      useShippingAsBilling,
      // Billing address fields
      billingFirstName,
      billingLastName,
      billingAddress: billingAddressField,
      billingApartment,
      billingCity,
      billingPostalCode,
      billingCountry,
      billingProvince,
      paymentTermsConfig,
    } = requestData;

    // const

    const activeShippingRules = await getActiveShippingRules(session.shop);
    const matchingShippingRule = findMatchingShippingRule(
      customer,
      activeShippingRules,
    );
    let shippingAmount = null;

    let isShouldApplyShippingRule = true;

    let shippingRuleWithRateRanges = null;

    // if no matching shipping rule, do not apply shipping rule
    if (!matchingShippingRule) {
      isShouldApplyShippingRule = false;
    }

    // if matching shipping rule, check if it should apply shipping rule
    if (matchingShippingRule) {
      shippingRuleWithRateRanges = await getShippingRule(
        matchingShippingRule.id,
        session.shop,
      );
      if (
        shippingRuleWithRateRanges.limitAppliedInTotal &&
        shippingRuleWithRateRanges.limitAppliedInTotalValue
      ) {
        if (
          shippingRuleWithRateRanges.totalUsageCount >=
          +shippingRuleWithRateRanges.limitAppliedInTotalValue
        ) {
          isShouldApplyShippingRule = false;
        }
      }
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
          isShouldApplyShippingRule = false;
        }
      }

      if (isShouldApplyShippingRule) {
        try {
          shippingAmount = calculateShippingRate(
            shippingRuleWithRateRanges,
            item_count,
            total_weight,
            total_price,
            shopifyCurrencyRate,
          );
        } catch (error) {
          console.log("🚀 ~ error:", error);
          shippingAmount = null;
        }
      }
    }

    const shippingAddress = {
      firstName: firstName || "",
      lastName: lastName || "",
      address1: address || "",
      address2: apartment || "",
      city: city || "",
      zip: postalCode || "",
      countryCode: country || "",
      provinceCode: province || "",
    };

    // Create billing address (same as shipping if useShippingAsBilling is true)
    const billingAddress = useShippingAsBilling
      ? shippingAddress
      : {
          firstName: billingFirstName || firstName || "",
          lastName: billingLastName || lastName || "",
          address1: billingAddressField || address || "",
          address2: billingApartment || apartment || "",
          city: billingCity || city || "",
          zip: billingPostalCode || postalCode || "",
          countryCode: billingCountry || country || "",
          provinceCode: billingProvince || province || "",
        };
    const calculateDraftOrderInput = {
      taxExempt: false,
      customAttributes: [
        {
          key: "snapb2b_shipping_rule_id",
          value: matchingShippingRule ? matchingShippingRule.id.toString() : "",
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
        title: isShouldApplyShippingRule
          ? matchingShippingRule?.name
          : shipping.name,
        priceWithCurrency: {
          amount: isShouldApplyShippingRule && shippingAmount !== null ? shippingAmount : shipping.price,
          currencyCode: currency,
        },
      },
      shippingAddress,
      billingAddress,
      paymentTerms: paymentTermsConfig,
      presentmentCurrencyCode: currency,
      // customer: {
      //   id: customer?.id,
      //   defaultEmailAddress: {
      //     emailAddress: customer?.email,
      //   },
      // },
    };

    const calculateDraftOrderData = await caculateDraftOrder(
      admin?.graphql,
      calculateDraftOrderInput,
    );

    return json({
      matchingShippingRule: isShouldApplyShippingRule
        ? matchingShippingRule
        : null,
      calculatedDraftOrder: calculateDraftOrderData,
    });
  } catch (error) {
    return json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 400 },
    );
  }
};

import { NetTermApplyProductOption, NetTermStatus } from "@prisma/client";
import { json } from "@remix-run/node";
import { createDraftOrder } from "~/domains/net-term/service.server";

import prisma from "~/services/db.server";
import {
  getActiveShippingRules,
  getShippingRule,
} from "~/services/shipping-rule.server";
import { authenticate } from "~/services/shopify.server";
import {
  checkAllProductsMeetConditions,
  checkCustomerConditions,
  checkNetTermConditions,
  fetchProductsWithCollections,
  getPaymentTermsConfig,
} from "~/domains/net-term/proxy.server";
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
      notes,
      // File uploads
      uploadedFileIds,
    } = requestData;

    const allNetTerms = await prisma.netTerm.findMany({
      where: {
        shop: session.shop,
        status: NetTermStatus.ACTIVE,
      },
      orderBy: {
        priority: "asc",
      },
    });

    let itemsWithCollection: any[] = [];

    const needsCollectionInfo = allNetTerms.some(
      (netTerm) =>
        netTerm.applyProductOption ===
        NetTermApplyProductOption.SPECIFIC_COLLECTIONS,
    );

    if (needsCollectionInfo) {
      itemsWithCollection = await fetchProductsWithCollections(admin, items);
    }

    let invalidProductsInfo: any[] = [];
    let matchingNetTerm: any = null;

    for (const netTerm of allNetTerms) {
      if (!checkCustomerConditions(netTerm, customer)) {
        continue;
      }

      const productCheckResult = checkAllProductsMeetConditions(
        netTerm,
        items,
        itemsWithCollection,
      );

      if (!productCheckResult.isValid) {
        const invalidProductsForThisNetTerm =
          productCheckResult.invalidProducts.map((item: any) => {
            return {
              productId: item.id,
              productTitle: item.title,
              netTermId: netTerm.id,
              netTermName: netTerm.name,
              productHandle: item.handle,
              reason: `Product does not meet conditions for NetTerm: ${netTerm.name}`,
            };
          });

        invalidProductsInfo.push(...invalidProductsForThisNetTerm);
        continue;
      }

      if (
        !checkNetTermConditions(
          netTerm,
          items,
          total_price,
          shopifyCurrencyRate,
        )
      ) {
        continue;
      }

      matchingNetTerm = netTerm;
      break;
    }

    if (!matchingNetTerm) {
      return json(
        {
          error: "No matching net term found",
          invalidProducts:
            invalidProductsInfo.length > 0 ? invalidProductsInfo : null,
          formFields: null,
        },
        { status: 400 },
      );
    }
    //

    const activeShippingRules = await getActiveShippingRules(session.shop);
    const matchingShippingRule = findMatchingShippingRule(
      customer,
      activeShippingRules,
    );
    let shippingAmount = null;

    let shippingRuleWithRateRanges = null;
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
          return json(
            { error: "Shipping rule usage count in total exceeded" },
            { status: 400 },
          );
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
          return json(
            { error: "Shipping rule usage count per customer exceeded" },
            { status: 400 },
          );
        }
      }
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

    const { config: paymentTermsConfig } =
      getPaymentTermsConfig(matchingNetTerm);

    // Use uploaded file IDs if provided
    const fileIds: string[] = uploadedFileIds || [];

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
    const tags: string[] = [];
    if (matchingNetTerm.isAutoAddTagOrders && matchingNetTerm.orderTag) {
      tags.push(matchingNetTerm.orderTag);
    }

    const createDraftOrderInput = {
      taxExempt: false,
      customAttributes: [
        {
          key: "snapb2b_shipping_rule_id",
          value: matchingShippingRule ? matchingShippingRule.id.toString() : "",
        },
        {
          key: "snapb2b_netterm_id",
          value: matchingNetTerm.id.toString(),
        },
        {
          key: "snapb2b_netterm_notes",
          value: notes,
        },
        ...(fileIds.length > 0
          ? [
              {
                key: "snapb2b_uploaded_files",
                value: JSON.stringify(fileIds),
              },
            ]
          : []),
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
        title: shipping.name,
        priceWithCurrency: {
          amount: shippingAmount ?? shipping.price,
          currencyCode: currency,
        },
      },
      tags,
      shippingAddress,
      billingAddress,
      purchasingEntity: customer
        ? {
            customerId: `gid://shopify/Customer/${customer.id}`,
          }
        : undefined,
      paymentTerms: paymentTermsConfig,
      presentmentCurrencyCode: currency,
    };

    const createDraftOrderData = await createDraftOrder(
      admin?.graphql,
      createDraftOrderInput,
    );

    return json({
      orderName: createDraftOrderData,
    });
  } catch (error) {
    return json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 400 },
    );
  }
};

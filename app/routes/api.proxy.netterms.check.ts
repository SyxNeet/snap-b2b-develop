import { NetTermApplyProductOption, NetTermStatus } from "@prisma/client";
import { json } from "@remix-run/node";
import {
  checkAllProductsMeetConditions,
  checkCustomerConditions,
  checkNetTermConditions,
  fetchProductsWithCollections,
  getPaymentTermsConfig,
} from "~/domains/net-term/proxy.server";

import prisma from "~/services/db.server";
import { authenticate } from "~/services/shopify.server";
import {
  calculateShippingRate,
  findMatchingShippingRule,
} from "./api.proxy.shipping-rules";
import {
  getActiveShippingRules,
  getShippingRule,
} from "~/services/shipping-rule.server";

export const action = async ({ request }: { request: Request }) => {
  const { admin, session } = await authenticate.public.appProxy(request);

  if (!admin) {
    return json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const requestData = await request.json();
    const {
      items,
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

      // if should apply shipping rule, calculate shipping amount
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

    const paymentTermsResult = getPaymentTermsConfig(matchingNetTerm);

    return json(
      {
        shippingRule:
          isShouldApplyShippingRule && shippingAmount !== null
            ? {
                id: matchingShippingRule?.id,
                name: matchingShippingRule?.name,
                price: shippingAmount,
                code: matchingShippingRule?.name,
              }
            : null,
        formFields: matchingNetTerm.formFields,
        formName: matchingNetTerm.formName,
        dueDate: paymentTermsResult.dueDate,
        nettermId: matchingNetTerm.id,
        // paymentTermsConfig: paymentTermsResult,
      },
      { status: 200 },
    );
  } catch (error) {
    console.log("🚀 ~ error:", error);
    return json({ error: "Unknown error" }, { status: 400 });
  }
};

import {
  data,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { Box, Page } from "@shopify/polaris";
import { BillingInterval } from "@shopify/shopify-app-remix/server";
import { LegacyUserPricingPlan } from "~/components/PricingPlan/LegacyUserPricingPlan";
import NewUserPricingPlan from "~/components/PricingPlan/NewUserPricingPlan";
import { getActiveScheduleB2BPricingSettings } from "~/services/b2b-pricing.server";
import prisma from "~/services/db.server";
import { getMerchantByShop } from "~/services/merchant.server";
import {
  getShopifyAppUrl,
  getShopInformation,
} from "~/services/pricing-plan.server";
import { authenticate } from "~/services/shopify.server";

export const EARLY_BIRD_USER = "Early Bird";
export const MONTHLY_PLAN = "Essential Monthly";
export const ANNUAL_PLAN = "Annual Saver";

export async function loader({ request }: LoaderFunctionArgs) {
  const { admin, billing, session } = await authenticate.admin(request);

  const [shop, merchant, activeB2BPricingSettings, activeRegistrationForms] =
    await Promise.all([
      getShopInformation(admin.graphql),
      getMerchantByShop(session.shop),
      getActiveScheduleB2BPricingSettings(session.shop),
      prisma.registrationForm.count({
        where: {
          shop: session.shop,
          status: true,
        },
      }),
    ]);

  let paidPlanDeployDate = null;

  if (
    merchant.subscriptionPlan === "free" ||
    merchant.subscriptionPlan === "subscription"
  ) {
    paidPlanDeployDate = await prisma.systemSetting
      .findFirst({
        where: {
          key: "PAID_PLAN_DEPLOY_DATE",
        },
      })
      .then((res) => res?.value);
  }

  const { hasActivePayment, appSubscriptions } = await billing.check({
    plans: [MONTHLY_PLAN, ANNUAL_PLAN, EARLY_BIRD_USER],
    isTest: shop.plan.partnerDevelopment,
  });

  return {
    hasActivePayment,
    appSubscriptions,
    merchant,
    paidPlanDeployDate,
    totalActiveB2BPricingSettings: activeB2BPricingSettings.length,
    totalActiveRegistrationForms: activeRegistrationForms,
  };
}

export async function action({ request }: ActionFunctionArgs) {
  const { admin, billing, session } = await authenticate.admin(request);

  const formData = await request.formData();
  const action = formData.get("action");
  const plan = formData.get("plan");
  const isClaimOffer = formData.get("isClaimOffer") || false;
  switch (action) {
    case "activate-plan": {
      const shop = await getShopInformation(admin.graphql);
      const [merchant, subscription] = await Promise.all([
        prisma.merchant.findUnique({
          where: {
            shop: session.shop,
          },
        }),
        await prisma.subscription.findFirst({
          where: {
            shop: session.shop,
          },
        }),
      ]);

      const { hasActivePayment } = await billing.check({
        plans: [MONTHLY_PLAN, ANNUAL_PLAN, EARLY_BIRD_USER],
        isTest: shop.plan.partnerDevelopment,
      });

      if (plan === MONTHLY_PLAN) {
        if (isClaimOffer === "true") {
          await prisma.merchant.update({
            where: {
              shop: session.shop,
            },
            data: {
              trackingClaimOffer: true,
            },
          });
          return billing.request({
            plan: MONTHLY_PLAN,
            isTest: shop.plan.partnerDevelopment,
            returnUrl: getShopifyAppUrl(session.shop, "app-plan"),
            ...(!merchant?.hasUpgradeToPaidPlan && {
              trialDays: 7,
            }),

            lineItems: [
              {
                amount: 14.99,
                currencyCode: "USD",
                interval: BillingInterval.Every30Days,
                discount: {
                  value: {
                    percentage: 0.3,
                  },
                  durationLimitInIntervals: 3,
                },
              },
            ],
          });
        } else {
          await prisma.merchant.update({
            where: {
              shop: session.shop,
            },
            data: {
              trackingClaimOffer: false,
            },
          });
          return billing.require({
            plans: [MONTHLY_PLAN],
            isTest: shop.plan.partnerDevelopment,
            onFailure: async () =>
              billing.request({
                plan: MONTHLY_PLAN,
                isTest: shop.plan.partnerDevelopment,
                returnUrl: getShopifyAppUrl(session.shop, "app-plan"),
                ...(!merchant?.hasUpgradeToPaidPlan &&
                  !hasActivePayment && {
                    trialDays: 7,
                  }),
                ...(subscription && {
                  lineItems: [
                    {
                      amount: 14.99,
                      currencyCode: "USD",
                      interval: BillingInterval.Every30Days,
                      discount:
                        isClaimOffer === "true"
                          ? {
                              value: {
                                percentage: 0.3,
                              },
                              durationLimitInIntervals: 3,
                            }
                          : undefined,
                    },
                  ],
                }),
              }),
          });
        }
        return null;
      } else if (plan === ANNUAL_PLAN) {
        await prisma.merchant.update({
          where: {
            shop: session.shop,
          },
          data: {
            trackingClaimOffer: false,
          },
        });
        return billing.require({
          plans: [ANNUAL_PLAN],
          isTest: shop.plan.partnerDevelopment,
          onFailure: async () =>
            billing.request({
              plan: ANNUAL_PLAN,
              isTest: shop.plan.partnerDevelopment,
              returnUrl: getShopifyAppUrl(session.shop, "app-plan"),
              ...(!merchant?.hasUpgradeToPaidPlan &&
                !hasActivePayment && {
                  trialDays: 7,
                }),
            }),
        });
      }
      break;
    }
    case "cancel-plan": {
      const shop = await getShopInformation(admin.graphql);

      const billingCheck = await billing.require({
        plans: [MONTHLY_PLAN, ANNUAL_PLAN, EARLY_BIRD_USER],
        onFailure: async () =>
          billing.request({
            plan: MONTHLY_PLAN,
            isTest: shop.plan.partnerDevelopment,
          }),
        isTest: shop.plan.partnerDevelopment,
      });

      const subscription = billingCheck.appSubscriptions[0];

      const cancelledSubscription = await billing.cancel({
        subscriptionId: subscription.id,
        isTest: shop.plan.partnerDevelopment,
        prorate: false,
      });

      return cancelledSubscription;
    }
    case "lockInRate": {
      const shop = await getShopInformation(admin.graphql);
      const paidPlanDeployDate = await prisma.systemSetting
        .findFirst({
          where: {
            key: "PAID_PLAN_DEPLOY_DATE",
          },
        })
        .then((res) => res?.value);

      if (!paidPlanDeployDate) {
        throw new Error("Paid plan deploy date not found");
      }

      const remainingTrialDays = Math.max(
        0,
        Math.ceil(
          (new Date(
            new Date(paidPlanDeployDate).getTime() + 30 * 24 * 60 * 60 * 1000,
          ).getTime() -
            new Date().getTime()) /
            (24 * 60 * 60 * 1000),
        ),
      );

      await billing.require({
        plans: [EARLY_BIRD_USER],
        isTest: shop.plan.partnerDevelopment,
        onFailure: async () =>
          billing.request({
            plan: EARLY_BIRD_USER,
            isTest: shop.plan.partnerDevelopment,
            returnUrl: getShopifyAppUrl(session.shop, "app-plan"),
            trialDays: remainingTrialDays,
          }),
      });
    }
    default: {
      return data(
        {
          success: false,
          message: "Invalid action",
        },
        {
          status: 400,
        },
      );
    }
  }
}
export const meta: MetaFunction = () => {
  return [{ title: "Pricing-plans" }];
};
export default function PricingPlans() {
  const loaderData = useLoaderData<typeof loader>();
  return (
    <Page
      title="Pricing plans"
      subtitle="Scalable plans for your growing business"
    >
      <Box paddingBlockEnd="1000">
        {loaderData.merchant?.subscriptionPlan === "free" ||
        loaderData.merchant?.subscriptionPlan === "subscription" ? (
          <LegacyUserPricingPlan />
        ) : (
          <NewUserPricingPlan />
        )}
      </Box>
    </Page>
  );
}

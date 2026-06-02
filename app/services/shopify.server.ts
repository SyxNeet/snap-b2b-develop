import { restResources } from "@shopify/shopify-api/rest/admin/2024-07";
import "@shopify/shopify-app-remix/adapters/node";
import {
  ApiVersion,
  AppDistribution,
  BillingInterval,
  shopifyApp,
} from "@shopify/shopify-app-remix/server";
import { PrismaSessionStorage } from "@shopify/shopify-app-session-storage-prisma";
import {
  ANNUAL_PLAN,
  EARLY_BIRD_USER,
  MONTHLY_PLAN,
} from "~/routes/app.app-plan";
import prisma from "./db.server";
import { generateB2bEmails } from "./mail.server";
import { createStorefrontAccessToken, upsertMerchant } from "./merchant.server";
import { upsertAppMetafields } from "./shopify-metafields.server";
import { merchantInstallAssignTag } from "./systeme.server";

const shopify = shopifyApp({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET || "",
  apiVersion: ApiVersion.April25,
  scopes: process.env.SCOPES?.split(","),
  appUrl: process.env.SHOPIFY_APP_URL || "",
  authPathPrefix: "/auth",
  sessionStorage: new PrismaSessionStorage(prisma),
  distribution: AppDistribution.AppStore,
  restResources,
  future: {
    unstable_newEmbeddedAuthStrategy: true,
  },
  ...(process.env.SHOP_CUSTOM_DOMAIN
    ? { customShopDomains: [process.env.SHOP_CUSTOM_DOMAIN] }
    : {}),
  hooks: {
    afterAuth: async ({ session, admin }) => {
      try {
        // Save merchant info when merchant install the app
        const merchantInfo = (
          await admin.rest.resources.Shop.all({
            session,
          })
        )?.data[0];

        const storefrontAccessToken = await createStorefrontAccessToken(admin);

        await Promise.all([
          upsertAppMetafields({
            graphql: admin.graphql,
            key: "storefrontAccessToken",
            type: "single_line_text_field",
            value: storefrontAccessToken,
          }),
          upsertMerchant(
            session.shop,
            {
              email: merchantInfo.email,
              name: merchantInfo.name,
              phoneNumber: merchantInfo.phone,
              country: merchantInfo.country,
              timezone: merchantInfo.timezone,
              currency: merchantInfo.currency,
              isInstall: true,
              uninstallAt: null,
              reinstallAt: null,
              installAt: new Date(),
              subscriptionPlan: "freeV0",
              shopifyPlan: merchantInfo.plan_display_name,
              approveCharge: false,
              crispEmails: [] as any,
              storefrontAccessToken: storefrontAccessToken,
              enableCopyright: true,
              isReview: false,
              shopOwner: merchantInfo.shop_owner,
            } as any,
            {
              email: merchantInfo.email,
              name: merchantInfo.name,
              phoneNumber: merchantInfo.phone,
              country: merchantInfo.country,
              timezone: merchantInfo.timezone,
              currency: merchantInfo.currency,
              shopifyPlan: merchantInfo.plan_display_name,
              shopOwner: merchantInfo.shop_owner,
              isInstall: true,
              reinstallAt: new Date(),
              storefrontAccessToken: storefrontAccessToken,
            },
          ),
          generateB2bEmails(session.shop),
          merchantInstallAssignTag(merchantInfo.email),
        ]);
      } catch (error) {
        console.error("After Auth Error", error);
      }
    },
  },
  billing: {
    [MONTHLY_PLAN]: {
      lineItems: [
        {
          amount: 14.99,
          currencyCode: "USD",
          interval: BillingInterval.Every30Days,
        },
      ],
    },
    [ANNUAL_PLAN]: {
      lineItems: [
        {
          amount: 179.88,
          currencyCode: "USD",
          interval: BillingInterval.Annual,
          discount: {
            value: {
              amount: 53.96,
            },
          },
        },
      ],
    },
    [EARLY_BIRD_USER]: {
      lineItems: [
        {
          amount: 14.99,
          currencyCode: "USD",
          interval: BillingInterval.Every30Days,
          discount: {
            value: {
              percentage: 0.5,
            },
            durationLimitInIntervals: 12,
          },
        },
      ],
    },
  },
});

export default shopify;
export const apiVersion = ApiVersion.January25;
export const addDocumentResponseHeaders = shopify.addDocumentResponseHeaders;
export const authenticate = shopify.authenticate;
export const unauthenticated = shopify.unauthenticated;
export const login = shopify.login;
export const registerWebhooks = shopify.registerWebhooks;
export const sessionStorage = shopify.sessionStorage;

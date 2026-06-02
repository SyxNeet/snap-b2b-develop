import type { Merchant, Prisma } from "@prisma/client";
import { type OtherSettings } from "~/interfaces/merchant";
import prisma from "./db.server";

export const upsertMerchant = async (
  shop: string,
  createData: Omit<Merchant, "shop">,
  updateData?: Partial<Merchant>,
) => {
  const merchant = await prisma.merchant.upsert({
    where: { shop },
    create: {
      shop,
      ...createData,
    } as any,
    update: {
      ...updateData,
    } as any,
  });

  return merchant;
};

export const updateKlaviyoApiKey = async (
  shop: string,
  apiKey: string | null,
) => {
  const merchant = await prisma.merchant.update({
    where: { shop },
    data: {
      klaviyoApiKey: apiKey,
    },
  });

  return merchant;
};

export const getKlaviyoApiKey = async (shop: string) => {
  const merchant = await prisma.merchant.findUnique({
    where: { shop },
    select: {
      klaviyoApiKey: true,
    },
  });

  return merchant?.klaviyoApiKey;
};

export const verifyKlaviyoApiKey = async (apiKey: string) => {
  const myHeaders = new Headers();
  myHeaders.append("Authorization", `Klaviyo-API-Key ${apiKey}`);
  myHeaders.append("accept", "application/json");
  myHeaders.append("revision", "2024-07-15");

  try {
    const response = await fetch("https://a.klaviyo.com/api/accounts/", {
      headers: myHeaders,
    });

    if (!response.ok) {
      throw new Error("Invalid API key");
    }

    return response.json();
  } catch (error) {
    throw new Error("Invalid API key");
  }
};

export const createStorefrontAccessToken = async (admin: any) => {
  const response = await admin.graphql(
    `#graphql
    mutation StorefrontAccessTokenCreate($input: StorefrontAccessTokenInput!) {
      storefrontAccessTokenCreate(input: $input) {
        userErrors {
          field
          message
        }
        shop {
          id
        }
        storefrontAccessToken {
          accessScopes {
            handle
          }
          accessToken
          title
        }
      }
    }`,
    {
      variables: {
        input: {
          title: "New Storefront Access Token",
        },
      },
    },
  );

  const data = await response.json();

  return data.data.storefrontAccessTokenCreate.storefrontAccessToken
    .accessToken;
};

export const getMerchantByShop = async (shop: string) => {
  const merchant = await prisma.merchant.findUnique({
    where: { shop },
  });

  if (!merchant) {
    throw new Error("Merchant not found");
  }

  return merchant;
};

export const updateMerchantReviewStatus = async (
  shop: string,
  isReviewed: boolean,
) => {
  const merchant = await prisma.merchant.update({
    where: { shop },
    data: {
      isReview: isReviewed,
    },
  });

  return merchant;
};

/**
 * Add theme id to merchant's other settings installedThemeIds array if it's not already there
 * @param shop string
 * @param themeId string
 */
export const updateInstalledThemeIds = async (
  shop: string,
  themeId: number,
) => {
  const merchant = await prisma.merchant.findFirst({
    where: {
      shop: shop,
    },
  });

  if (!merchant) {
    throw new Error("Merchant not found");
  }

  const otherSettings =
    (merchant.otherSettings as unknown as OtherSettings) || {};

  const installedThemeIds = otherSettings.installedThemeIds || [];

  if (!installedThemeIds.includes(themeId)) {
    installedThemeIds.push(themeId);
  }

  await prisma.merchant.update({
    where: {
      id: merchant.id,
    },
    data: {
      otherSettings: {
        ...otherSettings,
        installedThemeIds,
      } as unknown as Prisma.JsonObject,
    },
  });
};

export const updateMerchantHasCustomization = async (
  shop: string,
  hasCustomization: boolean,
) => {
  const merchant = await prisma.merchant.update({
    where: { shop },
    data: {
      hasCustomization,
    },
  });

  return merchant;
};

export const updateMerchantHasPricingInstalled = async (
  shop: string,
  hasPricingInstalled: boolean,
) => {
  const merchant = await prisma.merchant.update({
    where: { shop },
    data: {
      hasPricingInstalled,
    },
  });

  return merchant;
};

export const updateMerchantEmail = async (shop: string, email: string) => {
  const merchant = await prisma.merchant.update({
    where: { shop },
    data: {
      email,
    },
  });

  return merchant;
};
export const updateMerchantHasDowngradeYearly = async (
  shop: string,
  hasDowngradeYearly: boolean,
) => {
  const merchant = await prisma.merchant.update({
    where: { shop },
    data: {
      hasDowngradeYearly,
    },
  });
  return merchant;
};

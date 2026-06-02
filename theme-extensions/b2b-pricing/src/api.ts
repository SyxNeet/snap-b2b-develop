import { createStorefrontApiClient } from "@shopify/storefront-api-client";
import {
  cartCreateGql,
  queryCartGql,
  queryProductsByIdsGql,
  updateCartAttributeGql,
} from "./graphql";
import type { LqCart, Product } from "./interfaces";

const { shop, storefront_access_token } = window.sb2bGlData;
const storefrontApiClient = createStorefrontApiClient({
  storeDomain: shop.permanent_domain,
  apiVersion: "2024-10",
  publicAccessToken: storefront_access_token,
});

const getProductByIds = async (productIds: string[]): Promise<Product[]> => {
  if (productIds.length === 0) return [];
  const { data, errors } = await storefrontApiClient.request(
    queryProductsByIdsGql,
    {
      variables: {
        ids: productIds,
        country: (window as any).Shopify?.country ?? "AR",
      },
    },
  );

  if (errors) {
    console.error(errors);
    throw new Error("Failed to fetch products");
  }

  return data.nodes
    .filter((node: any) => node)
    .map((node: any) => {
      const { id, variants, collections } = node;
      return {
        id,
        variants: variants.nodes.map((variant: any) => ({
          id: variant.id,
          price: +variant.price.amount,
          compareAtPrice: variant.compareAtPrice
            ? +variant.compareAtPrice.amount
            : undefined,
          productId: id,
          available: variant.availableForSale,
        })),
        collections: collections.nodes.map((collection: any) => collection.id),
      };
    });
};

async function getCart(): Promise<LqCart> {
  return await (await fetch("/cart.js?sb2b")).json();
}

async function getCartV2() {
  await storefrontApiClient.request(queryCartGql, {
    variables: {
      id: "gid://shopify/Cart/Z2NwLXVzLWVhc3QxOjAxSkM1OVo0WUJCMTJaN0ZCRUMzVEFRN01I?key=17b4c64e296087ebb4e7d5272bdcda6d",
    },
  });
}

async function updateCartAttributes(attributes: { [key: string]: any }) {
  return fetch((window as any).Shopify.routes.root + "cart/update.js?sb2b", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ attributes }),
  });
}

async function updateCartAttributesV2(
  attributes: { key: string; value: any }[],
) {
  try {
    await storefrontApiClient.request(updateCartAttributeGql, {
      variables: {
        cartId:
          "gid://shopify/Cart/Z2NwLXVzLWVhc3QxOjAxSkM3V1BCSlNYQVdKNlRHWEdTSkUwS0tU?key=96a9fa02c55faddbdcc36d5163b05b8a",
        attributes,
      },
    });
  } catch (error) {
    console.error("Error updating cart attributes:", error);
  }
}

const createCart = async (
  lines: any[],
  attributes: { key: string; value: string }[],
) => {
  const { data, errors } = await storefrontApiClient.request(cartCreateGql, {
    variables: {
      input: {
        lines,
        attributes,
      },
    },
  });

  if (errors) {
    console.error(errors);
    throw new Error("Failed to fetch products");
  }

  return data.cartCreate.cart.checkoutUrl;
};

export {
  getCart,
  getProductByIds,
  updateCartAttributes,
  getCartV2,
  updateCartAttributesV2,
  createCart,
};

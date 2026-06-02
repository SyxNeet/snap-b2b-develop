import { createStorefrontApiClient } from "@shopify/storefront-api-client";

const { shop, storefrontAccessToken } = window.snapB2bQuickOrderFormData;

const storefrontApiClient = createStorefrontApiClient({
  storeDomain: shop,
  apiVersion: "2024-10",
  publicAccessToken: storefrontAccessToken,
});

export default storefrontApiClient;

export const gidPrefix = {
  variant: "gid://shopify/ProductVariant/",
  product: "gid://shopify/Product/",
  collection: "gid://shopify/Collection/",
};

export const HIDE_PRICE_SELECTOR = [
  "[snap-b2b-hide-element]", // add this attribute to hide element
  ".product-form__quantity", // quantity input selector of default theme
  ".price__badge-sale", // badge sale selector of default theme
];

export const HIDE_ELEMENT_FOR_B2B_PRODUCT_SELECTOR =
  "[snap-b2b-hide-element-for-b2b-product]"; // Add this attribute to hide element for b2b product

export const CUSTOM_SHOW_ALL_PRICE = [
  {
    shop: "v1xkps-bq.myshopify.com",
    priceColor: "#737373",
    comparePriceColor: "#737373",
    priceWholesaleColor: "#000000",
  },
  {
    shop: "y1euyg-fy.myshopify.com",
    comparePriceColor: "#737373 !important",
    priceColor: "#EF2D2D !important",
    priceWholesaleColor: "#365A75 !important",
  },
];

/**
 * Shops that should hide the subscription block when in B2B context.
 * Empty array = hide for all shops when in B2B context.
 */
export const SHOPS_HIDE_SUBSCRIPTION_BLOCK = [
  "gloucester-biltong.myshopify.com",
];

export const HIDE_SUBSCRIPTION_BLOCK_SELECTOR = [".shopify_subscriptions_app_block"];

export const ALLOW_CHECKING_ERROR_FROM_OTHER_APPS = [
  "wh0e17-nk.myshopify.com"
];

export const SHOPS_BSS_OPTIS_INTEGRATION: string[] = ["the-inspired-stories.myshopify.com"];
export const SHOPS_DISABLE_CHECKOUT_BUTTON: string[] = ["seen-plus-heard.myshopify.com","cgfn5y-eu.myshopify.com", "v0xzke-xd.myshopify.com", "importations-tokusen.myshopify.com"];
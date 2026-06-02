import { QuantityBreakDiscount } from "../types";

const gql = String.raw;
export const queryProductsByIdsGql = gql`
  query getProductByIds($ids: [ID!]!, $country: CountryCode)
  @inContext(country: $country) {
    nodes(ids: $ids) {
      ... on Product {
        id
        variants(first: 250) {
          nodes {
            id
            price {
              amount
              currencyCode
            }
            compareAtPrice {
              amount
              currencyCode
            }
            availableForSale
          }
        }
        collections(first: 250) {
          nodes {
            id
          }
        }
      }
    }
  }
`;

class StorefrontApiClient {
  private storeFrontAccessToken: string;
  private storeDomain: string;
  private apiVersion: string;
  private url: string;

  constructor(
    storeFrontAccessToken: string,
    storeDomain: string,
    apiVersion: string,
  ) {
    this.storeFrontAccessToken = storeFrontAccessToken;
    this.storeDomain = storeDomain;
    this.apiVersion = apiVersion;
    this.url = `https://${this.storeDomain}/api/${this.apiVersion}/graphql.json`;
  }

  async request(query: string, variables: any) {
    const response = await fetch(this.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": this.storeFrontAccessToken,
      },
      body: JSON.stringify({
        query,
        variables,
      }),
    });
    const data = await response.json();
    if (data.errors) {
      console.error(data.errors);
      throw new Error("Failed to fetch products");
    }
    return data;
  }
}

const storefrontApiClient = new StorefrontApiClient(
  window.sb2bGlData.storefront_access_token,
  window.sb2bGlData.shop.permanent_domain,
  "2025-07",
);

export const getProductByIds = async (productIds: string[]) => {
  if (productIds.length === 0) return [];
  try {
    const data = await storefrontApiClient.request(queryProductsByIdsGql, {
      ids: productIds,
      country: (window as any).Shopify?.country ?? "AR",
    });

    const nodes = data?.data?.nodes ?? [];

    return nodes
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
          collections: collections.nodes.map(
            (collection: any) => collection.id,
          ),
        };
      });
  } catch (error) {
    console.error(error);
  }
};

export const getGId = (id: string | number | undefined | null) => {
  if (id === undefined || id === null) return "";
  return `gid://shopify/Product/${id}`;
};

export const checkProductConditions = (
  setting: QuantityBreakDiscount,
  productDetail: any,
) => {
  if (setting.applyProductType === "ALL_PRODUCTS") {
    if (!setting?.isExcludeProducts) {
      return true;
    }
    const excludeOption = setting?.excludeProductOption;
    const excludeValue = setting.excludeProductsValue;

    if (excludeOption == "SPECIFIC_PRODUCTS") {
      return !excludeValue?.some(
        (excludeProduct) => excludeProduct.id == productDetail.id,
      );
    }
    if (excludeOption == "SPECIFIC_COLLECTIONS") {
      return !excludeValue?.some(({ id }) =>
        productDetail.collections.some((collectionId: string) =>
          collectionId.includes(id),
        ),
      );
    }
  }
  if (setting.applyProductType === "SPECIFIC_PRODUCTS") {
    return setting.applyProductValue.some(
      (product: { id: string }) => product.id === productDetail.id,
    );
  }
  if (setting.applyProductType === "SPECIFIC_COLLECTIONS") {
    return productDetail.collections.some((collectionId: string) =>
      setting.applyProductValue.some((collectionCondition: { id: string }) => {
        return collectionId === collectionCondition.id;
      }),
    );
  }
  return false;
};

// shopifyGraphqlClient.ts

export interface ShopifyGraphQLRequest {
  query: string;
  variables?: Record<string, any>;
}

export interface ShopifyGraphQLResponse<T> {
  data?: T;
  errors?: any[];
}

export class ShopifyGraphQLClient {
  private shopDomain: string;
  private accessToken: string;
  private apiVersion: string;

  constructor(shopDomain: string, accessToken: string, apiVersion = "2025-04") {
    this.shopDomain = shopDomain;
    this.accessToken = accessToken;
    this.apiVersion = apiVersion;
  }

  async request<T = any>({
    query,
    variables,
  }: ShopifyGraphQLRequest): Promise<ShopifyGraphQLResponse<T>> {
    const url = `https://${this.shopDomain}/admin/api/${this.apiVersion}/graphql.json`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": this.accessToken,
      },
      body: JSON.stringify({
        query,
        variables,
      }),
    });

    if (!response.ok) {
      throw new Error(
        `Shopify API request failed: ${response.status} ${response.statusText}`,
      );
    }

    const result = await response.json();
    return result;
  }
}

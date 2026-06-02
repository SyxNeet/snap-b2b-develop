import type { ShopifyGraphQLClient } from "~/utils/shopifyGraphqlClient";
import { assertMetafieldsSetSuccess } from "./shopify-metafields.server";

const gql = String.raw;

export async function getAppInstallId(client: ShopifyGraphQLClient) {
  const query = gql`
    query {
      currentAppInstallation {
        id
      }
    }
  `;

  const response = await client.request({
    query,
  });

  return response?.data?.currentAppInstallation?.id;
}

interface UpsertMetafieldsParams {
  namespace: string;
  key: string;
  type: "json" | "single_line_text_field" | "boolean";
  value: any;
}

export async function upsertMetafields(
  client: ShopifyGraphQLClient,
  metafields: UpsertMetafieldsParams[],
) {
  const appInstallId = await getAppInstallId(client);

  if (!appInstallId) {
    throw new Error("App install ID not found");
  }

  const response = await client.request({
    query: gql`
      mutation MetafieldsSet($metafields: [MetafieldsSetInput!]!) {
        metafieldsSet(metafields: $metafields) {
          userErrors {
            field
            message
            code
          }
        }
      }
    `,
    variables: {
      metafields: metafields.map((metafield) => ({
        ...metafield,
        ownerId: appInstallId,
      })),
    },
  });

  const metafieldSummary = metafields
    .map((metafield) => {
      const valueLength =
        typeof metafield.value === "string" ? metafield.value.length : undefined;

      return `${metafield.namespace}.${metafield.key}${
        valueLength ? ` (valueLength=${valueLength})` : ""
      }`;
    })
    .join(", ");

  assertMetafieldsSetSuccess(response, `client batch upsert ${metafieldSummary}`);

  return response;
}

export async function updatePageMetafield(
  client: ShopifyGraphQLClient,
  pageId: string,
  data: any,
) {
  const response = await client.request({
    query: gql`
      mutation MetafieldsSet($metafields: [MetafieldsSetInput!]!) {
        metafieldsSet(metafields: $metafields) {
          userErrors {
            field
            message
            code
          }
        }
      }
    `,
    variables: {
      metafields: [
        {
          ownerId: pageId,
          namespace: "snap-b2b",
          key: "config",
          type: "json",
          value: JSON.stringify(data),
        },
      ],
    },
  });

  assertMetafieldsSetSuccess(
    response,
    `page ${pageId} snap-b2b.config (valueLength=${JSON.stringify(data).length})`,
  );

  return response;
}

import type { Graphql } from "~/utils/interface";

interface ShopifyGraphqlUserError {
  field?: string[] | null;
  message?: string | null;
  code?: string | null;
}

function formatFieldPath(field?: string[] | null) {
  if (!field || field.length === 0) {
    return "unknown";
  }

  return field.join(".");
}

function formatTopLevelGraphqlErrors(errors: any[] = []) {
  return errors
    .map((error) => {
      const path = Array.isArray(error?.path)
        ? ` path=${error.path.join(".")}`
        : "";
      return `${error?.message || "Unknown GraphQL error"}${path}`;
    })
    .join(" | ");
}

function formatMetafieldsSetUserErrors(
  userErrors: ShopifyGraphqlUserError[] = [],
) {
  return userErrors
    .map((error) => {
      const field = formatFieldPath(error.field);
      const code = error.code ? ` [${error.code}]` : "";
      return `${field}${code}: ${error.message || "Unknown user error"}`;
    })
    .join(" | ");
}

export function assertMetafieldsSetSuccess(result: any, context: string) {
  const topLevelErrors = Array.isArray(result?.errors) ? result.errors : [];
  const userErrors = Array.isArray(result?.data?.metafieldsSet?.userErrors)
    ? result.data.metafieldsSet.userErrors
    : [];

  if (topLevelErrors.length === 0 && userErrors.length === 0) {
    return;
  }

  const details = [
    topLevelErrors.length > 0
      ? `graphql=${formatTopLevelGraphqlErrors(topLevelErrors)}`
      : null,
    userErrors.length > 0
      ? `userErrors=${formatMetafieldsSetUserErrors(userErrors)}`
      : null,
  ]
    .filter(Boolean)
    .join(" | ");

  console.error(`[Shopify Metafields] ${context} failed`, {
    topLevelErrors,
    userErrors,
  });

  throw new Error(`[Shopify Metafields] ${context} failed: ${details}`);
}

export const getAppInstallId = async (graphql: any) => {
  const response = await (
    await graphql(`
      #graphql
      query {
        currentAppInstallation {
          id
        }
      }
    `)
  ).json();

  const appInstallId = response.data?.currentAppInstallation?.id;

  return appInstallId;
};

export const upsertAppMetafields = async ({
  graphql,
  namespace = "setting",
  key,
  value,
  type,
  shop = "",
}: {
  graphql: any;
  namespace?: string;
  key:
    | "setting-b2b-pricing"
    | "setting-registration-form"
    | "setting-quick-order-form"
    | "storefrontAccessToken"
    | "setting-hide-price"
    | "custom-setting"
    | "unit-price"
    | "setting-tax-display"
    | "setting-tax-exempt"
    | "setting-tax-exempt-form"
    | "shipping-rules"
    | "setting-tax-rate"
    | string;
  value: any;
  type: "json" | "single_line_text_field";
  shop?: string;
}) => {
  const appInstallId = await getAppInstallId(graphql);

  if (shop == "aqskin.myshopify.com") {
    console.log("appInstallId", appInstallId);
  }

  const resposne = await graphql(
    `
      #graphql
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
    {
      variables: {
        metafields: [
          {
            namespace,
            key,
            type,
            value,
            ownerId: appInstallId,
          },
        ],
      },
    },
  );

  const result = await resposne.json();
  const valueLength = typeof value === "string" ? value.length : undefined;

  assertMetafieldsSetSuccess(
    result,
    `upsert ${namespace}.${key}${valueLength ? ` (valueLength=${valueLength})` : ""}`,
  );

  if (shop == "aqskin.myshopify.com") {
    console.log("upsert app metafields", result);
  }
  return result;
};

export const upsertAppMetafieldsV2 = async ({
  graphql,
  metafields,
}: {
  graphql: Graphql;
  metafields: {
    namespace: string;
    key: string;
    value: any;
    type: "json" | "single_line_text_field" | "boolean";
  }[];
}) => {
  const appInstallId = await getAppInstallId(graphql);

  const response = await graphql(
    `
      #graphql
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
    {
      variables: {
        metafields: metafields.map((m) => ({
          ...m,
          ownerId: appInstallId,
        })),
      },
    },
  );

  const result = await response.json();

  const metafieldSummary = metafields
    .map((metafield) => {
      const valueLength =
        typeof metafield.value === "string"
          ? metafield.value.length
          : undefined;

      return `${metafield.namespace}.${metafield.key}${
        valueLength ? ` (valueLength=${valueLength})` : ""
      }`;
    })
    .join(", ");

  assertMetafieldsSetSuccess(result, `batch upsert ${metafieldSummary}`);

  return result;
};

/*
 * Huong mo rong: Pricing Sharding theo Manifest
 *
 * Mo ta:
 * - Thuat toan hien tai luu mot key pricing va tach JSON lon thanh cac chunk co dinh.
 * - De mo rong vuot qua suc chua hien tai, co the tach du lieu pricing thanh nhieu
 *   nhom shard (vi du: setting-b2b-pricing-s1, -s2, -s3...), moi nhom van duoc chunk.
 * - Mot metafield manifest nho se la nguon su that de xac dinh shard/chunk nao dang
 *   duoc kich hoat tren storefront.
 *
 * Neu trien khai theo huong nay, can:
 * - Luong ghi: sinh shards, chunk tung shard, va upsert bang nhieu request theo gioi
 *   han kich thuoc payload moi request.
 * - Manifest/versioning: chi publish manifest moi sau khi ghi thanh cong toan bo shard
 *   (2-phase publish) de tranh read du lieu dang do.
 * - Luong doc (Liquid/JS): doc manifest, tai shards theo dung thu tu, join/parse, merge
 *   thanh pricing_settings runtime, dong thoi giu fallback tuong thich voi co che key cu.
 * - Van hanh: bo sung cleanup cho shard cu va theo doi payload size, so chunk, loi parse,
 *   va thoi gian dong bo.
 */
const METAFIELD_CHUNK_SIZE = 1_500_000;
const METAFIELD_MAX_CHUNKS = 6; // Shopify metafield request <= 10MB

export const upsertAppMetafieldsV3 = async ({
  graphql,
  metafields,
}: {
  graphql: Graphql;
  metafields: {
    namespace: string;
    key: string;
    value: string;
    type: "json" | "single_line_text_field" | "boolean";
  }[];
}) => {
  const appInstallId = await getAppInstallId(graphql);

  // Expand large json metafields into control + chunk metafields
  const expanded: {
    namespace: string;
    key: string;
    type: string;
    value: string;
    ownerId: string;
  }[] = [];

  for (const m of metafields) {
    if (
      m.type === "json" &&
      typeof m.value === "string" &&
      m.value.length > METAFIELD_CHUNK_SIZE
    ) {
      const chunks: string[] = [];
      for (
        let offset = 0;
        offset < m.value.length;
        offset += METAFIELD_CHUNK_SIZE
      ) {
        chunks.push(m.value.slice(offset, offset + METAFIELD_CHUNK_SIZE));
      }

      if (chunks.length > METAFIELD_MAX_CHUNKS) {
        throw new Error(
          `[Shopify Metafields] ${m.namespace}.${m.key}: data too large ` +
            `(${m.value.length} chars, ${chunks.length} chunks needed, max is ${METAFIELD_MAX_CHUNKS})`,
        );
      }

      // Control metafield
      expanded.push({
        namespace: m.namespace,
        key: m.key,
        type: "json",
        value: JSON.stringify({ __chunked: true, totalChunks: chunks.length }),
        ownerId: appInstallId,
      });

      // Chunk metafields
      for (let i = 0; i < chunks.length; i++) {
        expanded.push({
          namespace: m.namespace,
          key: `${m.key}-chunk-${i}`,
          type: "json",
          value: JSON.stringify(chunks[i]),
          ownerId: appInstallId,
        });
      }
    } else {
      // Normal-sized metafield — pass through as-is
      expanded.push({ ...m, ownerId: appInstallId });
    }
  }

  // Batch send, 25 metafields per mutation
  const BATCH_SIZE = 25;
  const MAX_CONCURRENT = 3; // Limit concurrent requests to avoid rate limiting
  const totalBatches = Math.ceil(expanded.length / BATCH_SIZE);

  // Create batches
  const batches: typeof expanded[] = [];
  for (let i = 0; i < expanded.length; i += BATCH_SIZE) {
    batches.push(expanded.slice(i, i + BATCH_SIZE));
  }

  // Process batches with controlled concurrency
  for (let i = 0; i < batches.length; i += MAX_CONCURRENT) {
    const concurrentBatches = batches.slice(i, i + MAX_CONCURRENT);

    await Promise.all(
      concurrentBatches.map(async (batch, index) => {
        const batchNum = i + index + 1;
        const response = await graphql(
          `
            #graphql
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
          { variables: { metafields: batch } },
        );
        const result = await response.json();
        const summary = batch.map((mf) => mf.key).join(", ");
        assertMetafieldsSetSuccess(
          result,
          `V3 upsert batch ${batchNum}/${totalBatches} [${summary}]`,
        );
      }),
    );
  }
};

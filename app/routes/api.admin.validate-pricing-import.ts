import { json, type ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";
import { checkImportCapacity } from "~/services/b2b-pricing.server";
import type { MappedRow } from "~/utils/interfaces/import-pricing";

const gql = String.raw;

// How many variants to fetch per GraphQL request
const BATCH_SIZE = 50;

// Delay helper
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Execute a Shopify GraphQL call with throttle-aware retry
async function graphqlWithRetry(
  graphql: (query: string, options?: any) => Promise<any>,
  query: string,
  variables: Record<string, any>,
  maxAttempts = 5,
): Promise<any> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const response = await graphql(query, { variables });
    const data = await response.json();

    const throttled = (data.errors ?? []).some(
      (e: any) =>
        e?.extensions?.code === "THROTTLED" ||
        e?.message?.toLowerCase().includes("throttled"),
    );

    if (throttled) {
      const retryAfterMs = data.extensions?.cost?.throttleStatus?.restoreRate
        ? Math.ceil(1000 / data.extensions.cost.throttleStatus.restoreRate)
        : 500 * attempt;
      console.warn(
        `[validate-pricing] Throttled attempt ${attempt}/${maxAttempts}, retrying in ${retryAfterMs}ms`,
      );
      await delay(retryAfterMs);
      continue;
    }

    return data;
  }
  throw new Error(`GraphQL query throttled after ${maxAttempts} attempts`);
}

// Build a validated result from a found variant
function buildValidResult(
  row: MappedRow,
  variant: any,
  product: any,
): Record<string, any> {
  const priceNum = parseFloat(row.newPrice);
  if (isNaN(priceNum) || priceNum < 0) {
    return {
      valid: false,
      rowIndex: row.rowIndex,
      productTitle: product.title,
      variantTitle: variant.title,
      error: "Invalid price",
      currentPrice: variant.price,
      newPrice: row.newPrice,
    };
  }
  return {
    valid: true,
    rowIndex: row.rowIndex,
    productTitle: product.title,
    variantTitle: variant.title,
    currentPrice: variant.price,
    newPrice: priceNum.toFixed(2),
    productId: product.id,
    variantId: variant.id,
    variantSku: variant.sku,
  };
}

// Batch query for rows identified by variant GID
const NODES_QUERY = gql`
  query getVariantsByIds($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on ProductVariant {
        id
        title
        sku
        price
        product {
          id
          title
        }
      }
    }
  }
`;

async function validateIdRows(
  graphql: (query: string, options?: any) => Promise<any>,
  rows: MappedRow[],
): Promise<Map<number, Record<string, any>>> {
  const resultMap = new Map<number, Record<string, any>>();

  // Map identifier -> tất cả rows có cùng identifier (xử lý đúng duplicate)
  const rowsByVariantId = new Map<string, MappedRow[]>();
  for (const r of rows) {
    const key = String(r.variantIdentifier);
    if (!rowsByVariantId.has(key)) rowsByVariantId.set(key, []);
    rowsByVariantId.get(key)!.push(r);
  }

  const uniqueIds = Array.from(rowsByVariantId.keys());

  for (let i = 0; i < uniqueIds.length; i += BATCH_SIZE) {
    const batchIds = uniqueIds.slice(i, i + BATCH_SIZE);
    const batchRows = batchIds.flatMap((id) => rowsByVariantId.get(id)!);

    try {
      const data = await graphqlWithRetry(graphql, NODES_QUERY, {
        ids: batchIds,
      });
      const nodes: any[] = data.data?.nodes ?? [];

      for (const node of nodes) {
        if (!node?.id) continue;
        // Fan-out: set kết quả cho TẤT CẢ rows trùng identifier này
        const matchingRows = rowsByVariantId.get(node.id) ?? [];
        for (const row of matchingRows) {
          resultMap.set(
            row.rowIndex,
            buildValidResult(row, node, node.product),
          );
        }
      }
    } catch (err) {
      console.error("[validate-pricing] ID batch error:", err);
    }

    // Mark any rows in this batch that weren't found
    for (const row of batchRows) {
      if (!resultMap.has(row.rowIndex)) {
        resultMap.set(row.rowIndex, {
          valid: false,
          rowIndex: row.rowIndex,
          error: "Variant not found",
          newPrice: row.newPrice,
        });
      }
    }
  }

  return resultMap;
}

// Batch query for rows identified by SKU
const SKU_BATCH_QUERY = gql`
  query getVariantsBySku($query: String!) {
    productVariants(first: 50, query: $query) {
      nodes {
        id
        title
        sku
        price
        product {
          id
          title
        }
      }
    }
  }
`;

// Batch query for rows identified by Product ID (single-variant products)
const PRODUCT_NODES_QUERY = gql`
  query getProductsByIds($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on Product {
        id
        title
        variants(first: 2) {
          nodes {
            id
            title
            sku
            price
          }
        }
      }
    }
  }
`;

async function validateSkuRows(
  graphql: (query: string, options?: any) => Promise<any>,
  rows: MappedRow[],
): Promise<Map<number, Record<string, any>>> {
  const resultMap = new Map<number, Record<string, any>>();

  // Map SKU -> tất cả rows có cùng SKU (xử lý đúng duplicate)
  const rowsBySku = new Map<string, MappedRow[]>();
  for (const r of rows) {
    const key = String(r.variantIdentifier);
    if (!rowsBySku.has(key)) rowsBySku.set(key, []);
    rowsBySku.get(key)!.push(r);
  }

  // Dedupe: chỉ query Shopify 1 lần per unique SKU
  const uniqueSkus = Array.from(rowsBySku.keys());

  for (let i = 0; i < uniqueSkus.length; i += BATCH_SIZE) {
    const batchSkus = uniqueSkus.slice(i, i + BATCH_SIZE);
    const batchRows = batchSkus.flatMap((sku) => rowsBySku.get(sku)!);

    // "sku:A OR sku:B OR sku:C"
    const skuQuery = batchSkus.map((sku) => `sku:${sku}`).join(" OR ");

    try {
      const data = await graphqlWithRetry(graphql, SKU_BATCH_QUERY, {
        query: skuQuery,
      });
      const variants: any[] = data.data?.productVariants?.nodes ?? [];

      for (const variant of variants) {
        // Fan-out: set kết quả cho TẤT CẢ rows trùng SKU này
        const matchingRows = rowsBySku.get(variant.sku) ?? [];
        for (const row of matchingRows) {
          resultMap.set(
            row.rowIndex,
            buildValidResult(row, variant, variant.product),
          );
        }
      }
    } catch (err) {
      console.error("[validate-pricing] SKU batch error:", err);
    }

    // Mark any rows in this batch that weren't found
    for (const row of batchRows) {
      if (!resultMap.has(row.rowIndex)) {
        resultMap.set(row.rowIndex, {
          valid: false,
          rowIndex: row.rowIndex,
          error: "Variant not found",
          newPrice: row.newPrice,
        });
      }
    }
  }

  return resultMap;
}

// Validate rows identified by Product ID — only valid for single-variant products
async function validateProductIdRows(
  graphql: (query: string, options?: any) => Promise<any>,
  rows: MappedRow[],
): Promise<Map<number, Record<string, any>>> {
  const resultMap = new Map<number, Record<string, any>>();
  if (rows.length === 0) return resultMap;

  // Map productId -> all rows sharing that productId
  const rowsByProductId = new Map<string, MappedRow[]>();
  for (const r of rows) {
    const key = String(r.variantIdentifier);
    if (!rowsByProductId.has(key)) rowsByProductId.set(key, []);
    rowsByProductId.get(key)!.push(r);
  }

  const uniqueProductIds = Array.from(rowsByProductId.keys());

  for (let i = 0; i < uniqueProductIds.length; i += BATCH_SIZE) {
    const batchIds = uniqueProductIds.slice(i, i + BATCH_SIZE);
    const batchRows = batchIds.flatMap((id) => rowsByProductId.get(id)!);

    try {
      const data = await graphqlWithRetry(graphql, PRODUCT_NODES_QUERY, {
        ids: batchIds,
      });
      const nodes: any[] = data.data?.nodes ?? [];

      for (const product of nodes) {
        if (!product?.id) continue;
        const matchingRows = rowsByProductId.get(product.id) ?? [];
        const variantNodes: any[] = product.variants?.nodes ?? [];

        for (const row of matchingRows) {
          if (variantNodes.length !== 1) {
            resultMap.set(row.rowIndex, {
              valid: false,
              rowIndex: row.rowIndex,
              error:
                "Product has multiple variants — use Variant ID or SKU instead",
              newPrice: row.newPrice,
            });
          } else {
            const variant = variantNodes[0];
            resultMap.set(
              row.rowIndex,
              buildValidResult(row, variant, product),
            );
          }
        }
      }
    } catch (err) {
      console.error("[validate-pricing] ProductID batch error:", err);
    }

    // Mark any rows in this batch that weren't found
    for (const row of batchRows) {
      if (!resultMap.has(row.rowIndex)) {
        resultMap.set(row.rowIndex, {
          valid: false,
          rowIndex: row.rowIndex,
          error: "Product not found",
          newPrice: row.newPrice,
        });
      }
    }
  }

  return resultMap;
}

// Batch query for rows identified by Product Handle (single-variant products)
const PRODUCT_HANDLE_QUERY = gql`
  query getProductsByHandles($query: String!) {
    products(first: 50, query: $query) {
      nodes {
        id
        title
        handle
        variants(first: 2) {
          nodes {
            id
            title
            sku
            price
          }
        }
      }
    }
  }
`;

// Validate rows identified by Product Handle — only valid for single-variant products
async function validateProductHandleRows(
  graphql: (query: string, options?: any) => Promise<any>,
  rows: MappedRow[],
): Promise<Map<number, Record<string, any>>> {
  const resultMap = new Map<number, Record<string, any>>();
  if (rows.length === 0) return resultMap;

  // Map handle -> all rows sharing that handle
  const rowsByHandle = new Map<string, MappedRow[]>();
  for (const r of rows) {
    const key = String(r.variantIdentifier).toLowerCase();
    if (!rowsByHandle.has(key)) rowsByHandle.set(key, []);
    rowsByHandle.get(key)!.push(r);
  }

  const uniqueHandles = Array.from(rowsByHandle.keys());

  for (let i = 0; i < uniqueHandles.length; i += BATCH_SIZE) {
    const batchHandles = uniqueHandles.slice(i, i + BATCH_SIZE);
    const batchRows = batchHandles.flatMap((h) => rowsByHandle.get(h)!);

    // "handle:my-product OR handle:other-product"
    const handleQuery = batchHandles.map((h) => `handle:${h}`).join(" OR ");

    try {
      const data = await graphqlWithRetry(graphql, PRODUCT_HANDLE_QUERY, {
        query: handleQuery,
      });
      const products: any[] = data.data?.products?.nodes ?? [];

      for (const product of products) {
        if (!product?.handle) continue;
        const matchingRows = rowsByHandle.get(product.handle.toLowerCase()) ?? [];
        const variantNodes: any[] = product.variants?.nodes ?? [];

        for (const row of matchingRows) {
          if (variantNodes.length !== 1) {
            resultMap.set(row.rowIndex, {
              valid: false,
              rowIndex: row.rowIndex,
              error:
                "Product has multiple variants — use Variant ID or SKU instead",
              newPrice: row.newPrice,
            });
          } else {
            const variant = variantNodes[0];
            resultMap.set(
              row.rowIndex,
              buildValidResult(row, variant, product),
            );
          }
        }
      }
    } catch (err) {
      console.error("[validate-pricing] Handle batch error:", err);
    }

    // Mark any rows in this batch that weren't found
    for (const row of batchRows) {
      if (!resultMap.has(row.rowIndex)) {
        resultMap.set(row.rowIndex, {
          valid: false,
          rowIndex: row.rowIndex,
          error: "Product not found",
          newPrice: row.newPrice,
        });
      }
    }
  }

  return resultMap;
}

export async function action({ request }: ActionFunctionArgs) {
  const { admin, session } = await authenticate.admin(request);

  try {
    const body = await request.json();

    // Handle capacity check action
    if (body.actionType === "checkCapacity") {
      const { variantCount } = body as { actionType: string; variantCount: number };
      const result = await checkImportCapacity(session.shop, variantCount);
      return json(result);
    }

    // Default: validate rows
    const { rows } = body as { rows: MappedRow[] };

    // Reject rows with empty identifier immediately
    const emptyResultMap = new Map<number, Record<string, any>>();
    const validRows: MappedRow[] = [];
    for (const row of rows) {
      if (
        !row.variantIdentifier ||
        String(row.variantIdentifier).trim() === ""
      ) {
        emptyResultMap.set(row.rowIndex, {
          valid: false,
          rowIndex: row.rowIndex,
          error: "No identifier provided",
          newPrice: row.newPrice,
        });
      } else {
        validRows.push(row);
      }
    }

    // Split by identifier type
    const idRows = validRows.filter((r) => r.variantIdentifierType === "id");
    const skuRows = validRows.filter((r) => r.variantIdentifierType === "sku");
    const productIdRows = validRows.filter(
      (r) => r.variantIdentifierType === "productId",
    );
    const productHandleRows = validRows.filter(
      (r) => r.variantIdentifierType === "productHandle",
    );

    // Step 1: validate by Variant ID
    const idResultMap = await validateIdRows(admin.graphql.bind(admin), idRows);

    // Step 2: SKU validation — direct SKU rows + fallback from failed ID rows
    const skuFallbackRows: MappedRow[] = idRows
      .filter((r) => r.skuFallback && !idResultMap.get(r.rowIndex)?.valid)
      .map((r) => ({
        variantIdentifier: r.skuFallback!,
        variantIdentifierType: "sku" as const,
        newPrice: r.newPrice,
        rowIndex: r.rowIndex,
        productIdFallback: r.productIdFallback,
      }));

    const skuResultMap = await validateSkuRows(admin.graphql.bind(admin), [
      ...skuRows,
      ...skuFallbackRows,
    ]);

    // Step 3: Product ID validation — direct productId rows + fallback from
    // rows where both id and sku lookups failed but productIdFallback exists
    const productIdFallbackRows: MappedRow[] = [];

    for (const r of idRows) {
      if (!r.productIdFallback) continue;
      if (idResultMap.get(r.rowIndex)?.valid) continue;
      if (r.skuFallback && skuResultMap.get(r.rowIndex)?.valid) continue;
      productIdFallbackRows.push({
        variantIdentifier: r.productIdFallback,
        variantIdentifierType: "productId" as const,
        newPrice: r.newPrice,
        rowIndex: r.rowIndex,
      });
    }
    for (const r of skuRows) {
      if (!r.productIdFallback) continue;
      if (skuResultMap.get(r.rowIndex)?.valid) continue;
      productIdFallbackRows.push({
        variantIdentifier: r.productIdFallback,
        variantIdentifierType: "productId" as const,
        newPrice: r.newPrice,
        rowIndex: r.rowIndex,
      });
    }

    const productIdResultMap = await validateProductIdRows(
      admin.graphql.bind(admin),
      [...productIdRows, ...productIdFallbackRows],
    );

    // Step 4: Product Handle validation — direct productHandle rows + fallback
    // from rows where id/sku/productId lookups all failed but productHandleFallback exists
    const productHandleFallbackRows: MappedRow[] = [];

    const buildHandleFallbackRow = (r: MappedRow): MappedRow | null => {
      if (!r.productHandleFallback) return null;
      return {
        variantIdentifier: r.productHandleFallback,
        variantIdentifierType: "productHandle" as const,
        newPrice: r.newPrice,
        rowIndex: r.rowIndex,
      };
    };

    for (const r of idRows) {
      if (idResultMap.get(r.rowIndex)?.valid) continue;
      if (r.skuFallback && skuResultMap.get(r.rowIndex)?.valid) continue;
      if (r.productIdFallback && productIdResultMap.get(r.rowIndex)?.valid) continue;
      const fallback = buildHandleFallbackRow(r);
      if (fallback) productHandleFallbackRows.push(fallback);
    }
    for (const r of skuRows) {
      if (skuResultMap.get(r.rowIndex)?.valid) continue;
      if (r.productIdFallback && productIdResultMap.get(r.rowIndex)?.valid) continue;
      const fallback = buildHandleFallbackRow(r);
      if (fallback) productHandleFallbackRows.push(fallback);
    }
    for (const r of productIdRows) {
      if (productIdResultMap.get(r.rowIndex)?.valid) continue;
      const fallback = buildHandleFallbackRow(r);
      if (fallback) productHandleFallbackRows.push(fallback);
    }

    const productHandleResultMap = await validateProductHandleRows(
      admin.graphql.bind(admin),
      [...productHandleRows, ...productHandleFallbackRows],
    );

    // Merge results — priority: id success > sku success > productId success > first error
    const validationResults = rows.map((row) => {
      if (
        !row.variantIdentifier ||
        String(row.variantIdentifier).trim() === ""
      ) {
        return emptyResultMap.get(row.rowIndex)!;
      }
      const idResult = idResultMap.get(row.rowIndex);
      const skuResult = skuResultMap.get(row.rowIndex);
      const productIdResult = productIdResultMap.get(row.rowIndex);
      const productHandleResult = productHandleResultMap.get(row.rowIndex);

      if (idResult?.valid) return idResult;
      if (skuResult?.valid) return skuResult;
      if (productIdResult?.valid) return productIdResult;
      if (productHandleResult?.valid) return productHandleResult;

      return (
        productHandleResult ??
        productIdResult ??
        skuResult ??
        idResult ?? {
          valid: false,
          rowIndex: row.rowIndex,
          error: "Validation error",
          newPrice: row.newPrice,
        }
      );
    });

    const validCount = validationResults.filter((r) => r.valid).length;
    const invalidCount = validationResults.filter((r) => !r.valid).length;

    return json({
      success: true,
      results: validationResults,
      summary: {
        total: validationResults.length,
        valid: validCount,
        invalid: invalidCount,
      },
    });
  } catch (error) {
    console.error("Error validating pricing data:", error);
    return json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Validation failed",
      },
      { status: 500 },
    );
  }
}

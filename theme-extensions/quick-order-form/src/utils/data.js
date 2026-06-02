import {
  cartCheckoutUrlQuery,
  cartCreateGql,
  queryAllCollections,
  queryAllProducts,
  queryCollections,
  queryProductVariantsPage,
  queryProductsByIds,
  queryProductCollectionsByIds,
  queryProductsInCollection,
  searchProductQuery,
} from "./query";
import storefrontApiClient from "./storefrontApiClient";

const CACHE_TTL = 15 * 60 * 1000; // 15 minutes
const memoryCache = new Map();

const getFromStorage = (key) => {
  try {
    const item = localStorage.getItem(key);
    if (!item) return null;
    const record = JSON.parse(item);
    if (new Date().getTime() > record.expiry) {
      localStorage.removeItem(key);
      return null;
    }
    return record.data;
  } catch (e) {
    return null;
  }
};

const saveToStorage = (key, data) => {
  try {
    const record = {
      data: data,
      expiry: new Date().getTime() + CACHE_TTL,
    };
    localStorage.setItem(key, JSON.stringify(record));
  } catch (e) {
    console.warn("LocalStorage quota exceeded", e);
  }
};

// Generic Caching Wrapper: Memory -> LocalStorage -> Network
export const withCache = async (key, fetcherFn) => {
  // 1. Check Memory Cache (Fastest)
  if (memoryCache.has(key)) {
    return memoryCache.get(key);
  }

  // 2. Check LocalStorage (Fast/Persistent)
  const cachedData = getFromStorage(key);
  if (cachedData) {
    memoryCache.set(key, cachedData); // Hydrate memory cache
    return cachedData;
  }

  // 3. Network Fetch
  const data = await fetcherFn();

  // 4. Save to Caches
  if (data) {
    memoryCache.set(key, data);
    saveToStorage(key, data);
  }

  return data;
};

export const getCartCheckOutUrl = async (cartToken) => {
  const { data, errors } = await storefrontApiClient.request(
    cartCheckoutUrlQuery,
    {
      variables: {
        id: "gid://shopify/Cart/" + cartToken,
      },
    },
  );

  if (errors) {
    console.error(errors);
    throw new Error("Failed to fetch checkout url");
  }

  return data.cart.checkoutUrl;
};

export const getProductsInCollection = async ({
  collectionId,
  productsFirst,
  productsLast,
  productsAfter,
  productsBefore,
}) => {
  const { data, errors } = await storefrontApiClient.request(
    queryProductsInCollection,
    {
      variables: {
        collectionId,
        productsFirst,
        productsLast,
        productsAfter,
        productsBefore,
        country: window.Shopify?.country ?? "AR",
      },
    },
  );

  if (errors) {
    console.error(errors);
    throw new Error("Failed to fetch products in collection");
  }

  return data.collection.products;
};

export const getCollections = async (collectionIds = [], query = null) => {
  // Case 1: Fetch specific collections by ID
  if (Array.isArray(collectionIds) && collectionIds.length > 0) {
    const cacheKey = `QOF_COLLECTIONS_${collectionIds.slice().sort().join("_")}`;
    return withCache(cacheKey, async () => {
      // Function to split array into chunks
      const chunkArray = (array, size) => {
        const chunked = [];
        for (let i = 0; i < array.length; i += size) {
          chunked.push(array.slice(i, i + size));
        }
        return chunked;
      };

      // Shopify limits node queries to 250 items
      const chunks = chunkArray(collectionIds, 250);

      try {
        const promises = chunks.map((chunkIds) =>
          storefrontApiClient.request(queryCollections, {
            variables: {
              ids: chunkIds,
            },
          }),
        );

        const results = await Promise.all(promises);

        // Merge results from all chunks
        return results.flatMap((result) => {
          if (result.errors) {
            console.error(result.errors);
            throw new Error("Failed to fetch collections chunk");
          }
          return result.data.nodes;
        });
      } catch (error) {
        console.error(error);
        throw new Error("Failed to fetch collections");
      }
    });
  }

  // Case 2: Fetch all collections with pagination
  const cacheKeyAll = `QOF_ALL_COLLECTIONS_${query || "default"}`;

  return withCache(cacheKeyAll, async () => {
    let allNodes = [];
    let hasNextPage = true;
    let cursor = null;

    try {
      while (hasNextPage) {
        const { data, errors } = await storefrontApiClient.request(
          queryAllCollections,
          {
            variables: {
              query,
              first: 250,
              after: cursor,
            },
          },
        );

        if (errors) {
          console.error(errors);
          throw new Error("Failed to fetch all collections");
        }

        const { edges, pageInfo } = data.collections;
        allNodes = allNodes.concat(edges.map((edge) => edge.node));
        hasNextPage = pageInfo.hasNextPage;
        cursor = pageInfo.endCursor;
      }

      return allNodes;
    } catch (error) {
      console.error(error);
      throw new Error("Failed to fetch all collections");
    }
  });
};

export const getAllProducts = async ({
  productsFirst,
  productsLast,
  productsAfter,
  productsBefore,
  productTitle,
}) => {
  const { data, errors } = await storefrontApiClient.request(queryAllProducts, {
    variables: {
      productsFirst,
      productsLast,
      productsAfter,
      productsBefore,
      productTitle,
      country: window.Shopify?.country ?? "AR",
    },
  });

  if (errors) {
    console.error(errors);
    throw new Error("Failed to fetch products");
  }

  return data.products;
};

const VARIANT_PAGE_SIZE = 250;

async function mergeAdditionalVariantPages(product) {
  const v = product?.variants;
  if (!v?.nodes?.length) return product;
  let nodes = [...v.nodes];
  let hasNext = v.pageInfo?.hasNextPage;
  let after = v.pageInfo?.endCursor;
  if (nodes.length < VARIANT_PAGE_SIZE || !hasNext) {
    return {
      ...product,
      variants: { nodes },
    };
  }
  while (hasNext && after) {
    const { data, errors } = await storefrontApiClient.request(
      queryProductVariantsPage,
      {
        variables: {
          id: product.id,
          after,
          country: window.Shopify?.country ?? "AR",
        },
      },
    );
    if (errors) {
      console.error(errors);
      break;
    }
    const next = data?.product?.variants;
    if (!next?.nodes?.length) break;
    nodes = nodes.concat(next.nodes);
    hasNext = next.pageInfo?.hasNextPage;
    after = next.pageInfo?.endCursor;
  }
  return {
    ...product,
    variants: { nodes },
  };
}

export const fetchProductsByIdsWithNullSlots = async (productIds) => {
  if (!productIds?.length) return [];

  const { data, errors } = await storefrontApiClient.request(
    queryProductsByIds,
    {
      variables: {
        ids: productIds.map((id) => "gid://shopify/Product/" + id),
        country: window.Shopify?.country ?? "AR",
      },
    },
  );

  if (errors) {
    console.error(errors);
    throw new Error("Failed to fetch products");
  }

  const nodes = data.nodes ?? [];
  const merged = await Promise.all(
    nodes.map((item) =>
      item === null ? Promise.resolve(null) : mergeAdditionalVariantPages(item),
    ),
  );
  return merged;
};

export const getProductByIds = async (productIds) => {
  const merged = await fetchProductsByIdsWithNullSlots(productIds);
  return merged
    .filter((item) => item !== null)
    .map((item) => ({
      node: item,
    }));
};

export const fetchProductCollectionsByIdsWithNullSlots = async (productIds) => {
  if (!productIds?.length) return [];

  const { data, errors } = await storefrontApiClient.request(
    queryProductCollectionsByIds,
    {
      variables: {
        ids: productIds.map((id) => "gid://shopify/Product/" + id),
        country: window.Shopify?.country ?? "AR",
      },
    },
  );

  if (errors) {
    console.error(errors);
    throw new Error("Failed to fetch product collections");
  }

  return data.nodes ?? [];
};

export const getProductCollectionsByIds = async (productIds) => {
  const merged = await fetchProductCollectionsByIdsWithNullSlots(productIds);
  return merged
    .filter((item) => item !== null)
    .map((item) => ({
      node: item,
    }));
};

/** IDs per Storefront `nodes(ids:)` request; keep moderate because each product may trigger extra variant fetches. */
const RESOLVED_CATALOG_ID_BATCH_SIZE = 50;

/**
 * Fills a "page" with up to `productsPerPage` resolved products by walking the ID list
 * forward until enough non-null products are collected (skips draft/unpublished IDs).
 * Returns the next catalog ID index for the following page.
 */
export const fetchResolvedCatalogProductPage = async ({
  idList,
  startIndex,
  productsPerPage,
}) => {
  const n = idList.length;
  const perPage = Math.max(0, productsPerPage | 0);
  let start = startIndex | 0;
  if (start < 0) start = 0;
  if (start >= n || perPage === 0) {
    return { products: [], nextStartIndex: n };
  }

  const collected = [];
  let idx = start;
  let lastConsumedExclusive = start;

  while (collected.length < perPage && idx < n) {
    const batch = idList.slice(idx, idx + RESOLVED_CATALOG_ID_BATCH_SIZE);
    if (batch.length === 0) break;

    const ordered = await fetchProductsByIdsWithNullSlots(batch);
    let filledPage = false;
    for (let i = 0; i < ordered.length; i++) {
      if (ordered[i] !== null) {
        collected.push({ node: ordered[i] });
        if (collected.length >= perPage) {
          lastConsumedExclusive = idx + i + 1;
          filledPage = true;
          break;
        }
      }
    }
    if (filledPage) break;

    idx += batch.length;
    lastConsumedExclusive = idx;
  }

  return {
    products: collected.slice(0, perPage),
    nextStartIndex: lastConsumedExclusive,
  };
};

export const searchProduct = async (productTitle) => {
  const { data, errors } = await storefrontApiClient.request(
    searchProductQuery,
    {
      variables: {
        productTitle,
        country: window.Shopify?.country ?? "AR",
      },
    },
  );

  if (errors) {
    console.error(errors);
    throw new Error("Failed to fetch products");
  }

  return data.products;
};

export const createCart = async (lines, attributes) => {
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

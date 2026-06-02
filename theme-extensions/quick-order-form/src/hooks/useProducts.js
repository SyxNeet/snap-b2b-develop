import { useEffect, useMemo, useRef, useState } from "react";
import {
  getAllProducts,
  fetchResolvedCatalogProductPage,
  getCollections,
  getProductByIds,
  getProductCollectionsByIds,
  getProductsInCollection,
  searchProduct,
  withCache,
} from "../utils/data";
import { modifyPriceProducts } from "../utils/utils";

const PRODUCT_CHUNK_SIZE = 250;

function productIdToNumericString(id) {
  if (id == null) return null;
  if (typeof id === "number" && Number.isFinite(id)) return String(id);
  const s = String(id);
  return s.includes("/") ? (s.split("/").pop() ?? null) : s;
}

function toCollectionGid(input) {
  const raw = input?.id != null ? String(input.id) : String(input ?? "");
  if (!raw) return null;
  if (raw.startsWith("gid://shopify/Collection/")) return raw;
  const tail = raw.includes("/") ? (raw.split("/").pop() ?? "") : raw;
  return /^\d+$/.test(tail) ? `gid://shopify/Collection/${tail}` : null;
}

// defaultToFirstWhenEmpty: SPECIFIC_COLLECTIONS has no "All" row — pick first list item when none selected.
function getNextSelectedCollection(current, list, options = {}) {
  const { defaultToFirstWhenEmpty = false } = options;
  if (!Array.isArray(list) || list.length === 0) return "";
  if (current && list.some((item) => item.id === current)) return current;
  if (!current && !defaultToFirstWhenEmpty) return "";
  return list[0].id;
}

async function forEachProductChunk(
  productIds,
  onRows,
  fetcher = getProductByIds,
) {
  for (let i = 0; i < productIds.length; i += PRODUCT_CHUNK_SIZE) {
    const chunk = productIds.slice(i, i + PRODUCT_CHUNK_SIZE);
    const rows = await fetcher(chunk);
    await onRows(rows);
  }
}

function collectCollections(rows, map) {
  rows.forEach((product) => {
    if (product.node?.collections?.nodes?.length > 0) {
      product.node.collections.nodes.forEach((collection) => {
        if (!map.has(collection.id)) {
          map.set(collection.id, {
            id: collection.id,
            title: collection.title,
          });
        }
      });
    }
  });
}

function collectCollectionProductIds(rows, map) {
  rows.forEach((product) => {
    const pid = productIdToNumericString(product.node?.id);
    if (!pid) return;
    const nodes = product.node?.collections?.nodes;
    if (!Array.isArray(nodes) || nodes.length === 0) return;
    nodes.forEach((collection) => {
      if (!collection?.id) return;
      const bucket = map.get(collection.id) ?? [];
      bucket.push(pid);
      map.set(collection.id, bucket);
    });
  });
}

export const usePaginationProducts = ({
  applyProductType,
  applyProductValue,
  productsPerPage,
  b2bPricingConfig,
  resolvedCatalog,
}) => {
  const getInitialCollection = () => {
    return "";
  };

  const collectionId = getInitialCollection();
  const [isFetchingProducts, setIsLoading] = useState(true);
  const [pageInfo, setPageInfo] = useState({
    hasNextPage: false,
    hasPreviousPage: false,
  });
  const [products, setProducts] = useState([]);
  const [collections, setCollections] = useState([]);
  const [selectedCollection, setSelectedCollection] = useState(collectionId);
  const [searchValue, setSearchValue] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [collectionFilteredProductIds, setCollectionFilteredProductIds] =
    useState(null);
  const [isCollectionMapLoading, setIsCollectionMapLoading] = useState(false);
  const originalCollectionsRef = useRef([]);
  const collectionProductIdsMapRef = useRef(new Map());
  const onlyB2BCollectionCacheRef = useRef(new Map());
  const resolvedCatalogPageStartIdIndexRef = useRef({ 1: 0 });
  const currentPageRef = useRef(1);
  currentPageRef.current = currentPage;
  let paginatedProducts = [];

  /**
   * Stable key so the refetch effect does not run on every parent re-render when
   * `resolvedCatalog` is a new object reference with the same catalog data.
   * Otherwise `setCurrentPage(1)` runs after every Next click and the list stays on page 1.
   */
  const resolvedCatalogFallbackIdsKey = useMemo(() => {
    const c = resolvedCatalog;
    if (!c) return "";
    // When catalog has an update timestamp, avoid expensive stringify of large id lists.
    if (c.qofCatalogUpdatedAt) return "";
    return JSON.stringify(c.productIds ?? null);
  }, [resolvedCatalog?.qofCatalogUpdatedAt, resolvedCatalog?.productIds]);

  const resolvedCatalogEffectKey = useMemo(() => {
    const c = resolvedCatalog;
    if (!c) return "";
    return `${c.qofCatalogUpdatedAt ?? ""}|${Boolean(c.hasAllProducts)}|${resolvedCatalogFallbackIdsKey}`;
  }, [
    resolvedCatalog?.qofCatalogUpdatedAt,
    resolvedCatalog?.hasAllProducts,
    resolvedCatalogFallbackIdsKey,
  ]);

  const fetchProducts = async ({
    productsAfter,
    productsBefore,
    productsFirst,
    productsLast,
    selectedCollection = collectionId,
    currentPage = 1,
    searchValue,
  }) => {
    setIsLoading(true);
    try {
      let data;
      let totalPages;

      switch (applyProductType) {
        case "ALL_PRODUCTS":
          if (selectedCollection) {
            if (searchValue) {
              data = await searchProduct(searchValue);
              const filteredProducts = data.edges.filter((item) =>
                item.node.collections.nodes.some(
                  (collection) => collection.id === selectedCollection,
                ),
              );
              const products = modifyPriceProducts(
                filteredProducts,
                b2bPricingConfig,
              );
              setProducts(products);
              setPageInfo(data.pageInfo);
            } else {
              data = await getProductsInCollection({
                collectionId: selectedCollection,
                productsFirst,
                productsLast,
                productsAfter: productsAfter,
                productsBefore: productsBefore,
              });
              setProducts(modifyPriceProducts(data.edges, b2bPricingConfig));
              setPageInfo(data.pageInfo);
            }
          } else {
            data = await getAllProducts({
              productsFirst,
              productsLast,
              productsAfter: productsAfter,
              productsBefore: productsBefore,
              productTitle: searchValue,
            });

            setProducts(modifyPriceProducts(data.edges, b2bPricingConfig));
            setPageInfo(data.pageInfo);
          }
          break;
        case "SPECIFIC_COLLECTIONS":
          if (searchValue) {
            data = await searchProduct(searchValue);
            // If selectedCollection is not set, we don't show anything if showAll would be false
            if (selectedCollection) {
              const filteredProducts = data.edges.filter((item) =>
                item.node.collections.nodes.some(
                  (collection) => collection.id === selectedCollection,
                ),
              );
              setProducts(
                modifyPriceProducts(filteredProducts, b2bPricingConfig),
              );
            } else {
              setProducts([]);
            }
          }

          if (!searchValue) {
            if (selectedCollection) {
              data = await getProductsInCollection({
                collectionId: selectedCollection,
                productsFirst,
                productsLast,
                productsAfter: productsAfter,
                productsBefore: productsBefore,
              });
              setProducts(modifyPriceProducts(data.edges, b2bPricingConfig));
              setPageInfo(data.pageInfo);
            } else {
              // If no collection selected and we are in SPECIFIC_COLLECTIONS, show empty
              setProducts([]);
              setPageInfo({ hasNextPage: false, hasPreviousPage: false });
            }
          }
          break;
        case "SPECIFIC_PRODUCTS":
          // pagination products
          data = await getProductByIds(applyProductValue).then((data) => {
            return data.filter((item) => {
              const matchesSearch = item.node?.title
                ?.toLowerCase()
                .includes(searchValue.toLowerCase());
              const matchesCollection =
                !selectedCollection ||
                item.node?.collections?.nodes?.some(
                  (col) => col.id === selectedCollection,
                );
              return matchesSearch && matchesCollection;
            });
          });

          totalPages = Math.ceil(data.length / productsPerPage);

          paginatedProducts = paginateArray(data, productsPerPage, currentPage);

          setPageInfo({
            hasNextPage: currentPage < totalPages,
            hasPreviousPage: currentPage > 1,
          });
          setProducts(modifyPriceProducts(paginatedProducts, b2bPricingConfig));
          break;
        case "ONLY_B2B_PRICING": {
          const cat = resolvedCatalog;
          if (
            !cat ||
            (cat.hasAllProducts === false &&
              (!Array.isArray(cat.productIds) || cat.productIds.length === 0))
          ) {
            setProducts([]);
            setPageInfo({ hasNextPage: false, hasPreviousPage: false });
            break;
          }

          if (cat.hasAllProducts) {
            if (selectedCollection) {
              if (searchValue) {
                data = await searchProduct(searchValue);
                const filteredProducts = data.edges.filter((item) =>
                  item.node.collections.nodes.some(
                    (collection) => collection.id === selectedCollection,
                  ),
                );
                const productsOut = modifyPriceProducts(
                  filteredProducts,
                  b2bPricingConfig,
                );
                setProducts(productsOut);
                setPageInfo(data.pageInfo);
              } else {
                data = await getProductsInCollection({
                  collectionId: selectedCollection,
                  productsFirst,
                  productsLast,
                  productsAfter: productsAfter,
                  productsBefore: productsBefore,
                });
                setProducts(modifyPriceProducts(data.edges, b2bPricingConfig));
                setPageInfo(data.pageInfo);
              }
            } else {
              data = await getAllProducts({
                productsFirst,
                productsLast,
                productsAfter: productsAfter,
                productsBefore: productsBefore,
                productTitle: searchValue,
              });
              setProducts(modifyPriceProducts(data.edges, b2bPricingConfig));
              setPageInfo(data.pageInfo);
            }
            break;
          }

          const idListRaw = cat.productIds || [];
          const idList = idListRaw.map((x) => String(x));
          const idSet = new Set(idList);

          if (searchValue) {
            data = await searchProduct(searchValue);
            let filtered = data.edges.filter((item) => {
              const pid = productIdToNumericString(item.node?.id);
              return pid && idSet.has(pid);
            });
            if (selectedCollection) {
              filtered = filtered.filter((item) =>
                item.node.collections.nodes.some(
                  (collection) => collection.id === selectedCollection,
                ),
              );
            }
            totalPages = Math.ceil(filtered.length / productsPerPage);
            paginatedProducts = paginateArray(
              filtered,
              productsPerPage,
              currentPage,
            );
            setPageInfo({
              hasNextPage: currentPage < totalPages,
              hasPreviousPage: currentPage > 1,
            });
            setProducts(
              modifyPriceProducts(paginatedProducts, b2bPricingConfig),
            );
            break;
          }

          /** Full catalog or IDs that belong to the selected collection (pre-filtered). */
          const resolvedFiltered = collectionFilteredProductIds;
          const effectiveIdList = selectedCollection
            ? resolvedFiltered
            : idList;
          if (selectedCollection && resolvedFiltered === null) {
            setProducts([]);
            setPageInfo({ hasNextPage: false, hasPreviousPage: false });
            break;
          }
          if (
            selectedCollection &&
            Array.isArray(resolvedFiltered) &&
            resolvedFiltered.length === 0
          ) {
            setProducts([]);
            setPageInfo({ hasNextPage: false, hasPreviousPage: false });
            break;
          }

          const listForPaging =
            effectiveIdList !== undefined && effectiveIdList !== null
              ? effectiveIdList
              : idList;
          const startIdx =
            resolvedCatalogPageStartIdIndexRef.current[currentPage] ?? 0;
          if (startIdx >= listForPaging.length) {
            setProducts([]);
            setPageInfo({
              hasNextPage: false,
              hasPreviousPage: currentPage > 1,
            });
            break;
          }
          const { products: sliceRows, nextStartIndex } =
            await fetchResolvedCatalogProductPage({
              idList: listForPaging,
              startIndex: startIdx,
              productsPerPage,
            });
          resolvedCatalogPageStartIdIndexRef.current[currentPage + 1] =
            nextStartIndex;
          data = sliceRows;
          setPageInfo({
            hasNextPage: nextStartIndex < listForPaging.length,
            hasPreviousPage: currentPage > 1,
          });
          setProducts(modifyPriceProducts(data, b2bPricingConfig));
          break;
        }
        default:
          break;
      }
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const usesGraphqlCursorForPage = () => {
    if (applyProductType === "ALL_PRODUCTS") {
      return !searchValue;
    }
    if (applyProductType === "SPECIFIC_COLLECTIONS") {
      return !searchValue && Boolean(selectedCollection);
    }
    if (applyProductType === "ONLY_B2B_PRICING") {
      return Boolean(resolvedCatalog?.hasAllProducts);
    }
    return false;
  };

  const nextPage = async () => {
    if (usesGraphqlCursorForPage()) {
      const last = products[products.length - 1];
      if (!last?.cursor) return;
      const nextPageNum = currentPageRef.current + 1;
      setCurrentPage(nextPageNum);
      await fetchProducts({
        productsAfter: last.cursor,
        productsFirst: productsPerPage,
        selectedCollection,
        currentPage: nextPageNum,
        searchValue,
      });
      return;
    }

    const nextPageNum = currentPageRef.current + 1;
    setCurrentPage(nextPageNum);
    await fetchProducts({
      productsAfter: null,
      productsBefore: null,
      productsFirst: productsPerPage,
      selectedCollection,
      currentPage: nextPageNum,
      searchValue,
    });
  };

  const prevPage = async () => {
    if (usesGraphqlCursorForPage()) {
      const first = products[0];
      if (!first?.cursor) return;
      const prevPageNum = Math.max(1, currentPageRef.current - 1);
      setCurrentPage(prevPageNum);
      await fetchProducts({
        productsBefore: first.cursor,
        productsLast: productsPerPage,
        selectedCollection,
        currentPage: prevPageNum,
        searchValue,
      });
      return;
    }

    const prevPageNum = Math.max(1, currentPageRef.current - 1);
    setCurrentPage(prevPageNum);
    await fetchProducts({
      productsAfter: null,
      productsBefore: null,
      productsFirst: productsPerPage,
      selectedCollection,
      currentPage: prevPageNum,
      searchValue,
    });
  };

  useEffect(() => {
    const cat = resolvedCatalog;
    const skipUntilB2bCollectionIdsReady =
      applyProductType === "ONLY_B2B_PRICING" &&
      cat &&
      !cat.hasAllProducts &&
      Array.isArray(cat.productIds) &&
      cat.productIds.length > 0 &&
      Boolean(selectedCollection) &&
      !searchValue;

    if (skipUntilB2bCollectionIdsReady) {
      return;
    }

    setCurrentPage(1);
    currentPageRef.current = 1;
    resolvedCatalogPageStartIdIndexRef.current = { 1: 0 };
    fetchProducts({
      productsAfter: null,
      productsBefore: null,
      productsFirst: productsPerPage,
      selectedCollection,
      searchValue,
      currentPage: 1,
    });
  }, [
    selectedCollection,
    searchValue,
    resolvedCatalogEffectKey,
    applyProductType,
  ]);

  useEffect(() => {
    if (applyProductType !== "ONLY_B2B_PRICING") return;
    const cat = resolvedCatalog;
    if (!cat || cat.hasAllProducts || !cat.productIds?.length) return;
    if (!selectedCollection || searchValue) return;
    if (collectionFilteredProductIds === null) return;

    setCurrentPage(1);
    currentPageRef.current = 1;
    resolvedCatalogPageStartIdIndexRef.current = { 1: 0 };
    fetchProducts({
      productsAfter: null,
      productsBefore: null,
      productsFirst: productsPerPage,
      selectedCollection,
      searchValue,
      currentPage: 1,
    });
  }, [
    collectionFilteredProductIds,
    applyProductType,
    selectedCollection,
    searchValue,
    resolvedCatalogEffectKey,
  ]);

  useEffect(() => {
    if (applyProductType !== "ONLY_B2B_PRICING") {
      setCollectionFilteredProductIds(null);
      setIsCollectionMapLoading(false);
      collectionProductIdsMapRef.current = new Map();
      onlyB2BCollectionCacheRef.current.clear();
      return;
    }

    const cat = resolvedCatalog;
    if (!cat?.productIds?.length || cat.hasAllProducts) {
      setCollectionFilteredProductIds(null);
      setIsCollectionMapLoading(false);
      collectionProductIdsMapRef.current = new Map();
      onlyB2BCollectionCacheRef.current.clear();
      return;
    }

    if (!selectedCollection) {
      setCollectionFilteredProductIds(null);
      return;
    }

    if (isCollectionMapLoading) {
      setCollectionFilteredProductIds(null);
      return;
    }

    const cached = collectionProductIdsMapRef.current.get(selectedCollection);
    setCollectionFilteredProductIds(Array.isArray(cached) ? cached : []);
  }, [
    applyProductType,
    resolvedCatalogEffectKey,
    selectedCollection,
    isCollectionMapLoading,
  ]);

  const searchCollection = (query) => {
    // Client-side filtering for ALL cases (ALL_PRODUCTS, SPECIFIC_COLLECTIONS, SPECIFIC_PRODUCTS)
    // This leverages the cached "All Collections" data for instant search and zero network overhead.
    const masterList = originalCollectionsRef.current;

    if (!query) {
      setCollections(masterList);
    } else {
      const lowerQuery = query.toLowerCase();
      const filtered = masterList.filter((c) =>
        c.title.toLowerCase().includes(lowerQuery),
      );
      setCollections(filtered);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const syncCollections = async () => {
      if (applyProductType === "SPECIFIC_COLLECTIONS") {
        try {
          const gids = Array.isArray(applyProductValue)
            ? applyProductValue
                .map((item) => toCollectionGid(item))
                .filter(Boolean)
            : [];
          const data = await getCollections(gids, null);
          if (cancelled) return;
          setCollections(data);
          originalCollectionsRef.current = data;
          setSelectedCollection((current) =>
            getNextSelectedCollection(current, data, {
              defaultToFirstWhenEmpty: true,
            }),
          );
        } catch (error) {
          console.error(error);
        }
        return;
      }

      if (applyProductType === "ALL_PRODUCTS") {
        try {
          const data = await getCollections([], null);
          if (cancelled) return;
          setCollections(data);
          originalCollectionsRef.current = data; // Store full list for client-side search
          setSelectedCollection((current) =>
            getNextSelectedCollection(current, data),
          );
        } catch (error) {
          console.error(error);
        }
        return;
      }

      if (applyProductType === "SPECIFIC_PRODUCTS") {
        const cacheKey = `QOF_EXTRACTED_COLLS_${applyProductValue.slice().sort().join("_")}`;
        try {
          const list = await withCache(cacheKey, async () => {
            const data = await getProductCollectionsByIds(applyProductValue);
            const extractedCollectionsMap = new Map();
            collectCollections(data, extractedCollectionsMap);
            return Array.from(extractedCollectionsMap.values());
          });
          if (cancelled) return;
          setCollections(list);
          originalCollectionsRef.current = list;
          setSelectedCollection((current) =>
            getNextSelectedCollection(current, list),
          );
        } catch (error) {
          console.error(error);
        }
        return;
      }

      if (applyProductType === "ONLY_B2B_PRICING") {
        const cat = resolvedCatalog;
        if (cat?.hasAllProducts) {
          try {
            const data = await getCollections([], null);
            if (cancelled) return;
            setCollections(data);
            originalCollectionsRef.current = data;
            setSelectedCollection((current) =>
              getNextSelectedCollection(current, data),
            );
            collectionProductIdsMapRef.current = new Map();
            setIsCollectionMapLoading(false);
          } catch (error) {
            console.error(error);
          }
          return;
        }

        if (cat?.productIds?.length) {
          const mapCacheKey = `QOF_ONLY_B2B_COLLS_${resolvedCatalogEffectKey}_${cat.productIds.length}`;
          try {
            const cached = onlyB2BCollectionCacheRef.current.get(mapCacheKey);
            if (cached) {
              if (cancelled) return;
              collectionProductIdsMapRef.current =
                cached.collectionProductIdsMap;
              setCollections(cached.collections);
              originalCollectionsRef.current = cached.collections;
              setSelectedCollection((current) =>
                getNextSelectedCollection(current, cached.collections),
              );
              setIsCollectionMapLoading(false);
              return;
            }

            setIsCollectionMapLoading(true);
            setCollectionFilteredProductIds(null);
            const extractedCollectionsMap = new Map();
            const collectionProductIdsMap = new Map();
            const allIds = cat.productIds.map((id) => String(id));
            await forEachProductChunk(
              allIds,
              async (rows) => {
                collectCollectionProductIds(rows, collectionProductIdsMap);
                collectCollections(rows, extractedCollectionsMap);
              },
              getProductCollectionsByIds,
            );

            if (cancelled) return;
            const collectionsList = Array.from(
              extractedCollectionsMap.values(),
            );
            collectionProductIdsMapRef.current = collectionProductIdsMap;
            onlyB2BCollectionCacheRef.current.set(mapCacheKey, {
              collections: collectionsList,
              collectionProductIdsMap,
            });
            setCollections(collectionsList);
            originalCollectionsRef.current = collectionsList;
            setSelectedCollection((current) =>
              getNextSelectedCollection(current, collectionsList),
            );
          } catch (error) {
            console.error(error);
          } finally {
            if (!cancelled) setIsCollectionMapLoading(false);
          }
          return;
        }
      }

      if (cancelled) return;
      setCollections([]);
      originalCollectionsRef.current = [];
      setSelectedCollection("");
      collectionProductIdsMapRef.current = new Map();
      setIsCollectionMapLoading(false);
    };

    syncCollections();

    return () => {
      cancelled = true;
    };
  }, [applyProductType, applyProductValue, resolvedCatalogEffectKey]);

  return {
    products,
    collections,
    isFetchingProducts,
    pageInfo,
    nextPage,
    prevPage,
    setProducts,
    setSelectedCollection,
    setSearchValue,
    searchCollection,
    selectedCollection,
  };
};

function paginateArray(array, itemsPerPage, pageNumber) {
  const startIndex = (pageNumber - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;

  return array.slice(startIndex, endIndex);
}

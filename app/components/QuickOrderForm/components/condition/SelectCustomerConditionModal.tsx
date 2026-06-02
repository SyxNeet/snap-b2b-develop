import { useEffect, useMemo, useState } from "react";
import { Modal, TitleBar } from "@shopify/app-bridge-react";
import {
  BlockStack,
  Box,
  Divider,
  Icon,
  Spinner,
  TextField,
} from "@shopify/polaris";
import { ProductPicker } from "./ProductPicker";
import type { QuickOrderForm } from "~/utils/interfaces/quick-order-form";
import { SearchIcon } from "@shopify/polaris-icons";

async function getProductCollections(
  products: QuickOrderForm["applyProductValue"],
) {
  const validIds = products
    .map((p) => p.id?.trim())
    .filter((id): id is string => Boolean(id));

  // If there are no IDs, don't call the API at all.
  if (validIds.length === 0) return [];

  const params = new URLSearchParams();
  for (const id of validIds) {
    params.append("productId", id);
  }

  const productCollections = await fetch(
    `/api/getProductCollections?${params.toString()}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    },
  );
  const data = await productCollections.json();
  return data;
}

export const SelectCustomerConditionModal = ({
  selectedProductType,
  products,
  initialSelectedProducts = [],
  showModalCustomerCondition,
  setShowModalCustomerCondition,
  onDone,
  productQuantityIncrement,
  productMinQuantity,
  productMaxQuantity,
  isSetQuantityLimit,
  isLoading = false,
}: {
  selectedProductType: QuickOrderForm["applyProductType"];
  products: QuickOrderForm["applyProductValue"];
  initialSelectedProducts?: QuickOrderForm["selectedProductCustom"];
  showModalCustomerCondition: boolean;
  setShowModalCustomerCondition: (value: boolean) => void;
  onDone?: (selected: QuickOrderForm["selectedProductCustom"]) => void;
  productQuantityIncrement: number;
  productMinQuantity: number;
  productMaxQuantity: number;
  isSetQuantityLimit: boolean;
  isLoading?: boolean;
}) => {
  const [productCollections, setProductCollections] = useState<
    QuickOrderForm["applyProductValue"]
  >([]);
  const [isLoadingCollections, setIsLoadingCollections] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState<
    QuickOrderForm["selectedProductCustom"]
  >(initialSelectedProducts);
  const [searchTerm, setSearchTerm] = useState("");
  const hasAnyProductId = useMemo(() => {
    return products.some((p) => Boolean(p?.id?.trim()));
  }, [products]);

  // Filter products based on search term
  const filteredProducts = useMemo(() => {
    const sourceProducts =
      selectedProductType === "SPECIFIC_COLLECTIONS"
        ? productCollections
        : products;

    if (!searchTerm.trim()) {
      return sourceProducts;
    }

    const searchLower = searchTerm.toLowerCase().trim();
    return sourceProducts.filter((product) => {
      const titleMatch = product.title?.toLowerCase().includes(searchLower);
      const idMatch = product.id?.toLowerCase().includes(searchLower);
      return titleMatch || idMatch;
    });
  }, [selectedProductType, productCollections, products, searchTerm]);

  useEffect(() => {
    async function fetchProductCollections() {
      if (selectedProductType !== "SPECIFIC_COLLECTIONS") return;
      if (!hasAnyProductId) {
        setProductCollections([]);
        return;
      }
      setIsLoadingCollections(true);
      try {
        const collections = await getProductCollections(products);
        setProductCollections(collections);
      } finally {
        setIsLoadingCollections(false);
      }
    }

    fetchProductCollections();
  }, [selectedProductType, products, hasAnyProductId]);

  useEffect(() => {
    if (showModalCustomerCondition) {
      setSelectedProducts(initialSelectedProducts);
      setSearchTerm(""); // Reset search when modal opens
    }
  }, [showModalCustomerCondition, initialSelectedProducts]);

  const isModalLoading =
    isLoading ||
    (selectedProductType === "SPECIFIC_COLLECTIONS" && isLoadingCollections);

  useEffect(() => {
    if (selectedProductType !== "ONLY_B2B_PRICING") return;
    if (isModalLoading) return;

    const allowedIds = new Set(products.map((product) => product.id));
    setSelectedProducts((prev) =>
      prev.filter((product) => allowedIds.has(product.id)),
    );
  }, [selectedProductType, isModalLoading, products]);

  const handleDone = () => {
    const initialById = new Map(
      (initialSelectedProducts || []).map((p) => [p.id, p]),
    );

    const merged = selectedProducts.map((p) => {
      const existing = initialById.get(p.id);
      if (existing) {
        return {
          ...existing,
          id: p.id,
          title: p.title ?? existing.title,
          image: p.image ?? existing.image ?? "",
        };
      }
      return {
        id: p.id,
        title: p.title,
        image: p.image ?? "",
        increment: productQuantityIncrement,
        minQuantity: isSetQuantityLimit ? (productMinQuantity ?? 1) : 1,
        maxQuantity: isSetQuantityLimit ? (productMaxQuantity ?? 0) : 0,
      };
    });

    onDone?.(merged);
    setShowModalCustomerCondition(false);
  };

  const handleCancel = () => {
    setSelectedProducts([]);
    setSearchTerm("");
    setShowModalCustomerCondition(false);
  };
  return (
    <Modal
      id="my-modal"
      open={showModalCustomerCondition}
      variant="base"
      onHide={handleCancel}
    >
      <div style={{ height: "542px", overflow: "auto" }}>
        <BlockStack>
          {isModalLoading ? (
            <div className="min-h-[400px] flex items-center justify-center w-full">
              <Spinner accessibilityLabel="Loading collections" size="large" />
            </div>
          ) : (
            <>
              <Box paddingBlock="400" paddingInline={"400"}>
                <TextField
                  label="Search products"
                  prefix={<Icon source={SearchIcon} tone="base" />}
                  labelHidden
                  placeholder="Search for a product by name or ID"
                  value={searchTerm}
                  onChange={setSearchTerm}
                  autoComplete="off"
                  type="search"
                  clearButton
                  onClearButtonClick={() => setSearchTerm("")}
                />
              </Box>
              <Box>
                <Divider />
              </Box>
              <ProductPicker
                products={filteredProducts}
                selectedProducts={selectedProducts}
                onSelectionChange={(selectedProducts) =>
                  setSelectedProducts(
                    selectedProducts as QuickOrderForm["selectedProductCustom"],
                  )
                }
              />
            </>
          )}
        </BlockStack>
      </div>
      <TitleBar title="Add products">
        <button
          variant="primary"
          onClick={handleDone}
          disabled={isModalLoading}
        >
          Done
        </button>
        <button onClick={handleCancel}>Cancel</button>
      </TitleBar>
    </Modal>
  );
};

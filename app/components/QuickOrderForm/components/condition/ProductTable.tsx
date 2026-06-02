import { useState, useMemo, useRef, useEffect } from "react";
import {
  BlockStack,
  Box,
  Card,
  IndexTable,
  Modal,
  Text,
  TextField,
  Thumbnail,
  useIndexResourceState,
} from "@shopify/polaris";

export interface ProductTableProduct {
  id: string;
  title: string;
  image?: string;
  increment: number;
  minQuantity: number;
  maxQuantity: number;
}

interface ProductTableProps {
  products: ProductTableProduct[];
  searchQuery?: string;
  onProductsChange?: (products: ProductTableProduct[]) => void;
  currencyCode: string;
}

const ITEMS_PER_PAGE = 5;

const SPINNER_DEBOUNCE_MS = 150;

export const ProductTable = ({ products, searchQuery = "", onProductsChange }: ProductTableProps): JSX.Element => {
  const [currentPage, setCurrentPage] = useState(0);
  const [showModalEditQuantityIncrement, setShowModalEditQuantityIncrement] = useState(false);
  const [quantityIncrement, setQuantityIncrement] = useState<number | null>(null);
  const lastSpinnerRef = useRef<{
    productId: string;
    field: string;
    value: number;
    time: number;
  } | null>(null);

  // Hide error message elements (keep red border only)
  useEffect(() => {
    const style = document.createElement('style');
    style.id = 'product-table-error-hide';
    style.textContent = `
      .Polaris-IndexTable .Polaris-Labelled__Error {
        display: none !important;
      }
    `;
    
    if (!document.getElementById('product-table-error-hide')) {
      document.head.appendChild(style);
    }
    
    return () => {
      const existingStyle = document.getElementById('product-table-error-hide');
      if (existingStyle) {
        existingStyle.remove();
      }
    };
  }, []);

  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return products;
    const query = searchQuery.toLowerCase().trim();
    return products.filter((product) =>
      product.title.toLowerCase().includes(query) ||
      product.id.toLowerCase().includes(query)
    );
  }, [products, searchQuery]);

  useEffect(() => {
    setCurrentPage(0);
  }, [searchQuery]);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const startIndex = currentPage * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentProducts = useMemo(
    () => filteredProducts.slice(startIndex, endIndex),
    [filteredProducts, startIndex, endIndex]
  );

  const handleFieldChange = (
    productId: string,
    field: keyof Omit<ProductTableProduct, "id" | "title" | "image">,
    value: string
  ) => {
    const numValue = parseInt(value) || 0;
    const finalValue = Math.max(0, numValue);

    const now = Date.now();
    const last = lastSpinnerRef.current;
    const isSameField = last?.productId === productId && last?.field === field;
    const isStepChange = last && Math.abs(finalValue - last.value) === 1;
    const isWithinWindow = last && now - last.time < SPINNER_DEBOUNCE_MS;
    if (isSameField && isStepChange && isWithinWindow) {
      return;
    }
    lastSpinnerRef.current = { productId, field, value: finalValue, time: now };

    const updatedProducts = products.map((product) =>
      product.id === productId
        ? { ...product, [field]: finalValue }
        : product
    );

    onProductsChange?.(updatedProducts);
  };

  const handleNext = () => {
    if (currentPage < totalPages - 1) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePrevious = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };

  const { selectedResources, allResourcesSelected, handleSelectionChange, clearSelection } = useIndexResourceState(filteredProducts);
  const handleBulkDelete = () => {
    const updatedProducts = products.filter(
      (product) => !selectedResources.includes(product.id)
    );
    onProductsChange?.(updatedProducts);
    clearSelection();
  };
  const handleShowModalEditQuantityIncrement = () => {
    setShowModalEditQuantityIncrement(!showModalEditQuantityIncrement);
  };
  const handleApplyQuantityIncrement = (quantityIncrement: number) => {
    const updatedProducts = products.map((product) =>
      selectedResources.includes(product.id)
        ? { ...product, increment: quantityIncrement }
        : product
    );
    onProductsChange?.(updatedProducts);
    setShowModalEditQuantityIncrement(!showModalEditQuantityIncrement);
  };

  const promotedBulkActions = [
    {
      content: 'Apply quantity increment',
      onAction: handleShowModalEditQuantityIncrement,
    },
    {
      content: 'Remove',
      onAction: handleBulkDelete,
    },
  ];

  const rowMarkup = currentProducts.map((product, index) => {
    const globalIndex = startIndex + index;
    
    const minQ = Number(product.minQuantity ?? 0);
    const maxQ = Number(product.maxQuantity ?? 0);
    const hasQuantityError = maxQ > 0 && minQ > 0 && maxQ <= minQ;
    
    return (
      <IndexTable.Row id={product.id} key={product.id} position={globalIndex} selected={selectedResources.includes(product.id)}>
        <IndexTable.Cell>
          <Thumbnail
            source={product.image ?? ""}
            alt={product.title || "Product Image"}
            size="small"
          />
        </IndexTable.Cell>
        <IndexTable.Cell>
          <div
            style={{
              maxWidth: 180,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            <Text variant="bodyMd" fontWeight="medium" as="span">
              {product.title}
            </Text>
          </div>
        </IndexTable.Cell>
        <IndexTable.Cell>
          <div style={{ width: "fit-content" }} onClick={(e) => e.stopPropagation()}>
            <TextField
              label="Increment"
              labelHidden
              value={String(product.increment)}
              onChange={(value) => handleFieldChange(product.id, "increment", value)}
              onBlur={(e) => {
                const value = parseInt(e.currentTarget.value) || 0;
                if (value < 1) {
                  handleFieldChange(product.id, "increment", "1");
                }
              }}
              autoComplete="off"
              type="number"
              min={1}
            />
          </div>
        </IndexTable.Cell>
        <IndexTable.Cell>
          <div style={{ width: "fit-content" }} onClick={(e) => e.stopPropagation()}>
            <TextField
              label="Min Quantity"
              labelHidden
              value={String(product.minQuantity)}
              onChange={(value) => handleFieldChange(product.id, "minQuantity", value)}
              onBlur={(e) => {
                const value = parseInt(e.currentTarget.value) || 0;
                if (value < 1) {
                  handleFieldChange(product.id, "minQuantity", "1");
                }
              }}
              autoComplete="off"
              type="number"
              min={1}
              error={hasQuantityError ? " " : undefined}
            />
          </div>
        </IndexTable.Cell>
        <IndexTable.Cell>
          <div style={{ width: "fit-content" }} onClick={(e) => e.stopPropagation()}>
            <TextField
              label="Max Quantity"
              labelHidden
              value={String(product.maxQuantity)}
              onChange={(value) => handleFieldChange(product.id, "maxQuantity", value)}
              onBlur={(e) => {
                const value = parseInt(e.currentTarget.value) || 0;
                if (value < 0) {
                  handleFieldChange(product.id, "maxQuantity", "1");
                }
              }}
              autoComplete="off"
              type="number"
              min={0}
              error={hasQuantityError ? " " : undefined}
            />
          </div>
        </IndexTable.Cell>
      </IndexTable.Row>
    );
  });

  return (
    <BlockStack>
      <Card padding="0" roundedAbove="xs">
        <IndexTable
          resourceName={{
            singular: "product",
            plural: "products",
          }}
          itemCount={filteredProducts.length}
          selectedItemsCount={
            allResourcesSelected ? "All" : selectedResources.length
          }
          onSelectionChange={handleSelectionChange}
          promotedBulkActions={promotedBulkActions}
          headings={[
            { title: "Image" },
            { title: "Product" },
            { title: "Increment" },
            { title: "Min Quantity" },
            { title: "Max Quantity" },
          ]}
          pagination={{
            hasNext: currentPage < totalPages - 1,
            hasPrevious: currentPage > 0,
            onNext: handleNext,
            onPrevious: handlePrevious,
          }}
        >
          {rowMarkup}
        </IndexTable>
      </Card>
    <Modal
      title="Apply quantity increment"
      open={showModalEditQuantityIncrement}
      onClose={() => setShowModalEditQuantityIncrement(!showModalEditQuantityIncrement)}
      primaryAction={{
        content: "Apply Increment",
        disabled: !quantityIncrement,
        onAction: () => {
          handleApplyQuantityIncrement(quantityIncrement || 1);
          setShowModalEditQuantityIncrement(!showModalEditQuantityIncrement);
        },
      }}
      size="small"
      secondaryActions={[
        { content: "Cancel", onAction: () => setShowModalEditQuantityIncrement(!showModalEditQuantityIncrement) },
      ]}
    >
      <Box padding="400">
        <BlockStack gap="200">
          <BlockStack gap="100">
            <Text as="h1" variant="headingMd">Quantity increment</Text>
            <Text as="p" variant="bodyMd" tone="subdued">Set a custom quantity increment for X selected item(s).</Text>
          </BlockStack>
          <TextField
            label="Quantity Increment"
            labelHidden
            value={String(quantityIncrement || 1)}
            onChange={(value) => {
              setQuantityIncrement(parseInt(value) || 1);
            }}
            autoComplete="off"
            type="number"
            min={1}
          />
        </BlockStack>
      </Box>
    </Modal>
    </BlockStack>
  );
};

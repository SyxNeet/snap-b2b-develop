import { useEffect, useMemo, useState } from "react";
import {
  BlockStack,
  Checkbox,
  InlineStack,
  Text,
  Thumbnail,
  Scrollable,
  Icon,
} from "@shopify/polaris";
import { ImageIcon } from "@shopify/polaris-icons";
export interface Product {
  id: string;
  title: string;
  image: string;
}

interface ProductPickerProps {
  products: Product[];
  selectedProducts?: Product[];
  onSelectionChange?: (selectedProducts: Product[]) => void;
}

export const ProductPicker = ({
  products,
  selectedProducts = [],
  onSelectionChange,
}: ProductPickerProps) => {
  const [selected, setSelected] = useState<Product[]>(selectedProducts);

  const selectedIds = useMemo(() => new Set(selected.map((p) => p.id)), [selected]);

  // Keep internal state in sync if parent updates selection.
  useEffect(() => {
    setSelected(selectedProducts);
  }, [selectedProducts]);

  const handleToggle = (productId: string) => {
    const isSelected = selectedIds.has(productId);
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const newSelected = isSelected
      ? selected.filter((p) => p.id !== productId)
      : [...selected, product];
    setSelected(newSelected);
    onSelectionChange?.(newSelected);
  };

  return (
    <Scrollable style={{ maxHeight: "475px" }}>
      <BlockStack gap="0">
        {products.map((product, index) => (
          <div
            key={product.id}
            className={[
              "py-3 px-4 cursor-pointer transition-colors hover:bg-gray-50",
              index < products.length - 1 ? "border-b border-gray-200" : "",
            ].join(" ")}
            onClick={() => handleToggle(product.id)}
          >
            <InlineStack gap="300" align="start" blockAlign="center">
              <div onClick={(e) => e.stopPropagation()}>
                <Checkbox
                  label=""
                  checked={selectedIds.has(product.id)}
                  onChange={() => handleToggle(product.id)}
                />
              </div>
              {
                product.image ? (
                  <Thumbnail
                    source={product.image}
                    alt={product.title}
                    size="small"
                  />
                ): (
                  <div className="w-10 h-10 border border-gray-200 rounded-lg flex items-center justify-center">
                    <Icon source={ImageIcon} tone="subdued" />
                  </div>
                )
              }

              <Text as="span" variant="bodyMd">
                {product.title}
              </Text>
            </InlineStack>
          </div>
        ))}
      </BlockStack>
    </Scrollable>
  );
};

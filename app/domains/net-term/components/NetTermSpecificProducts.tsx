import {
  Bleed,
  BlockStack,
  Box,
  Button,
  Card,
  Divider,
  Icon,
  InlineGrid,
  InlineStack,
  Text,
  TextField,
  Thumbnail,
} from "@shopify/polaris";
import { ImageIcon, SearchIcon, XSmallIcon } from "@shopify/polaris-icons";
import { useState } from "react";

interface SelectedProduct {
  id: string;
  title: string;
  imageUrl: string;
}

interface Props {
  selectedItems: SelectedProduct[];
  onChange: (data: SelectedProduct[]) => void;
  error?: string;
  isTranslationMode?: boolean;
}

const NetTermSpecificProducts = ({ selectedItems, onChange, error, isTranslationMode = false }: Props) => {
  const [search, setSearch] = useState("");

  const selectedProducts = selectedItems || [];

  const handleBrowse = async () => {
    if (isTranslationMode) return;

    const selectedResource = await shopify.resourcePicker({
      type: "product",
      action: "select",
      multiple: true,
      filter: {
        hidden: false,
        variants: false,
        draft: false,
        archived: false,
      },
      selectionIds: selectedProducts.map((item) => ({
        id: item.id,
      })),
    });

    if (selectedResource) {
      // Transform the selected resources to match our ProductItem interface
      const transformedProducts = selectedResource.map((product: any) => ({
        id: product.id,
        title: product.title,
        imageUrl: product.images?.[0]?.originalSrc,
      }));


      onChange(transformedProducts);
    }
  };

  const handleRemoveProduct = (id: string) => {
    if (isTranslationMode) return;
    const updated = selectedProducts.filter(
      (x: SelectedProduct) => x.id !== id,
    );
    onChange(updated);
  };

  const renderProduct = (product: SelectedProduct) => {
    return (
      <InlineStack
        gap="200"
        align="space-between"
        blockAlign="center"
        wrap={false}
      >
        <InlineStack gap="200" blockAlign="center">
          <Thumbnail
            source={product.imageUrl ? product.imageUrl : ImageIcon}
            alt={product.title}
            size="small"
          />
          <BlockStack gap="0">
            <Text as="span" variant="bodyMd" fontWeight="medium">
              {product.title}
            </Text>
          </BlockStack>
        </InlineStack>

        <Button
          icon={XSmallIcon}
          variant="tertiary"
          onClick={() => handleRemoveProduct(product.id)}
          disabled={isTranslationMode}
        />
      </InlineStack>
    );
  };

  const renderDivider = () => {
    return (
      <Bleed marginInline="400">
        <Divider />
      </Bleed>
    );
  };

  const filteredProducts = selectedProducts.filter((product: SelectedProduct) =>
    product.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Box paddingBlock="100">
      <BlockStack gap="300">
        <InlineGrid
          columns={{ xs: 1, sm: 1, md: "1fr auto" }}
          gap="200"
          alignItems="start"
        >
          <TextField
            label="Search products"
            labelHidden
            value={search}
            onChange={setSearch}
            prefix={<Icon source={SearchIcon} />}
            placeholder="Search products"
            autoComplete="off"
            clearButton
            onClearButtonClick={() => setSearch("")}
            error={error}
            disabled={isTranslationMode}
          />

          <Button variant="secondary" size="large" onClick={handleBrowse} disabled={isTranslationMode}>
            Browse
          </Button>
        </InlineGrid>

        <BlockStack gap="0">
          {filteredProducts.length > 0 && (
            <Card roundedAbove="xs" padding="300">
              <BlockStack gap="300">
                {filteredProducts.map(
                  (product: SelectedProduct, index: number) => (
                    <div key={product.id}>
                      {renderProduct(product)}
                      {index !== filteredProducts.length - 1 && renderDivider()}
                    </div>
                  ),
                )}
              </BlockStack>
            </Card>
          )}
        </BlockStack>
      </BlockStack>
    </Box>
  );
};

export default NetTermSpecificProducts;

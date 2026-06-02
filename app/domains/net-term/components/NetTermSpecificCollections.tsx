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

interface CollectionItem {
  id: string;
  title: string;
  imageUrl?: string;
}

interface Props {
  selectedItems: CollectionItem[];
  onChange: (data: CollectionItem[]) => void;
  error?: string;
  isTranslationMode?: boolean;
}

const NetTermSpecificCollections = ({ selectedItems, onChange, error, isTranslationMode = false }: Props) => {
  const [search, setSearch] = useState("");

  const selectedCollections = selectedItems || [];

  const handleBrowse = async () => {
    if (isTranslationMode) return;

    const selectedResource = await shopify.resourcePicker({
      type: "collection",
      action: "select",
      multiple: true,
      filter: {
        hidden: false,
        draft: false,
        archived: false,
      },
      selectionIds: selectedCollections.map((item: CollectionItem) => ({
        id: item.id,
      })),
    });

    if (selectedResource) {
      // Transform the selected resources to match our CollectionItem interface
      const transformedCollections = selectedResource.map(
        (collection: any) => ({
          id: collection.id,
          title: collection.title,
          imageUrl: collection.image?.originalSrc,
        }),
      );

      onChange(transformedCollections);
    }
  };

  const handleRemoveCollection = (id: string) => {
    if (isTranslationMode) return;
    const updated = selectedCollections.filter(
      (x: CollectionItem) => x.id !== id,
    );
    onChange(updated);
  };

  const renderCollection = (collection: CollectionItem) => {
    return (
      <InlineStack
        gap="200"
        align="space-between"
        blockAlign="center"
        wrap={false}
      >
        <InlineStack gap="200" blockAlign="center">
          <Thumbnail
            source={collection.imageUrl ?? ImageIcon}
            alt={collection.title}
            size="small"
          />

          <Text as="span" variant="bodyMd" fontWeight="medium">
            {collection.title}
          </Text>
        </InlineStack>

        <Button
          icon={XSmallIcon}
          variant="tertiary"
          onClick={() => handleRemoveCollection(collection.id)}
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

  const filteredCollections = selectedCollections.filter(
    (collection: CollectionItem) =>
      collection.title.toLowerCase().includes(search.toLowerCase()),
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
            label="Search collections"
            labelHidden
            value={search}
            onChange={setSearch}
            prefix={<Icon source={SearchIcon} />}
            placeholder="Search collections"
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
          {filteredCollections.length > 0 && (
            <Card roundedAbove="xs" padding="300">
              <BlockStack gap="300">
                {filteredCollections.map(
                  (collection: CollectionItem, index: number) => (
                    <div key={collection.id}>
                      {renderCollection(collection)}
                      {index !== filteredCollections.length - 1 &&
                        renderDivider()}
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

export default NetTermSpecificCollections;

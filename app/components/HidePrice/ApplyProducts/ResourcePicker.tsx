import {
  BlockStack,
  Box,
  Button,
  InlineError,
  InlineStack,
  Tag,
} from "@shopify/polaris";

interface Props {
  value: string;
  selectedItems: ShopifyResourcePickerResponse[];
  onChange: (data: ShopifyResourcePickerResponse[]) => void;
  onRemove: (data: ShopifyResourcePickerResponse) => void;
  error?: string;
}

interface ShopifyResourcePickerResponse {
  id: string;
  handle: string;
  title: string;
}

export function ResourcePicker(props: Props) {
  const handleBrowse = async () => {
    const selectedResource = await shopify.resourcePicker({
      type: `${props.value === "SPECIFIC_PRODUCTS" ? "product" : "collection"}`,
      action: "select",
      multiple: true,
      filter: {
        hidden: true,
        variants: false,
        draft: false,
        archived: false,
      },
      selectionIds: props.selectedItems.map((item) => ({
        id: item.id,
      })),
    });

    if (selectedResource) {
      props.onChange(selectedResource);
    }
  };

  return (
    <Box paddingBlockStart="100">
      <BlockStack gap="200" inlineAlign="start">
        <Button variant="primary" onClick={handleBrowse}>
          {props.value === "SPECIFIC_PRODUCTS"
            ? "Browse products"
            : "Browse collections"}
        </Button>

        <InlineStack gap="200" align="start" blockAlign="center">
          {props.error && (
            <InlineError message={props.error} fieldID="select-product" />
          )}
          {props.selectedItems.map((item) => (
            <Tag key={item.id} onRemove={() => props.onRemove(item)}>
              {item.title}
            </Tag>
          ))}
        </InlineStack>
      </BlockStack>
    </Box>
  );
}

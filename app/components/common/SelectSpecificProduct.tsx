import {
  BlockStack,
  Box,
  Button,
  Card,
  Divider,
  Icon,
  InlineGrid,
  InlineStack,
  Scrollable,
  Text,
  TextField,
  Thumbnail,
} from "@shopify/polaris";
import { EditIcon, ImageIcon, SearchIcon, XIcon } from "@shopify/polaris-icons";
import { useState } from "react";
import { Fragment } from "react/jsx-runtime";

interface Props {
  value: any[];
  isShowEditIcon?: boolean;
  onChange: (data: any[]) => void;
  onRemove: (id: string) => void;
  errorMessage?: string;
}

export default function SelectSpecificProduct({
  isShowEditIcon = true,
  errorMessage,
  ...props
}: Props) {
  const [searchValue, setSearchValue] = useState("");
  const [timeoutId, setTimeoutId] = useState<NodeJS.Timeout | null>(null);

  async function handleBrowseProduct() {
    const selected = await shopify.resourcePicker({
      type: "product",
      multiple: true,
      filter: {
        variants: false,
        hidden: false,
        draft: false,
        archived: false,
      },
      selectionIds: props.value.map((item) => ({
        id: item.id,
      })),
    });

    if (selected) {
      const data = mergeArrays(props.value, selected);
      props.onChange(data);
    }
  }

  return (
    <Box paddingBlockStart="200">
      <BlockStack gap="050" key={1}>
        <InlineGrid
          columns={{
            sm: "4fr 0.65fr",
          }}
          gap="200"
          alignItems="start"
        >
          <TextField
            label=""
            value={searchValue}
            placeholder="Search product"
            onChange={(value) => {
              setSearchValue(value);

              // Clear existing timeout
              if (timeoutId) {
                clearTimeout(timeoutId);
              }

              // Set new timeout for 300ms
              const newTimeoutId = setTimeout(async () => {
                if (value.trim() !== "") {
                  const selected = await shopify.resourcePicker({
                    type: "product",
                    multiple: true,
                    filter: {
                      variants: false,
                      hidden: false,
                      draft: false,
                      archived: false,
                    },
                    query: value,
                    selectionIds: props.value.map((item) => ({
                      id: item.id,
                    })),
                  });

                  if (selected) {
                    const data = mergeArrays(props.value, selected);
                    setSearchValue("");
                    props.onChange(data);
                  } else {
                    setSearchValue("");
                  }
                }
              }, 300);

              setTimeoutId(newTimeoutId);
            }}
            prefix={<Icon source={SearchIcon} tone="base" />}
            clearButton
            onClearButtonClick={() => {
              setSearchValue("");
              // Clear timeout when clearing search
              if (timeoutId) {
                clearTimeout(timeoutId);
                setTimeoutId(null);
              }
            }}
            autoComplete="off"
            error={errorMessage}
          />
          <div>
            <Button
              onClick={() => {
                handleBrowseProduct();
              }}
            >
              Browse
            </Button>
          </div>
        </InlineGrid>
        <Box paddingBlockStart="400">
          <Card roundedAbove="xs" padding="0">
            <Scrollable
              style={{ maxHeight: "300px" }}
              focusable
              scrollbarWidth="thin"
            >
              {props.value
                .filter((item) =>
                  item.title.toLowerCase().includes(searchValue.toLowerCase()),
                )
                .map((item, index) => (
                  <Fragment key={index}>
                    <Box padding="300">
                      <InlineStack
                        align="space-between"
                        blockAlign="center"
                        wrap={false}
                        direction="row"
                        gap="200"
                      >
                        <InlineStack
                          blockAlign="center"
                          direction="row"
                          gap="300"
                          wrap={false}
                        >
                          <div className="aspect-square">
                            <Thumbnail
                              alt="Product Image"
                              size="small"
                              source={
                                item.images.length !== 0
                                  ? item.images[0]?.originalSrc
                                  : ImageIcon
                              }
                            />
                          </div>

                          <BlockStack gap="0">
                            <Text as="p" variant="bodyMd">
                              {item.title}
                            </Text>

                            <Text as="p" variant="bodyMd" tone="subdued">
                              ({item.variants.length} of {item.totalVariants}{" "}
                              variants selected)
                            </Text>
                          </BlockStack>
                        </InlineStack>

                        <InlineStack gap="100" wrap={false}>
                          {isShowEditIcon && (
                            <Button
                              variant="plain"
                              icon={EditIcon}
                              onClick={() => {}}
                            />
                          )}

                          <Button
                            variant="plain"
                            icon={XIcon}
                            onClick={() => {
                              props.onRemove(item.id);
                            }}
                          />
                        </InlineStack>
                      </InlineStack>
                    </Box>

                    {index !== props.value.length - 1 && <Divider />}
                  </Fragment>
                ))}
            </Scrollable>
          </Card>
        </Box>
      </BlockStack>
    </Box>
  );
}

function mergeArrays(
  selectedArray: {
    id: string;
    title: string;
    totalInventory: number;
    images: any[];
    variants: {
      id: string;
      title: string;
      inventoryQuantity: number;
      price: string;
    }[];
  }[],
  newSelectedArray: any[],
) {
  const merged: {
    id: string;
    title: string;
    totalInventory: number;
    images: any[];
    variants: {
      id: string;
      title: string;
      inventoryQuantity: number;
      price: string;
    }[];
  }[] = [];

  // Create a map of selectedArray for quick lookup
  const selectedMap = new Map(selectedArray.map((item) => [item.id, item]));

  newSelectedArray.forEach((newItem) => {
    const selectedItem = selectedMap.get(newItem.id);

    if (selectedItem) {
      const variantMap = new Map(
        selectedItem.variants.map((variant) => [variant.id, variant]),
      );
      const mergedVariants = newItem.variants.map(
        (variant: any) => variantMap.get(variant.id) || variant,
      );

      merged.push({
        ...newItem,
        variants: mergedVariants,
      });
    } else {
      merged.push(newItem);
    }
  });

  return merged;
}

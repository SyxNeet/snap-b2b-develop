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
import { ImageIcon, SearchIcon, XIcon } from "@shopify/polaris-icons";
import { useEffect, useState } from "react";
import { Fragment } from "react/jsx-runtime";

interface Props {
  value: any[];
  isShowEditIcon?: boolean;
  onChange: (data: any[]) => void;
  onRemove: (id: string) => void;
  errorMessage?: string;
}

const SelectSpecificCollection = ({
  isShowEditIcon = true,
  errorMessage,
  ...props
}: Props) => {
  const [searchValue, setSearchValue] = useState("");

  async function handleBrowse(searchValue?: string) {
    const selected = await shopify.resourcePicker({
      type: "collection",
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
      query: searchValue ? searchValue : undefined,
    });

    if (selected) {
      // const data = mergeArrays(props.value, selected);
      props.onChange(selected);
      // Clear search value after selection
      setSearchValue("");
    } else {
      setSearchValue("");
    }
  }

  // Debounce search input: call handleBrowse after 300ms of user typing
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchValue) {
        handleBrowse(searchValue);
      }
    }, 300);

    // Cleanup timeout on searchValue change or component unmount
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchValue]);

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
            placeholder="Search collections"
            onChange={(value) => {
              setSearchValue(value);
            }}
            prefix={<Icon source={SearchIcon} tone="base" />}
            clearButton
            onClearButtonClick={() => {
              setSearchValue("");
            }}
            autoComplete="off"
            error={errorMessage}
          />
          <Button
            onClick={() => {
              handleBrowse();
            }}
          >
            Browse
          </Button>
        </InlineGrid>
        <Box paddingBlockStart="400">
          <Card roundedAbove="xs" padding="0">
            <Scrollable
              style={{ maxHeight: "300px" }}
              focusable
              scrollbarWidth="thin"
            >
              {props.value.map((item, index) => (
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
                              item.image ? item.image.originalSrc : ImageIcon
                            }
                          />
                        </div>

                        <BlockStack gap="0">
                          <Text as="p" variant="bodyMd">
                            {item.title}
                          </Text>
                        </BlockStack>
                      </InlineStack>

                      <InlineStack gap="100" wrap={false}>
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
};

export default SelectSpecificCollection;

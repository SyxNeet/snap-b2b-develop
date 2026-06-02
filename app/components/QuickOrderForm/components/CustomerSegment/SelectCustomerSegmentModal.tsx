import {
  Bleed,
  BlockStack,
  Checkbox,
  Divider,
  Icon,
  InlineStack,
  Link,
  Modal,
  Spinner,
  Text,
  TextField,
} from "@shopify/polaris";
import { SearchIcon } from "@shopify/polaris-icons";
import { Fragment, useEffect, useState } from "react";
import { type Segment } from "../../hooks/customer-segment/use-customer-segment-modal";

interface Props {
  isOpen: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  selectedSegment: Segment[];
  isSearching?: boolean;
  segmentList: Segment[];
  onClose: () => void;
  onConfirm: (selectedSegment: Segment[]) => void;
  onScrolledToBottom?: () => void;
  onSearch?: (searchTerm: string) => void;
  onClear?: () => void;
}

export const ModalSelectCustomerSegment = ({
  isOpen,
  isLoading,
  isLoadingMore,
  isSearching,
  segmentList,
  selectedSegment,
  onClose,
  onConfirm,
  onScrolledToBottom,
  onSearch,
}: Props) => {
  const [selectedItems, setSelectedItems] =
    useState<Segment[]>(selectedSegment);

  useEffect(() => {
    setSelectedItems(selectedSegment);
  }, [selectedSegment]);

  return (
    <Modal
      onScrolledToBottom={onScrolledToBottom}
      loading={isLoading}
      open={isOpen}
      onClose={onClose}
      title="Add customer segments"
      primaryAction={{
        content: "Done",
        onAction: () => {
          onConfirm(selectedItems);
          setSelectedItems([]);
        },
      }}
      secondaryActions={[
        {
          content: "Cancel",
          onAction: onClose,
        },
      ]}
      footer={
        <Text variant="bodyMd" as="p">
          {selectedItems?.length} customer segments selected
        </Text>
      }
    >
      <Modal.Section>
        <BlockStack gap="300" align="center">
          <InlineStack gap="100" align="start" blockAlign="center">
            <Text as="p">You can create a new segment from the</Text>
            <Link
              url="https://admin.shopify.com/customers/segments/new"
              target="_blank"
            >
              Segments Page
            </Link>
          </InlineStack>

          <SearchBar onSearch={onSearch} />

          {isSearching ? (
            <div style={{ margin: "auto" }}>
              <Spinner
                accessibilityLabel="Small spinner example"
                size="small"
              />
            </div>
          ) : (
            <BlockStack gap="200">
              {segmentList.map((segment) => (
                <Fragment key={segment.id}>
                  <Bleed marginInline="400">
                    <Divider />
                  </Bleed>

                  <Checkbox
                    label={segment.name}
                    checked={
                      selectedItems.findIndex(
                        (item) => item.id === segment.id,
                      ) > -1
                    }
                    onChange={() => {
                      setSelectedItems((prev) => {
                        return prev.includes(segment)
                          ? prev.filter((item) => item.id !== segment.id)
                          : [...prev, segment];
                      });
                    }}
                  />
                </Fragment>
              ))}
            </BlockStack>
          )}

          {isLoadingMore && (
            <div style={{ margin: "auto" }}>
              <Spinner
                accessibilityLabel="Small spinner example"
                size="small"
              />
            </div>
          )}
        </BlockStack>
      </Modal.Section>
    </Modal>
  );
};

const SearchBar = ({
  onSearch,
}: {
  onSearch?: (searchTerm: string) => void;
}) => {
  const [searchTerm, setSearchTerm] = useState<string | undefined>(undefined);
  const [debouncedValue, setDebouncedValue] = useState<string | undefined>(
    undefined,
  );

  useEffect(() => {
    if (searchTerm !== undefined) {
      const handler = setTimeout(() => {
        setDebouncedValue(searchTerm);
      }, 350); // Adjust debounce delay here (500ms)

      return () => {
        clearTimeout(handler); // Clear timeout on component unmount or when searchTerm change
      };
    }
  }, [searchTerm]);

  useEffect(() => {
    if (debouncedValue !== undefined) {
      onSearch && onSearch(debouncedValue);
    }
  }, [debouncedValue]);

  return (
    <TextField
      label=""
      prefix={<Icon source={SearchIcon} />}
      placeholder="Search customer segments"
      value={searchTerm}
      onChange={setSearchTerm}
      autoComplete="off"
    />
  );
};

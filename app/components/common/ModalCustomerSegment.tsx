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
import { Fragment, useEffect, useRef, useState } from "react";

interface Props {
  isOpen: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  selectedSegment: any[];
  isSearching?: boolean;
  segmentList: any[];
  initialSearchValue?: string;
  onClose: () => void;
  onConfirm: (selectedSegment: any[]) => void;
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
  initialSearchValue,
  onClose,
  onConfirm,
  onScrolledToBottom,
  onSearch,
}: Props) => {
  const [selectedItems, setSelectedItems] = useState<any[]>(selectedSegment);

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
          {selectedItems?.length} customer{" "}
          {selectedItems?.length > 1 ? "segments " : "segment "}
          selected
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

          <SearchBar
            onSearch={onSearch}
            initialSearchValue={initialSearchValue}
            isModalOpen={isOpen}
          />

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
  initialSearchValue,
  isModalOpen,
}: {
  onSearch?: (searchTerm: string) => void;
  initialSearchValue?: string;
  isModalOpen?: boolean;
}) => {
  const [searchTerm, setSearchTerm] = useState<string | undefined>(
    initialSearchValue,
  );
  const [debouncedValue, setDebouncedValue] = useState<string | undefined>(
    undefined,
  );
  const lastSearchedValue = useRef<string | undefined>(undefined);
  const onSearchRef = useRef(onSearch);
  const prevModalOpenState = useRef(false);

  // Keep onSearch ref up to date
  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  // Reset lastSearchedValue when modal opens and mark initialSearchValue as already searched
  useEffect(() => {
    if (isModalOpen && !prevModalOpenState.current) {
      // Modal just opened
      // If there's an initialSearchValue, it means the search was already done when opening the modal
      // So mark it as already searched to avoid duplicate search
      if (initialSearchValue) {
        lastSearchedValue.current = initialSearchValue;
        setSearchTerm(initialSearchValue);
      } else {
        // No initial search value, reset everything
        lastSearchedValue.current = undefined;
        setSearchTerm(undefined);
      }
    }
    prevModalOpenState.current = isModalOpen || false;
  }, [isModalOpen, initialSearchValue]);

  useEffect(() => {
    if (searchTerm !== undefined) {
      const handler = setTimeout(() => {
        setDebouncedValue(searchTerm);
      }, 350); // Adjust debounce delay here (500ms)

      return () => {
        clearTimeout(handler); // Clear timeout on component unmount or when searchTerm changes
      };
    }
  }, [searchTerm]);

  useEffect(() => {
    // Only search if the value has changed from the last search
    if (
      debouncedValue !== undefined &&
      debouncedValue !== lastSearchedValue.current
    ) {
      lastSearchedValue.current = debouncedValue;
      onSearchRef.current && onSearchRef.current(debouncedValue);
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

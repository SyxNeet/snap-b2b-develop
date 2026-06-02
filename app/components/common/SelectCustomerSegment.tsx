import {
  Bleed,
  BlockStack,
  Button,
  Card,
  Divider,
  Icon,
  InlineGrid,
  InlineStack,
  Link,
  TextField,
} from "@shopify/polaris";
import { SearchIcon, XSmallIcon } from "@shopify/polaris-icons";
import { Fragment, useEffect, useState } from "react";
import { useCustomerSegmentModal } from "~/hooks/use-customer-segment-modal";
import { ModalSelectCustomerSegment } from "./ModalCustomerSegment";

interface Props {
  customerSegmentValue: any[];
  errorMessage?: string;
  onChange: (value: any[]) => void;
  onRemove: (id: string) => void;
}

const SelectCustomerSegment = (props: Props) => {
  const {
    customerSegmentModalState,
    handleBrowseCustomerSegment,
    handleCloseSegmentModal,
    handleScrollToBottom,
    handleSearchSegment,
  } = useCustomerSegmentModal();

  const [searchValue, setSearchValue] = useState<undefined | string>(undefined);

  // Auto-open modal after 300ms of typing
  useEffect(() => {
    if (!searchValue || searchValue.trim() === "") {
      return;
    }

    const timeoutId = setTimeout(async () => {
      // If modal is not open, open it with search value
      // This will call API with search query directly, avoiding double API calls
      if (!customerSegmentModalState.isOpen) {
        await handleBrowseCustomerSegment(searchValue);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [
    searchValue,
    customerSegmentModalState.isOpen,
    handleBrowseCustomerSegment,
  ]);

  return (
    <>
      <BlockStack gap="400">
        <InlineGrid
          columns={{ xs: "1fr", sm: "auto 78px" }}
          gap="200"
          alignItems="start"
        >
          <TextField
            label="Specific customer segment"
            labelHidden
            prefix={<Icon source={SearchIcon} tone="base" />}
            placeholder="Search customer segments"
            value={searchValue}
            onChange={(value) => {
              setSearchValue(value);
            }}
            autoComplete="off"
            error={props.errorMessage}
          />

          <Button
            variant="secondary"
            size="large"
            onClick={() => {
              handleBrowseCustomerSegment("");
            }}
          >
            Browse
          </Button>
        </InlineGrid>

        {props.customerSegmentValue.length > 0 && (
          <Card roundedAbove="xs" padding="300">
            <BlockStack gap="300">
              {props.customerSegmentValue.map((segment, index) => (
                <Fragment key={segment.id}>
                  <InlineStack
                    gap="400"
                    blockAlign="center"
                    align="space-between"
                    wrap={false}
                  >
                    <Link
                      url={`https://admin.shopify.com/customers/segments/${segment.id.split("/").pop()}`}
                      target="_blank"
                    >
                      {segment.name}
                    </Link>
                    <Button
                      icon={XSmallIcon}
                      variant="plain"
                      onClick={() => {
                        props.onRemove(segment.id);
                      }}
                    />
                  </InlineStack>

                  {index !== props.customerSegmentValue.length - 1 && (
                    <Bleed marginInline="300">
                      <Divider />
                    </Bleed>
                  )}
                </Fragment>
              ))}
            </BlockStack>
          </Card>
        )}
      </BlockStack>
      <ModalSelectCustomerSegment
        isLoading={customerSegmentModalState.isLoading}
        isLoadingMore={customerSegmentModalState.isLoadingMore}
        isOpen={customerSegmentModalState.isOpen}
        selectedSegment={props.customerSegmentValue}
        isSearching={customerSegmentModalState.isSearching}
        segmentList={customerSegmentModalState.segmentList}
        initialSearchValue={searchValue}
        onScrolledToBottom={handleScrollToBottom}
        onClose={() => {
          setSearchValue(undefined);
          handleCloseSegmentModal();
        }}
        onConfirm={(selectedSegment) => {
          props.onChange(selectedSegment);
          setSearchValue(undefined);
          handleCloseSegmentModal();
        }}
        onSearch={handleSearchSegment}
      />
    </>
  );
};

export default SelectCustomerSegment;

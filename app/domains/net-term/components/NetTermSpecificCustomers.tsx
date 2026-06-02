import {
  Bleed,
  BlockStack,
  Box,
  Button,
  Card,
  Checkbox,
  Divider,
  EmptyState,
  Icon,
  InlineStack,
  Modal,
  Scrollable,
  Spinner,
  Text,
  TextField,
} from "@shopify/polaris";
import { SearchIcon, XSmallIcon } from "@shopify/polaris-icons";
import { Fragment, useEffect, useRef, useState } from "react";
import { useFormContext } from "react-hook-form";
import { useShopifyCustomers } from "~/hooks/useShopifyCustomers";
import { type NetTermInput } from "../types";

interface Props {
  isShowEmptyState?: boolean;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
}

const NetTermSpecificCustomers = ({ isShowEmptyState = true, isTranslationMode = false, currentLanguageData }: Props) => {
  const {
    customers,
    isLoading,
    pageInfo,
    searchValue,
    isFirstLoad,
    getCustomers,
    resetCustomers,
    handleSearchChange,
    setIsFirstLoad,
  } = useShopifyCustomers();

  const {
    setValue,
    watch,
    getValues,
    formState: { errors },
  } = useFormContext<NetTermInput>();

  const [selectedCustomersInModal, setSelectedCustomersInModal] = useState<any>(
    getValues("applyCustomerValue") || [],
  );
  const selectedCustomers = watch("applyCustomerValue") ?? [];

  const [isOpenModal, setIsOpenModal] = useState(false);
  const [searchCustomerValue, setSearchCustomerValue] = useState("");
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleChangeModalAddCustomers = () => {
    if (!isOpenModal) {
      setIsFirstLoad(true);
      // Reset customers when opening modal and load first page
      resetCustomers();
      getCustomers({ first: 25, reset: true });
      // setSelectedCustomersInModal([]);
    }
    setIsOpenModal((prev) => !prev);
  };

  const handleScrolledToBottom = () => {
    // Prevent API call if already loading, no customers, or no more pages
    if (isLoading || customers.length === 0 || !pageInfo?.hasNextPage) {
      return;
    }

    getCustomers({
      first: 25,
      after: customers[customers.length - 1].cursor,
    });
  };

  const handleDeleteCustomer = (customerId: string) => {
    setValue(
      "applyCustomerValue",
      (selectedCustomers as any).filter(
        (customer: any) => customer.id !== customerId,
      ),
      {
        shouldDirty: true,
      },
    );
    setSelectedCustomersInModal((prev: any) => {
      const isSelected = prev.some(
        (customer: any) => customer.id === customerId,
      );
      if (isSelected) {
        return prev.filter((customer: any) => customer.id !== customerId);
      }
      return prev;
    });
  };

  const openModalAndSearch = (searchTerm: string) => {
    if (searchTerm.trim()) {
      // Open modal
      setIsFirstLoad(true);
      resetCustomers();
      setIsOpenModal(true);
      // Set search value and trigger search
      handleSearchChange(searchTerm);
      getCustomers({ first: 25, reset: true, query: searchTerm });
    }
  };

  const handleSearchCustomers = (value: string) => {
    setSearchCustomerValue(value);

    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // If empty, don't trigger search
    if (!value.trim()) {
      return;
    }

    // Set new timeout - only open modal after user stops typing for 500ms
    searchTimeoutRef.current = setTimeout(() => {
      openModalAndSearch(value);
    }, 500);
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  return (
    <>
      <BlockStack gap="400">
        <InlineStack gap="100" wrap={false} align="start" blockAlign="start">
          <Box width="100%">
            <TextField
              label={currentLanguageData?.uiLabels?.searchCustomers || "Search customers"}
              labelHidden
              prefix={<Icon source={SearchIcon} tone="base" />}
              value={searchCustomerValue}
              onChange={handleSearchCustomers}
              autoComplete="off"
              error={errors.applyCustomerValue?.message}
              disabled={isTranslationMode}
            />
          </Box>
          <Button
            variant="secondary"
            size="large"
            onClick={handleChangeModalAddCustomers}
            disabled={isTranslationMode}
          >
            {currentLanguageData?.uiLabels?.browse || "Browse"}
          </Button>
        </InlineStack>

        {selectedCustomers.length > 0 ? (
          <Card roundedAbove="xs" padding="300">
            <Scrollable
              style={{ maxHeight: "278px" }}
              vertical={true}
              horizontal={false}
              focusable
            >
              <BlockStack gap="200">
                {(selectedCustomers as any).map(
                  (customer: any, index: number) => (
                    <Fragment key={customer.id}>
                      <InlineStack
                        gap="200"
                        align="space-between"
                        blockAlign="center"
                        wrap={false}
                      >
                        <BlockStack gap="050">
                          <Text as="p" variant="bodyMd" fontWeight="medium">
                            {customer.displayName}
                          </Text>
                          <Text as="p" variant="bodyMd" tone="subdued">
                            {customer.defaultEmailAddress?.emailAddress}
                          </Text>
                        </BlockStack>

                        <Button
                          variant="plain"
                          icon={XSmallIcon}
                          onClick={() => handleDeleteCustomer(customer.id)}
                          disabled={isTranslationMode}
                        />
                      </InlineStack>

                      {index !== selectedCustomers.length - 1 && (
                        <Bleed marginInline="300">
                          <Divider />
                        </Bleed>
                      )}
                    </Fragment>
                  ),
                )}
              </BlockStack>
            </Scrollable>
          </Card>
        ) : isShowEmptyState ? (
          <Card roundedAbove="xs">
            <EmptyState
              heading={currentLanguageData?.uiLabels?.noCustomersAdded || "No customers added"}
              image="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/EmptyStateBanner.svg?v=1749000349"
            >
              <p>{currentLanguageData?.uiLabels?.selectCustomersToApply || "Select customers to apply this rule"}</p>
            </EmptyState>
          </Card>
        ) : null}
      </BlockStack>

      <Modal
        open={isOpenModal}
        onClose={handleChangeModalAddCustomers}
        title={currentLanguageData?.uiLabels?.addCustomers || "Add customers"}
        primaryAction={{
          content: currentLanguageData?.uiLabels?.add || "Add",
          disabled: isTranslationMode,
          onAction: () => {

            setValue("applyCustomerValue", selectedCustomersInModal, {
              shouldDirty: true,
              shouldValidate: true,
            });
            // setSelectedCustomersInModal([]);
            setIsOpenModal(false);
            setSearchCustomerValue("");
          },
        }}
        secondaryActions={[
          {
            content: currentLanguageData?.uiLabels?.cancel || "Cancel",
            onAction: handleChangeModalAddCustomers,
          },
        ]}
        footer={
          <Text as="p" variant="bodyMd" tone="subdued">
            {selectedCustomersInModal.length} {currentLanguageData?.uiLabels?.customersSelected || "customers selected"}
          </Text>
        }
        onScrolledToBottom={handleScrolledToBottom}
        loading={isFirstLoad}
      >
        <Modal.Section>
          <BlockStack gap="300">
            <TextField
              label={currentLanguageData?.uiLabels?.createCustomerHelp || "You can create a new customer from the Customers Page"}
              prefix={<Icon source={SearchIcon} tone="base" />}
              value={searchValue}
              onChange={handleSearchChange}
              autoComplete="off"
              placeholder={currentLanguageData?.uiLabels?.searchCustomersPlaceholder || "Search customers..."}
              disabled={isTranslationMode}
            />

            <BlockStack gap="300">
              <Bleed marginInline="400">
                <Divider />
              </Bleed>

              {customers.length === 0 ? (
                <EmptyState
                  image="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/EmptyStateBanner.svg?v=1749000349"
                  heading={currentLanguageData?.uiLabels?.noCustomersYet || "You don't have any customers yet"}
                />
              ) : (
                customers.map((item, index) => (
                  <div
                    key={item.node.id}
                    className={`${isTranslationMode ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                    onClick={() => {
                      if (isTranslationMode) return;
                      setSelectedCustomersInModal((prev: any) => {
                        const isSelected = prev.some(
                          (customer: any) => customer.id === item.node.id,
                        );
                        if (isSelected) {
                          return prev.filter(
                            (customer: any) => customer.id !== item.node.id,
                          );
                        } else {
                          return [...prev, item.node];
                        }
                      });
                    }}
                  >
                    <InlineStack
                      gap="300"
                      wrap={false}
                      align="start"
                      blockAlign="center"
                    >
                      <Checkbox
                        label="Basic checkbox"
                        labelHidden
                        checked={selectedCustomersInModal.some(
                          (customer: any) => customer.id === item.node.id,
                        )}
                        disabled={isTranslationMode}
                      />
                      <BlockStack gap="0">
                        <Text as="p" variant="bodyMd" fontWeight="medium">
                          {item.node.displayName}
                        </Text>
                        <Text as="p" variant="bodyMd">
                          {item.node.defaultEmailAddress?.emailAddress}
                        </Text>
                      </BlockStack>
                    </InlineStack>

                    {index !== customers.length - 1 && (
                      <Bleed marginInline="400">
                        <Divider />
                      </Bleed>
                    )}
                  </div>
                ))
              )}
              {isLoading && (
                <div className="flex justify-center items-center">
                  <Spinner
                    accessibilityLabel="Small spinner example"
                    size="small"
                  />
                </div>
              )}
            </BlockStack>
          </BlockStack>
        </Modal.Section>
      </Modal>
    </>
  );
};

export default NetTermSpecificCustomers;

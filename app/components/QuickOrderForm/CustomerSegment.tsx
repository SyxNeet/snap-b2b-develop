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
  Link,
  Text,
  TextField,
} from "@shopify/polaris";
import { SearchIcon, XSmallIcon } from "@shopify/polaris-icons";
import { type Field } from "@shopify/react-form";
import { Fragment, useState } from "react";
import { type BlockingTemplate } from "~/utils/interfaces/quick-order-form";
import { ModalEditBlockingTemplate } from "./components/CustomerSegment/EditBlockingTemplateModal";
import { ModalSelectCustomerSegment } from "./components/CustomerSegment/SelectCustomerSegmentModal";
import {
  type Segment,
  useCustomerSegmentModal,
} from "./hooks/customer-segment/use-customer-segment-modal";

interface Props {
  applyToSegmentList: Field<Segment[]>;
  blockingTemplate: Field<BlockingTemplate>;
  merchant: any;
}

export const CustomerSegment = (props: Props) => {
  const {
    customerSegmentModalState,
    handleBrowseCustomerSegment,
    handleCloseSegmentModal,
    handleScrollToBottom,
    handleSearchSegment,
  } = useCustomerSegmentModal();

  const [searchValue, setSearchValue] = useState<undefined | string>(undefined);

  return (
    <Fragment>
      <InlineGrid columns={{ xs: "1fr", md: "1.5fr 5fr" }} gap="400">
        <Box
          as="section"
          paddingInlineStart={{ xs: "400", sm: "0" }}
          paddingInlineEnd={{ xs: "400", sm: "0" }}
        >
          <BlockStack gap="100">
            <Text as="h2" variant="headingMd">
              Applies to
            </Text>
            <Text as="p" variant="bodyMd" tone="subdued">
              Choose which customers can use this form.
            </Text>
          </BlockStack>
        </Box>

        <Card roundedAbove="xs">
          <BlockStack gap="400">
            <InlineGrid alignItems="end" columns={"3.45fr 78px"} gap="400">
              <TextField
                label="Specific customer segment"
                prefix={<Icon source={SearchIcon} tone="base" />}
                placeholder="Search customer segments"
                value={searchValue}
                onChange={(value) => {
                  setSearchValue(value);
                }}
                autoComplete="off"
              />

              <Button
                variant="secondary"
                size="large"
                onClick={handleBrowseCustomerSegment}
              >
                Browse
              </Button>
            </InlineGrid>

            {props.applyToSegmentList.value.length > 0 && (
              <Card roundedAbove="xs" padding="300">
                <BlockStack gap="300">
                  {props.applyToSegmentList.value
                    .filter(
                      (segment) =>
                        searchValue === undefined ||
                        segment.name
                          .toLowerCase()
                          .includes(searchValue.toLowerCase()),
                    )
                    .map((segment, index) => (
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
                              props.applyToSegmentList.onChange(
                                props.applyToSegmentList.value.filter(
                                  (item) => item.id !== segment.id,
                                ),
                              );
                            }}
                          />
                        </InlineStack>

                        {index !==
                          props.applyToSegmentList.value.length - 1 && (
                          <Bleed marginInline="300">
                            <Divider />
                          </Bleed>
                        )}
                      </Fragment>
                    ))}
                </BlockStack>
              </Card>
            )}

            {props.applyToSegmentList.value.length > 0 && (
              <BlockStack gap="100">
                <ModalEditBlockingTemplate
                  blockingTemplate={props.blockingTemplate}
                  isShowCopyright={props.merchant?.enableCopyright}
                />
                <Text as="p" variant="bodyMd" tone="subdued">
                  This page will be displayed to customers who are unable to
                  access this form.
                </Text>
              </BlockStack>
            )}
          </BlockStack>
        </Card>
      </InlineGrid>

      <ModalSelectCustomerSegment
        isLoading={customerSegmentModalState.isLoading}
        isLoadingMore={customerSegmentModalState.isLoadingMore}
        isOpen={customerSegmentModalState.isOpen}
        selectedSegment={props.applyToSegmentList.value}
        isSearching={customerSegmentModalState.isSearching}
        segmentList={customerSegmentModalState.segmentList}
        onScrolledToBottom={handleScrollToBottom}
        onClose={handleCloseSegmentModal}
        onConfirm={(selectedSegment) => {
          props.applyToSegmentList.onChange(selectedSegment);
          handleCloseSegmentModal();
        }}
        onSearch={handleSearchSegment}
      />
    </Fragment>
  );
};

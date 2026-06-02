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
  InlineError,
  InlineStack,
  Modal,
  Scrollable,
  Text,
  TextField,
} from "@shopify/polaris";
import { SearchIcon, XSmallIcon } from "@shopify/polaris-icons";
import { Fragment, memo, useEffect, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";
interface SpecificCustomersProps {
  isSelected: boolean;
}
interface Customer {
  email: string;
  id: string;
  userName: string;
}
const SpecificCustomers = ({ isSelected }: SpecificCustomersProps) => {
  const [isActiveModalAddCustomers, setIsActiveModalAddCustomers] =
    useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [mainSearchQuery, setMainSearchQuery] = useState("");
  const {
    control,
    watch,
    formState: { errors },
  } = useFormContext();
  const [selectedCustomers, setSelectedCustomers] = useState<Customer[]>([]);
  const customerValue = watch("applyCustomers.customerValue");

  const filteredCustomers = customers.filter((customer) => {
    const searchLower = searchQuery.toLowerCase();
    return (
      customer.userName.toLowerCase().includes(searchLower) ||
      customer.email.toLowerCase().includes(searchLower)
    );
  });

  const filteredSelectedCustomers = customerValue.filter(
    (customer: Customer) => {
      const searchLower = mainSearchQuery.toLowerCase();
      return (
        customer.userName.toLowerCase().includes(searchLower) ||
        customer.email.toLowerCase().includes(searchLower)
      );
    },
  );

  const handleOpenModalAddCustomers = () => {
    if (!isActiveModalAddCustomers) {
      setSelectedCustomers(customerValue);
      setSearchQuery("");
    }
    setIsActiveModalAddCustomers(!isActiveModalAddCustomers);
  };

  useEffect(() => {
    fetch("/api/shop/customers")
      .then((response) => response.json())
      .then((data) => {
        setCustomers(data);
      });
  }, []);

  if (!isSelected) return null;
  return (
    <>
      <BlockStack gap="400">
        <InlineStack gap="100" wrap={false}>
          <Box width="100%">
            <TextField
              label="Customer IDs"
              labelHidden
              prefix={<Icon source={SearchIcon} tone="base" />}
              placeholder="Search selected customers"
              value={mainSearchQuery}
              onChange={setMainSearchQuery}
              autoComplete="off"
            />
          </Box>
          <Button variant="secondary" onClick={handleOpenModalAddCustomers}>
            Browse
          </Button>
        </InlineStack>
        {customerValue.length > 0 ? (
          <Card roundedAbove="xs" padding="300">
            <Scrollable
              style={{ maxHeight: "278px" }}
              vertical={true}
              horizontal={false}
              focusable
            >
              <BlockStack gap="200">
                {filteredSelectedCustomers.length > 0 ? (
                  filteredSelectedCustomers.map(
                    (item: Customer, index: number) => (
                      <Fragment key={item.id}>
                        <InlineStack
                          gap="200"
                          align="space-between"
                          blockAlign="center"
                          wrap={false}
                        >
                          <BlockStack gap="050">
                            <Text as="p" variant="bodyMd" fontWeight="medium">
                              {item?.userName}
                            </Text>
                            <Text as="p" variant="bodyMd">
                              {item?.email}
                            </Text>
                          </BlockStack>

                          <Controller
                            control={control}
                            name="applyCustomers.customerValue"
                            render={({ field }) => {
                              return (
                                <Button
                                  variant="plain"
                                  icon={XSmallIcon}
                                  onClick={() => {
                                    field.onChange(
                                      field.value.filter(
                                        (customer: Customer) =>
                                          customer.id !== item.id,
                                      ),
                                    );
                                  }}
                                />
                              );
                            }}
                          />
                        </InlineStack>

                        {index !== filteredSelectedCustomers.length - 1 && (
                          <Bleed marginInline="300">
                            <Divider />
                          </Bleed>
                        )}
                      </Fragment>
                    ),
                  )
                ) : (
                  <EmptyState
                    heading="No customers found"
                    image="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/EmptyStateBanner.svg?v=1749000349"
                  >
                    <p>Try adjusting your search terms</p>
                  </EmptyState>
                )}
              </BlockStack>
            </Scrollable>
          </Card>
        ) : (
          <Card roundedAbove="xs">
            <Bleed marginBlockStart="500" marginBlockEnd="1600">
              <EmptyState
                heading="No customers added"
                image="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/EmptyStateBanner_f9ce8d3c-992e-4d48-9e8f-dd923dc29a46.svg?v=1755670177"
              >
                <p>Select customers to apply this rule</p>
              </EmptyState>
            </Bleed>
          </Card>
        )}
      </BlockStack>

      {(errors.applyCustomers as any)?.customerValue && (
        <InlineError
          message={(errors.applyCustomers as any)?.customerValue?.message}
          fieldID="apply-specific-customers"
        />
      )}

      <Controller
        control={control}
        name="applyCustomers.customerValue"
        render={({ field }) => {
          return (
            <Modal
              open={isActiveModalAddCustomers}
              onClose={handleOpenModalAddCustomers}
              title="Add customers"
              primaryAction={{
                content: "Add",
                onAction: () => {
                  field.onChange(selectedCustomers);
                  handleOpenModalAddCustomers();
                },
              }}
              footer={
                <Text as="p" variant="bodyMd" tone="subdued">
                  {selectedCustomers.length} customers selected
                </Text>
              }
            >
              <Modal.Section>
                <BlockStack gap="300">
                  <TextField
                    label="Search customers by name or email"
                    prefix={<Icon source={SearchIcon} tone="base" />}
                    placeholder="Search customers"
                    value={searchQuery}
                    onChange={setSearchQuery}
                    autoComplete="off"
                  />

                  <BlockStack gap="300">
                    <Bleed marginInline="400">
                      <Divider />
                    </Bleed>

                    {filteredCustomers.length > 0 ? (
                      filteredCustomers.map((item, index) => (
                        <Fragment key={item.id}>
                          <InlineStack
                            gap="300"
                            wrap={false}
                            align="start"
                            blockAlign="center"
                          >
                            <Checkbox
                              label="Basic checkbox"
                              labelHidden
                              checked={selectedCustomers.some(
                                (customer) => customer.id === item.id,
                              )}
                              onChange={() => {
                                const isSelected = selectedCustomers.some(
                                  (customers) => customers.id === item.id,
                                );
                                if (isSelected) {
                                  setSelectedCustomers(
                                    selectedCustomers.filter(
                                      (customer) => customer.id !== item.id,
                                    ),
                                  );
                                } else {
                                  setSelectedCustomers([
                                    ...selectedCustomers,
                                    {
                                      id: item.id,
                                      email: item.email,
                                      userName: item.userName,
                                    },
                                  ]);
                                }
                              }}
                            />
                            <BlockStack gap="0">
                              <Text as="p" variant="bodyMd" fontWeight="medium">
                                {item?.userName}
                              </Text>
                              <Text as="p" variant="bodyMd">
                                {item?.email}
                              </Text>
                            </BlockStack>
                          </InlineStack>

                          {index !== filteredCustomers.length - 1 && (
                            <Bleed marginInline="400">
                              <Divider />
                            </Bleed>
                          )}
                        </Fragment>
                      ))
                    ) : (
                      <EmptyState
                        heading="No customers found"
                        image="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/EmptyStateBanner.svg?v=1749000349"
                      >
                        <p>Try adjusting your search terms</p>
                      </EmptyState>
                    )}
                  </BlockStack>
                </BlockStack>
              </Modal.Section>
            </Modal>
          );
        }}
      />
    </>
  );
};
export const RenderSpecificCustomers = memo(SpecificCustomers);

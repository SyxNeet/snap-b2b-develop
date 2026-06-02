import {
  Bleed,
  BlockStack,
  Card,
  ChoiceList,
  Divider,
  Text,
} from "@shopify/polaris";
import { useCallback } from "react";
import { RenderSpecificCustomers } from "./RenderSpecificCustomers";
import { RenderCustomerWithTag } from "./RenderCustomerWithTag";
import { Controller, useFormContext } from "react-hook-form";

export default function ApplyCustomersTax() {
  const { control } = useFormContext();

  const renderSpecificCustomers = useCallback(
    (isSelected: boolean) => (
      <RenderSpecificCustomers isSelected={isSelected} />
    ),
    [],
  );
  const renderCustomersWithTag = useCallback(
    (isSelected: boolean) => <RenderCustomerWithTag isSelected={isSelected} />,
    [],
  );

  return (
    <Card roundedAbove="xs">
      <BlockStack gap="300">
        <Text as="h2" variant="headingSm">
          Apply to customers
        </Text>

        <Bleed marginInline="400">
          <Divider />
        </Bleed>
        <Controller
          control={control}
          name="applyCustomers.type"
          render={({ field }) => {
            return (
              <ChoiceList
                title="Apply to customers"
                titleHidden
                choices={[
                  { label: "All customers", value: "all_customers" },
                  {
                    label: "Logged in customers",
                    value: "logged_in_customers",
                  },
                  {
                    label: "Non-logged in customers",
                    value: "Non_logged_in_customers",
                  },
                  {
                    label: "Specific customers",
                    value: "specific_customers",
                    renderChildren: renderSpecificCustomers,
                  },
                  {
                    label: "Customers with tag",
                    value: "customers_with_tag",
                    renderChildren: renderCustomersWithTag,
                  },
                ]}
                selected={field.value}
                onChange={field.onChange}
              />
            );
          }}
        />
      </BlockStack>
    </Card>
  );
}

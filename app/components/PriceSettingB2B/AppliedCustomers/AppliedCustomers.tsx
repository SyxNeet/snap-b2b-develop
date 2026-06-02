import {
  BlockStack,
  Card,
  ChoiceList,
  InlineStack,
  Text,
} from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import type { B2BPricingSetting } from "~/utils/interface";
import { AutoCompleteCustomerTags } from "./AutoCompleteCustomerTag";

export const ApplyCustomer = () => {
  const { control } = useFormContext<B2BPricingSetting>();

  return (
    <Card roundedAbove="xs">
      <InlineStack align="space-between" gap="200">
        <Text as="h2" variant="headingMd">
          Applied customers
        </Text>
      </InlineStack>

      <div className="mt-4 flex flex-col">
        <BlockStack gap="200">
          <Controller
            name="applyCustomerType"
            control={control}
            render={({ field }) => (
              <>
                <ChoiceList
                  title=""
                  choices={[
                    { label: "All customers", value: "ALL_CUSTOMERS" },
                    {
                      label: "Logged in customers",
                      value: "LOGGED_IN_CUSTOMERS",
                    },
                    {
                      label: "Non-logged in customers",
                      value: "NON_LOGGED_IN_CUSTOMERS",
                    },
                    {
                      label: "Customers with tag",
                      value: "CUSTOMER_TAGS",
                    },
                  ]}
                  selected={[field.value]}
                  onChange={(value) => {
                    field.onChange(value[0]);
                  }}
                />
                {field.value === "CUSTOMER_TAGS" && (
                  <AutoCompleteCustomerTags name="applyCustomerValue" />
                )}
              </>
            )}
          />

          {/* {props.applyCustomerType.value === "CUSTOMER_TAGS" && (
             
            )} */}
        </BlockStack>
      </div>
    </Card>
  );
};

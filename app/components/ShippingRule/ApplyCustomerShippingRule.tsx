import {
  Bleed,
  BlockStack,
  Card,
  ChoiceList,
  Divider,
  Text,
} from "@shopify/polaris";
import { useCallback } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { type ShippingRuleSchema } from "~/routes/app.shipping-rules_.$id";
import { AutoCompleteCustomerTags } from "../PriceSettingB2B/AppliedCustomers/AutoCompleteCustomerTag";
import { SpecificCustomersShippingRule } from "./AppliedCustomers/SpecificCustomersShippingRule";

interface ApplyCustomerShippingRuleProps {
  applyToCustomerValueRef: React.RefObject<HTMLDivElement>;
}

export const ApplyCustomerShippingRule = (
  props: ApplyCustomerShippingRuleProps,
) => {
  const { control, setValue, setError } = useFormContext<ShippingRuleSchema>();

  const renderSpecificCustomers = useCallback(
    (isSelected: boolean) => (
      <SpecificCustomersShippingRule
        isSelected={isSelected}
        applyToCustomerValueRef={props.applyToCustomerValueRef}
      />
    ),
    [props.applyToCustomerValueRef],
  );

  const renderCustomersWithTag = useCallback(
    (isSelected: boolean) =>
      isSelected && (
        <AutoCompleteCustomerTags
          name="applyToCustomerValue"
          applyToCustomerValueRef={props.applyToCustomerValueRef}
        />
      ),
    [props.applyToCustomerValueRef],
  );

  return (
    <Card roundedAbove="xs">
      <BlockStack gap="400">
        <Text as="h2" variant="headingSm">
          Applied customers
        </Text>

        <Bleed marginInline="400">
          <Divider />
        </Bleed>

        <Controller
          control={control}
          name="applyToCustomerType"
          render={({ field, fieldState: { error } }) => {
            return (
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
                    label: "Specific customers",
                    value: "SPECIFIC_CUSTOMERS",
                    renderChildren: renderSpecificCustomers,
                  },
                  {
                    label: "Customers with tag",
                    value: "CUSTOMER_HAS_TAGS",
                    renderChildren: renderCustomersWithTag,
                  },
                ]}
                selected={[field.value]}
                onChange={(value) => {
                  field.onChange(value[0]);
                  if (
                    value[0] === "SPECIFIC_CUSTOMERS" ||
                    value[0] === "CUSTOMER_HAS_TAGS"
                  ) {
                    setValue("applyToCustomerValue", []);
                    setError("applyToCustomerValue", {
                      message: "",
                    });
                  } else {
                    setValue("limitAppliedPerCustomer", false);
                    setValue("limitAppliedPerCustomerValue", null);
                  }
                }}
                error={error?.message}
              />
            );
          }}
        />
      </BlockStack>
    </Card>
  );
};

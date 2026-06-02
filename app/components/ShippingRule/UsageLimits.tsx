import {
  Bleed,
  BlockStack,
  Box,
  Card,
  ChoiceList,
  Divider,
  Text,
  TextField,
} from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import { type ShippingRuleSchema } from "~/routes/app.shipping-rules_.$id";

interface UsageLimitsProps {
  limitAppliedInTotalValueRef: React.RefObject<HTMLDivElement>;
  limitAppliedPerCustomerValueRef: React.RefObject<HTMLDivElement>;
}

const UsageLimits = (props: UsageLimitsProps) => {
  const { setValue, watch, control } = useFormContext<ShippingRuleSchema>();

  const handleChange = (value: string[]) => {
    if (value.includes("Limit_applied_in_total")) {
      setValue("limitAppliedInTotal", true, { shouldDirty: true });
    } else {
      setValue("limitAppliedInTotal", false, { shouldDirty: true });
    }

    if (value.includes("Limit_applied_per_customer")) {
      setValue("limitAppliedPerCustomer", true, { shouldDirty: true });
    } else {
      setValue("limitAppliedPerCustomer", false, { shouldDirty: true });
    }
  };

  const watchLimitAppliedInTotal = watch("limitAppliedInTotal");
  const watchApplyCustomerType = watch("applyToCustomerType");
  const watchLimitAppliedPerCustomer = watch("limitAppliedPerCustomer");

  const renderTextFiledLimitApplyInTotal = (isSelected: boolean) =>
    isSelected && (
      <Box width="100%" maxWidth="428px">
        <Controller
          control={control}
          name="limitAppliedInTotalValue"
          render={({ field, fieldState: { error } }) => (
            <div ref={props.limitAppliedInTotalValueRef}>
              <TextField
                label="Limit number of times this rule can be applied in total"
                labelHidden
                autoComplete="off"
                value={field.value !== null ? field.value : ""}
                onChange={field.onChange}
                error={error?.message}
                type="number"
              />
            </div>
          )}
        />
      </Box>
    );

  const disableWithCustomers = [
    "ALL_CUSTOMERS",
    "LOGGED_IN_CUSTOMERS",
    "NON_LOGGED_IN_CUSTOMERS",
  ].some((key) => watchApplyCustomerType === key);

  return (
    <Card roundedAbove="xs">
      <BlockStack gap="400">
        <Text as="h2" variant="headingSm">
          Usage limits
        </Text>

        <Bleed marginInline="400">
          <Divider />
        </Bleed>

        <ChoiceList
          title="Choice Usage limits"
          titleHidden
          allowMultiple
          choices={[
            {
              label: "Limit number of times this rule can be applied in total",
              value: "Limit_applied_in_total",
              renderChildren: renderTextFiledLimitApplyInTotal,
            },
            {
              label:
                "Limit number of times this rule can be applied per customer",
              value: "Limit_applied_per_customer",
              disabled: disableWithCustomers,
              renderChildren(isSelected) {
                return (
                  isSelected && (
                    <Box width="100%" maxWidth="428px">
                      <Controller
                        control={control}
                        name="limitAppliedPerCustomerValue"
                        render={({ field, fieldState: { error } }) => (
                          <div ref={props.limitAppliedPerCustomerValueRef}>
                            <TextField
                              label="Limit number of times this rule can be applied per customer"
                              labelHidden
                              autoComplete="off"
                              value={field.value !== null ? field.value : ""}
                              onChange={field.onChange}
                              error={error?.message}
                              type="number"
                            />
                          </div>
                        )}
                      />
                    </Box>
                  )
                );
              },
            },
          ]}
          selected={[
            watchLimitAppliedInTotal ? "Limit_applied_in_total" : "",
            watchLimitAppliedPerCustomer ? "Limit_applied_per_customer" : "",
          ]}
          onChange={handleChange}
        />
      </BlockStack>
    </Card>
  );
};

export default UsageLimits;

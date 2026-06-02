import { BlockStack, Card, Checkbox, ChoiceList, Text } from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import SelectCustomerTags from "~/components/common/SelectCustomerTags";
import type { HidePriceSetting } from "~/interfaces/hide-price";
import { AutoCompleteHidePriceCustomer } from "./AutoCompleteHidePriceCustomer";

export const HidePriceWithCustomers = () => {
  const {
    control,
    setValue,
    watch,
    formState: { errors },
    clearErrors,
  } = useFormContext<HidePriceSetting>();

  return (
    <Card roundedAbove="xs">
      <BlockStack gap="300">
        <Text as="h2" variant="headingSm">
          Hide price on what customer?
        </Text>

        <Controller
          control={control}
          name="hidePriceOnCustomer.type"
          render={({ field }) => (
            <ChoiceList
              disabled={watch("logic") === "do_not_hide_price"}
              title=""
              choices={[
                { label: "All customers", value: "all_customers" },
                {
                  label: "Non-logged in customers",
                  value: "non_logged_in_customers",
                },
                {
                  label: "Customers tags",
                  value: "customer_tags",
                  renderChildren: (isSelected) =>
                    isSelected &&
                    watch("logic") !== "do_not_hide_price" && (
                      <Controller
                        control={control}
                        name="hidePriceOnCustomer.value"
                        render={({ field }) => (
                          <AutoCompleteHidePriceCustomer
                            type="CUSTOMER_TAGS"
                            selectedOptions={field.value}
                            onChange={(selected) => {
                              field.onChange(selected);
                            }}
                            onRemove={(selected) => {
                              field.onChange(
                                field.value.filter(
                                  (value) => value !== selected,
                                ),
                              );
                            }}
                            error={errors.hidePriceOnCustomer?.value?.message}
                          />
                        )}
                        rules={{
                          validate: (value) => {
                            if (value.length === 0) {
                              return "Please select at least one tag";
                            }
                          },
                        }}
                      />
                    ),
                },
                {
                  label: "Specific markets",
                  value: "specific_markets",
                  renderChildren: (isSelected) =>
                    isSelected &&
                    watch("logic") !== "do_not_hide_price" && (
                      <Controller
                        control={control}
                        name="hidePriceOnCustomer.value"
                        render={({ field }) => (
                          <AutoCompleteHidePriceCustomer
                            type="SPECIFIC_MARKETS"
                            selectedOptions={field.value}
                            onChange={(selected) => {
                              field.onChange(selected);
                            }}
                            onRemove={(selected) => {
                              field.onChange(
                                field.value.filter(
                                  (value) => value !== selected,
                                ),
                              );
                            }}
                            error={errors.hidePriceOnCustomer?.value?.message}
                          />
                        )}
                        rules={{
                          validate: (value) => {
                            if (value.length === 0) {
                              return "Please select at least one market";
                            }
                          },
                        }}
                      />
                    ),
                },
              ]}
              selected={[field.value]}
              onChange={(selected: string[]) => {
                clearErrors("hidePriceOnCustomer.value");
                field.onChange(selected[0]);
                setValue("hidePriceOnCustomer.value", []);
              }}
            />
          )}
        />

        {watch("hidePriceOnCustomer.type") === "all_customers" && (
          <BlockStack>
            <Controller
              name="hidePriceOnCustomer.isExcludeCustomer"
              control={control}
              render={({ field }) => (
                <Checkbox
                  label="Exclude customers"
                  checked={field.value}
                  onChange={(value) => {
                    field.onChange(value);
                  }}
                  disabled={watch("logic") === "do_not_hide_price"}
                />
              )}
            />
            {watch("hidePriceOnCustomer.isExcludeCustomer") && (
              <Controller
                control={control}
                name="hidePriceOnCustomer.excludeCustomerOption"
                render={({ field, fieldState }) => (
                  <ChoiceList
                    title=""
                    titleHidden
                    disabled={watch("logic") === "do_not_hide_price"}
                    choices={[
                      {
                        label: "Customer tags",
                        value: "customer-tags",
                        renderChildren(isSelected) {
                          return (
                            isSelected && (
                              <Controller
                                control={control}
                                name="hidePriceOnCustomer.excludeCustomersValue"
                                rules={{
                                  validate(value) {
                                    if (value.length === 0) {
                                      return "Please select at least one tag";
                                    }
                                    return true;
                                  },
                                }}
                                render={({ field, fieldState }) => (
                                  <SelectCustomerTags
                                    value={field.value}
                                    onSelect={(value) => {
                                      field.onChange(value);
                                    }}
                                    onRemove={(value) => {
                                      field.onChange(
                                        field.value.filter(
                                          (item) => item !== value,
                                        ),
                                      );
                                    }}
                                    errorMessage={fieldState.error?.message}
                                  />
                                )}
                              />
                            )
                          );
                        },
                      },
                    ]}
                    selected={[field.value ?? ""]}
                    onChange={([value]) => {
                      field.onChange(value);
                    }}
                    error={fieldState.error?.message}
                  />
                )}
              />
            )}
          </BlockStack>
        )}
      </BlockStack>
    </Card>
  );
};

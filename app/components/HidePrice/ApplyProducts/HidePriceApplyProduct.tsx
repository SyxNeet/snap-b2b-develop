import { BlockStack, Card, ChoiceList, Text } from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import type { HidePriceSetting } from "~/interfaces/hide-price";
import "~/styles/IndexTableSpecificSelected.css";
import { ResourcePicker } from "./ResourcePicker";

export function HidePriceApplyProduct() {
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
          Hide price on what product?
        </Text>

        <Controller
          control={control}
          name="hidePriceOnProduct.type"
          render={({ field }) => (
            <ChoiceList
              disabled={watch("logic") === "do_not_hide_price"}
              title=""
              choices={[
                { label: "All products", value: "all_products" },
                {
                  label: "Specific products",
                  value: "specific_products",
                  renderChildren: (isSelected) =>
                    isSelected &&
                    watch("logic") !== "do_not_hide_price" && (
                      <Controller
                        control={control}
                        name="hidePriceOnProduct.value"
                        render={({ field }) => (
                          <ResourcePicker
                            selectedItems={field.value}
                            value="SPECIFIC_PRODUCTS"
                            onChange={(data) => {
                              field.onChange(
                                data.map(({ id, handle, title }) => ({
                                  id,
                                  handle,
                                  title,
                                })),
                              );
                            }}
                            onRemove={(data) => {
                              field.onChange(
                                field.value.filter(({ id }) => id !== data.id),
                              );
                            }}
                            error={errors.hidePriceOnProduct?.value?.message}
                          />
                        )}
                        rules={{
                          validate: (value) => {
                            if (value.length === 0) {
                              return "Please select at least one product";
                            }
                          },
                        }}
                      />
                    ),
                },
                {
                  label: "Specific collections",
                  value: "specific_collections",
                  renderChildren: (isSelected) =>
                    isSelected &&
                    watch("logic") !== "do_not_hide_price" && (
                      <Controller
                        rules={{
                          validate: (value) => {
                            if (value.length === 0) {
                              return "Please select at least one collection";
                            }
                          },
                        }}
                        control={control}
                        name="hidePriceOnProduct.value"
                        render={({ field }) => (
                          <ResourcePicker
                            selectedItems={field.value}
                            value="SPECIFIC_COLLECTIONS"
                            onChange={(data) => {
                              field.onChange(
                                data.map(({ id, handle, title }) => ({
                                  id,
                                  handle,
                                  title,
                                })),
                              );
                            }}
                            onRemove={(data) => {
                              field.onChange(
                                field.value.filter(({ id }) => id !== data.id),
                              );
                            }}
                            error={errors.hidePriceOnProduct?.value?.message}
                          />
                        )}
                      />
                    ),
                },
              ]}
              selected={[field.value]}
              onChange={(selected: string[]) => {
                clearErrors("hidePriceOnProduct.value");
                field.onChange(selected[0]);
                setValue("hidePriceOnProduct.value", []);
              }}
            />
          )}
        />
      </BlockStack>
    </Card>
  );
}

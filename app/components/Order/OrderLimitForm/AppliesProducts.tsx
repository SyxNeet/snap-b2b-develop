import { BlockStack, Checkbox, ChoiceList, Divider } from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import { CardWithHeader } from "~/components/common";
import SelectSpecificCollection from "~/components/common/SelectSpecificCollection";
import SelectSpecificProduct from "~/components/common/SelectSpecificProduct";
import type { OrderLimitFormData } from "~/modules/order-limit/schemas/order-limit.schema";

export function AppliesProducts() {
  const { control, watch, setValue, setError } =
    useFormContext<OrderLimitFormData>();

  const applyProductType = watch("applyProductType");
  const excludeProducts = watch("excludeProducts");

  return (
    <CardWithHeader title="Applies to Products">
      <BlockStack gap="200">
        <Controller
          name="applyProductType"
          control={control}
          shouldUnregister={false}
          render={({ field }) => (
            <ChoiceList
              title=""
              choices={[
                { label: "All products", value: "ALL_PRODUCTS" },
                {
                  label: "Specific products",
                  value: "SPECIFIC_PRODUCTS",
                  renderChildren(isSelected) {
                    return (
                      isSelected && (
                        <Controller
                          name="applyProductValue"
                          control={control}
                          shouldUnregister={false}
                          render={({ field, fieldState: { error } }) => (
                            <div data-ol-field="applyProductValue">
                              <SelectSpecificProduct
                                value={field.value || []}
                                onChange={(products) =>
                                  field.onChange(
                                    products.map((p) => {
                                      return {
                                        id: p.id,
                                        images: [p.images[0]],
                                        variants: p.variants.map((v: any) => ({
                                          id: v.id,
                                        })),
                                        title: p.title,
                                      };
                                    }),
                                  )
                                }
                                onRemove={(productId) => {
                                  const updated = (field.value || []).filter(
                                    (p: any) => p.id !== productId,
                                  );
                                  field.onChange(updated);
                                }}
                                errorMessage={error?.message}
                                isShowEditIcon={false}
                              />
                            </div>
                          )}
                        />
                      )
                    );
                  },
                },
                {
                  label: "Specific collection",
                  value: "SPECIFIC_COLLECTIONS",
                  renderChildren(isSelected) {
                    return (
                      isSelected && (
                        <Controller
                          name="applyProductValue"
                          control={control}
                          shouldUnregister={false}
                          render={({ field, fieldState: { error } }) => (
                            <div data-ol-field="applyProductValue">
                              <SelectSpecificCollection
                                value={field.value || []}
                                onChange={(collections) =>
                                  field.onChange(collections)
                                }
                                onRemove={(collectionId) => {
                                  const updated = (field.value || []).filter(
                                    (c: any) => c.id !== collectionId,
                                  );
                                  field.onChange(updated);
                                }}
                                errorMessage={error?.message}
                              />
                            </div>
                          )}
                        />
                      )
                    );
                  },
                },
              ]}
              selected={[field.value]}
              onChange={(value) => {
                field.onChange(value[0]);
                setValue("applyProductValue", []);
                setError("applyProductValue", {
                  message: "",
                });
              }}
            />
          )}
        />

        {/* Exclude products section */}
        {applyProductType === "ALL_PRODUCTS" && (
          <>
            <Divider />
            <BlockStack>
              <Controller
                name="excludeProducts"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    label="Exclude products"
                    checked={field.value}
                    onChange={(value) => {
                      field.onChange(value);
                      setValue("excludeProductValue", []);
                      setError("excludeProductValue", {
                        message: "",
                      });
                    }}
                  />
                )}
              />

              {excludeProducts && (
                <Controller
                  control={control}
                  name="excludeProductOption"
                  render={({ field }) => (
                    <ChoiceList
                      title=""
                      choices={[
                        {
                          label: "Exclude specific products",
                          value: "SPECIFIC_PRODUCTS",
                          renderChildren(isSelected) {
                            return (
                              isSelected && (
                                <Controller
                                  name="excludeProductValue"
                                  control={control}
                                  render={({
                                    field,
                                    fieldState: { error },
                                  }) => (
                                    <div data-ol-field="excludeProductValue">
                                      <SelectSpecificProduct
                                        value={field.value || []}
                                        onChange={(products) =>
                                          field.onChange(
                                            products.map((p) => {
                                              return {
                                                id: p.id,
                                                images: [p.images[0]],
                                                variants: p.variants.map(
                                                  (v: any) => ({
                                                    id: v.id,
                                                  }),
                                                ),
                                                title: p.title,
                                              };
                                            }),
                                          )
                                        }
                                        onRemove={(productId) => {
                                          const updated = (
                                            field.value || []
                                          ).filter(
                                            (p: any) => p.id !== productId,
                                          );
                                          field.onChange(updated);
                                        }}
                                        errorMessage={error?.message}
                                        isShowEditIcon={false}
                                      />
                                    </div>
                                  )}
                                />
                              )
                            );
                          },
                        },
                        {
                          label: "Exclude specific collection",
                          value: "SPECIFIC_COLLECTIONS",
                          renderChildren(isSelected) {
                            return (
                              isSelected && (
                                <Controller
                                  name="excludeProductValue"
                                  control={control}
                                  render={({
                                    field,
                                    fieldState: { error },
                                  }) => (
                                    <div data-ol-field="excludeProductValue">
                                      <SelectSpecificCollection
                                        value={field.value || []}
                                        onChange={(collections) =>
                                          field.onChange(collections)
                                        }
                                        onRemove={(collectionId) => {
                                          const updated = (
                                            field.value || []
                                          ).filter(
                                            (c: any) => c.id !== collectionId,
                                          );
                                          field.onChange(updated);
                                        }}
                                        errorMessage={error?.message}
                                      />
                                    </div>
                                  )}
                                />
                              )
                            );
                          },
                        },
                      ]}
                      selected={[field.value]}
                      onChange={(value) => {
                        field.onChange(value[0]);
                        setValue("excludeProductValue", []);
                        setError("excludeProductValue", {
                          message: "",
                        });
                      }}
                    />
                  )}
                />
              )}
            </BlockStack>
          </>
        )}
      </BlockStack>
    </CardWithHeader>
  );
}

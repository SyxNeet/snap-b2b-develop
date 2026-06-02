import { useLoaderData } from "@remix-run/react";
import {
  Bleed,
  BlockStack,
  Box,
  Button,
  Checkbox,
  ChoiceList,
  Divider,
  InlineGrid,
  InlineStack,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import { DeleteIcon, PlusIcon } from "@shopify/polaris-icons";

import {
  Controller,
  useFieldArray,
  useFormContext,
  useWatch,
} from "react-hook-form";
import { type QuantityBreakFormValues } from "~/domains/quantity-break/types";
import { CardWithHeader } from "../common";
import SelectCustomerSegment from "../common/SelectCustomerSegment";
import SelectCustomerTags from "../common/SelectCustomerTags";
import SelectSpecificCollection from "../common/SelectSpecificCollection";
import SelectSpecificCustomer from "../common/SelectSpecificCustomer";
import SelectSpecificProduct from "../common/SelectSpecificProduct";

interface DiscountRange {
  quantityFrom: string;
  quantityTo: string;
  discountType: "percentage" | "fixed";
  value: string;
}

export default function DiscountSettings() {
  const {
    control,
    formState: { errors },
    watch,
    setValue,
    setError,
  } = useFormContext<QuantityBreakFormValues>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "discountRanges",
  });
  const watchDiscountRanges = useWatch({
    control,
    name: "discountRanges",
  }) as DiscountRange[];
  const isSetQuantityTo = useWatch({
    control,
    name: "isSetQuantityTo",
  }) as boolean;

  const loaderData = useLoaderData<any>();
  const addDiscountRange = () => {
    // Get the last range's quantityTo value and add 1 for the new range's quantityFrom
    const lastRange = watchDiscountRanges[watchDiscountRanges.length - 1];
    const baseFrom = (() => {
      if (!lastRange) return 0;
      if (isSetQuantityTo) {
        const lastQuantityTo = parseInt(lastRange.quantityTo, 10);
        return Number.isNaN(lastQuantityTo) ? 0 : lastQuantityTo;
      }
      const lastQuantityFrom = parseInt(lastRange.quantityFrom, 10);
      return Number.isNaN(lastQuantityFrom) ? 0 : lastQuantityFrom;
    })();

    append({
      quantityFrom: baseFrom > 0 ? String(baseFrom + 1) : "1",
      quantityTo: "",
      discountType: "percentage",
      value: "0",
    });
  };

  const removeDiscountRange = (index: number) => {
    remove(index);
  };

  // Handle quantity validation and auto-correction
  const handleQuantityToBlur = (index: number, value: string) => {
    const quantityFrom = watchDiscountRanges[index]?.quantityFrom;
    if (quantityFrom && value) {
      const fromValue = parseInt(quantityFrom, 10);
      const toValue = parseInt(value, 10);

      // If quantity to is less than quantity from, auto-correct to quantity from + 1
      if (toValue <= fromValue) {
        setValue(
          `discountRanges.${index}.quantityTo`,
          (fromValue + 1).toString(),
        );
      }
    }
  };

  // Handle percentage validation
  const handleValueChange = (
    index: number,
    value: string,
    discountType: string,
  ) => {
    if (discountType === "percentage" && value) {
      const numValue = parseFloat(value);
      if (numValue > 100) {
        // Auto-correct to 100 if user enters more than 100
        setValue(`discountRanges.${index}.value`, "100", {
          shouldDirty: true,
        });
      } else {
        setValue(`discountRanges.${index}.value`, value, {
          shouldDirty: true,
        });
      }
    } else {
      setValue(`discountRanges.${index}.value`, value, {
        shouldDirty: true,
      });
    }
  };

  // Ensure quantityFrom respects both previous range and current range's quantityTo
  const handleQuantityFromBlur = (index: number, value: string) => {
    if (!value) return;

    const prevQuantityTo = watchDiscountRanges[index - 1]?.quantityTo;
    const prevQuantityFrom = watchDiscountRanges[index - 1]?.quantityFrom;
    const currentQuantityTo = watchDiscountRanges[index]?.quantityTo;

    const fromValue = parseInt(value, 10);
    if (Number.isNaN(fromValue)) return;

    let nextFromValue = fromValue;

    // If current range has a quantityTo and from >= to, set from to to - 1
    if (isSetQuantityTo && currentQuantityTo) {
      const toValue = parseInt(currentQuantityTo, 10);
      if (!Number.isNaN(toValue) && nextFromValue >= toValue) {
        nextFromValue = toValue - 1;
      }
    }

    // Ensure from is greater than previous boundary depending on isSetQuantityTo
    if (index > 0) {
      if (isSetQuantityTo && prevQuantityTo) {
        const prevToValue = parseInt(prevQuantityTo, 10);
        if (!Number.isNaN(prevToValue)) {
          const minAllowed = prevToValue + 1;
          if (nextFromValue < minAllowed) {
            nextFromValue = minAllowed;
          }
        }
      } else if (!isSetQuantityTo && prevQuantityFrom) {
        const prevFromValue = parseInt(prevQuantityFrom, 10);
        if (!Number.isNaN(prevFromValue)) {
          const minAllowed = prevFromValue + 1;
          if (nextFromValue < minAllowed) {
            nextFromValue = minAllowed;
          }
        }
      }
    }

    if (nextFromValue < 1) nextFromValue = 1;

    if (nextFromValue !== fromValue) {
      setValue(`discountRanges.${index}.quantityFrom`, String(nextFromValue));
    }
  };

  return (
    <div className="mb-4">
      <BlockStack gap={"200"}>
        <CardWithHeader title="Applies to Customers">
          <Controller
            name="appliesTo"
            control={control}
            rules={{ required: "Please select customer targeting" }}
            render={({ field }) => (
              <div data-qb-field="appliesTo">
                <BlockStack gap="200">
                  <ChoiceList
                    title={""}
                    choices={[
                      { label: "All customers", value: "all-customers" },
                      {
                        label: "Logged-in customers",
                        value: "logged-in-customers",
                      },
                      {
                        label: "Specific customers",
                        value: "specific-customers",
                        renderChildren(isSelected) {
                          return (
                            isSelected && (
                              <div data-qb-field="specificCustomers">
                                <Controller
                                  control={control}
                                  name="specificCustomers"
                                  render={({ field, fieldState }) => (
                                    <SelectSpecificCustomer
                                      isShowEmptyState={false}
                                      selectedCustomers={field.value}
                                      errorMessage={fieldState.error?.message}
                                      onAddCustomers={(customers) => {
                                        field.onChange(customers);
                                      }}
                                      onDeleteCustomer={(customerId) => {
                                        field.onChange(
                                          field.value.filter(
                                            (customer) =>
                                              customer.id !== customerId,
                                          ),
                                        );
                                      }}
                                    />
                                  )}
                                />
                              </div>
                            )
                          );
                        },
                      },
                      {
                        label: "Customer segments",
                        value: "customer-segments",
                        renderChildren(isSelected) {
                          return (
                            isSelected && (
                              <div data-qb-field="customerSegments">
                                <Controller
                                  control={control}
                                  name="customerSegments"
                                  render={({ field, fieldState }) => (
                                    <SelectCustomerSegment
                                      customerSegmentValue={field.value}
                                      onChange={(value) => {
                                        field.onChange(value);
                                      }}
                                      onRemove={(id) => {
                                        field.onChange(
                                          field.value.filter(
                                            (item) => item.id !== id,
                                          ),
                                        );
                                      }}
                                      errorMessage={fieldState.error?.message}
                                    />
                                  )}
                                />
                              </div>
                            )
                          );
                        },
                      },
                      {
                        label: "Customer tags",
                        value: "customer-tags",
                        renderChildren(isSelected) {
                          return (
                            isSelected && (
                              <div data-qb-field="customerTags">
                                <Controller
                                  control={control}
                                  name="customerTags"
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
                              </div>
                            )
                          );
                        },
                      },
                    ]}
                    selected={field.value ? [field.value] : []}
                    onChange={(value) => {
                      field.onChange(value[0]);
                      setValue("specificCollections", []);
                      setValue("customerSegments", []);
                      setValue("customerTags", []);
                      setValue("isExcludeCustomers", false);
                    }}
                  />

                  {errors.appliesTo && (
                    <Text as="p" tone="critical">
                      {errors.appliesTo.message}
                    </Text>
                  )}
                </BlockStack>
              </div>
            )}
          />

          {(watch("appliesTo") === "all-customers" ||
            watch("appliesTo") === "logged-in-customers") && (
            <BlockStack>
              <Controller
                name="isExcludeCustomers"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    label="Exclude customers"
                    checked={field.value}
                    onChange={(value) => {
                      field.onChange(value);
                      setValue("excludeCustomerOption", null);
                    }}
                  />
                )}
              />
              {watch("isExcludeCustomers") && (
                <Controller
                  control={control}
                  name="excludeCustomerOption"
                  render={({ field, fieldState }) => (
                    <ChoiceList
                      title=""
                      titleHidden
                      choices={[
                        {
                          label: "Exclude specific customers",
                          value: "specific-customers",
                          renderChildren(isSelected) {
                            return (
                              isSelected && (
                                <Controller
                                  control={control}
                                  name="excludeCustomersValue"
                                  render={({ field, fieldState }) => (
                                    <SelectSpecificCustomer
                                      isShowEmptyState={false}
                                      selectedCustomers={field.value}
                                      errorMessage={fieldState.error?.message}
                                      onAddCustomers={(customers) => {
                                        field.onChange(customers);
                                      }}
                                      onDeleteCustomer={(customerId) => {
                                        field.onChange(
                                          field.value.filter(
                                            (customer) =>
                                              customer.id !== customerId,
                                          ),
                                        );
                                      }}
                                    />
                                  )}
                                />
                              )
                            );
                          },
                        },
                        {
                          label: "Exclude customer tags",
                          value: "customer-tags",
                          renderChildren(isSelected) {
                            return (
                              isSelected && (
                                <Controller
                                  control={control}
                                  name="excludeCustomerTagsValue"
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
                        setValue("excludeCustomersValue", []);
                        setValue("excludeCustomerTagsValue", []);
                      }}
                      error={fieldState.error?.message}
                    />
                  )}
                />
              )}
            </BlockStack>
          )}
        </CardWithHeader>
        <CardWithHeader title="Applies to Products">
          <Controller
            name="productTarget"
            control={control}
            rules={{ required: "Please select product targeting" }}
            render={({ field }) => (
              <div data-qb-field="productTarget">
                <BlockStack gap="200">
                  <ChoiceList
                    title=""
                    choices={[
                      { label: "All products", value: "all-products" },
                      {
                        label: "Specific products",
                        value: "specific-products",
                        renderChildren(isSelected) {
                          return (
                            isSelected && (
                              <div data-qb-field="specificProducts">
                                <Controller
                                  control={control}
                                  name="specificProducts"
                                  render={({ field, fieldState }) => (
                                    <SelectSpecificProduct
                                      value={field.value}
                                      onChange={(value) => {
                                        field.onChange(value);
                                      }}
                                      onRemove={(id) => {
                                        field.onChange(
                                          field.value.filter(
                                            (item) => item.id !== id,
                                          ),
                                        );
                                      }}
                                      isShowEditIcon={false}
                                      errorMessage={fieldState.error?.message}
                                    />
                                  )}
                                />
                              </div>
                            )
                          );
                        },
                      },
                      {
                        label: "Specific collections",
                        value: "specific-collections",
                        renderChildren(isSelected) {
                          return (
                            isSelected && (
                              <div data-qb-field="specificCollections">
                                <Controller
                                  control={control}
                                  name="specificCollections"
                                  render={({ field, fieldState }) => (
                                    <SelectSpecificCollection
                                      value={field.value}
                                      onChange={(value) => {
                                        field.onChange(value);
                                      }}
                                      onRemove={(id) => {
                                        field.onChange(
                                          field.value.filter(
                                            (item) => item.id !== id,
                                          ),
                                        );
                                      }}
                                      errorMessage={fieldState.error?.message}
                                    />
                                  )}
                                />
                              </div>
                            )
                          );
                        },
                      },
                    ]}
                    selected={field.value ? [field.value] : []}
                    onChange={(value) => {
                      field.onChange(value[0]);
                      setValue("specificProducts", []);
                      setValue("specificCollections", []);
                      setValue("isExcludeProducts", false);
                    }}
                  />

                  {errors.productTarget && (
                    <Text as="p" tone="critical">
                      {errors.productTarget.message}
                    </Text>
                  )}
                </BlockStack>
              </div>
            )}
          />

          {watch("productTarget") === "all-products" && (
            <BlockStack>
              <Controller
                name="isExcludeProducts"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    label="Exclude products"
                    checked={field.value}
                    onChange={(value) => {
                      field.onChange(value);
                      setValue("excludeProductOption", null);
                    }}
                  />
                )}
              />
              {watch("isExcludeProducts") && (
                <Controller
                  control={control}
                  name="excludeProductOption"
                  render={({ field, fieldState }) => (
                    <ChoiceList
                      title=""
                      titleHidden
                      choices={[
                        {
                          label: "Exclude specific products",
                          value: "specific-products",
                          renderChildren(isSelected) {
                            return (
                              isSelected && (
                                <Controller
                                  control={control}
                                  name="excludeProductsValue"
                                  render={({ field, fieldState }) => (
                                    <SelectSpecificProduct
                                      value={field.value}
                                      onChange={(value) => {
                                        field.onChange(value);
                                      }}
                                      onRemove={(id) => {
                                        field.onChange(
                                          field.value.filter(
                                            (item) => item.id !== id,
                                          ),
                                        );
                                      }}
                                      isShowEditIcon={false}
                                      errorMessage={fieldState.error?.message}
                                    />
                                  )}
                                />
                              )
                            );
                          },
                        },
                        {
                          label: "Exclude specific collections",
                          value: "specific-collections",
                          renderChildren(isSelected) {
                            return (
                              isSelected && (
                                <Controller
                                  control={control}
                                  name="excludeProductsValue"
                                  render={({ field, fieldState }) => (
                                    <SelectSpecificCollection
                                      value={field.value}
                                      onChange={(value) => {
                                        field.onChange(value);
                                      }}
                                      onRemove={(id) => {
                                        field.onChange(
                                          field.value.filter(
                                            (item) => item.id !== id,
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
                        setValue("excludeProductsValue", []);
                        setError("excludeProductsValue", { message: "" });
                      }}
                      error={fieldState.error?.message}
                    />
                  )}
                />
              )}
            </BlockStack>
          )}
        </CardWithHeader>
        <CardWithHeader title="Discount Range">
          <div className="mt-6">
            <BlockStack gap="600">
              <BlockStack gap="600">
                {fields.map((field, index) => (
                  <div key={field.id}>
                    <BlockStack gap="100">
                      <InlineStack align="space-between">
                        <Text variant="bodyMd" as="h4" fontWeight="bold">
                          Range {index + 1}
                        </Text>
                        {fields.length > 1 && (
                          <Button
                            icon={DeleteIcon}
                            variant="plain"
                            onClick={() => removeDiscountRange(index)}
                            accessibilityLabel={`Remove range ${index + 1}`}
                          />
                        )}
                      </InlineStack>

                      <InlineGrid
                        columns={{ xs: 1, sm: 2, md: isSetQuantityTo ? 4 : 3 }}
                        gap="200"
                      >
                        <div>
                          <Text variant="bodyMd" as="p">
                            Quantity from
                          </Text>
                          <Box paddingBlockStart="100">
                            <Controller
                              name={`discountRanges.${index}.quantityFrom`}
                              control={control}
                              rules={{
                                required: "Quantity from is required",
                                min: {
                                  value: 1,
                                  message: "Must be at least 1",
                                },
                              }}
                              render={({ field }) => (
                                <TextField
                                  label=""
                                  value={field.value}
                                  onChange={field.onChange}
                                  onBlur={(e) => {
                                    field.onBlur();
                                    if (e?.target) {
                                      const target =
                                        e.target as HTMLInputElement;
                                      if (target?.value) {
                                        handleQuantityFromBlur(
                                          index,
                                          target.value,
                                        );
                                      }
                                    }
                                  }}
                                  type="number"
                                  error={
                                    errors.discountRanges?.[index]?.quantityFrom
                                      ?.message
                                  }
                                  autoComplete="off"
                                  min={1}
                                />
                              )}
                            />
                          </Box>
                        </div>

                        {isSetQuantityTo && (
                          <div>
                            <Text variant="bodyMd" as="p">
                              Quantity to
                            </Text>
                            <Box paddingBlockStart="100">
                              <Controller
                                name={`discountRanges.${index}.quantityTo`}
                                control={control}
                                render={({ field }) => (
                                  <TextField
                                    label=""
                                    value={field.value}
                                    onChange={field.onChange}
                                    onBlur={(e) => {
                                      field.onBlur();
                                      if (e?.target) {
                                        const target =
                                          e.target as HTMLInputElement;
                                        if (target?.value) {
                                          handleQuantityToBlur(
                                            index,
                                            target.value,
                                          );
                                        }
                                      }
                                    }}
                                    type="number"
                                    min={1}
                                    error={
                                      errors.discountRanges?.[index]?.quantityTo
                                        ?.message
                                    }
                                    autoComplete="off"
                                  />
                                )}
                              />
                            </Box>
                          </div>
                        )}

                        <div>
                          <Text variant="bodyMd" as="p">
                            Discount type
                          </Text>
                          <Box paddingBlockStart="100">
                            <Controller
                              name={`discountRanges.${index}.discountType`}
                              control={control}
                              render={({ field }) => (
                                <Select
                                  label=""
                                  options={[
                                    {
                                      label: "Percentage",
                                      value: "percentage",
                                    },
                                    { label: "Fixed amount", value: "fixed" },
                                  ]}
                                  value={field.value}
                                  onChange={(newType) => {
                                    field.onChange(newType);
                                    // Reset value when discount type changes
                                    setValue(
                                      `discountRanges.${index}.value`,
                                      "",
                                    );
                                  }}
                                />
                              )}
                            />
                          </Box>
                        </div>

                        <div>
                          <Text variant="bodyMd" as="p">
                            Value
                          </Text>
                          <Box paddingBlockStart="100">
                            <Controller
                              name={`discountRanges.${index}.value`}
                              control={control}
                              render={({ field }) => (
                                <TextField
                                  label=""
                                  value={field.value}
                                  onChange={(value) => {
                                    handleValueChange(
                                      index,
                                      value,
                                      watchDiscountRanges[index]
                                        ?.discountType || "percentage",
                                    );
                                  }}
                                  onBlur={field.onBlur}
                                  prefix={
                                    watchDiscountRanges[index]?.discountType ===
                                    "percentage"
                                      ? "%"
                                      : loaderData.graphqlData.shop.currencyCode
                                  }
                                  type="number"
                                  min={0}
                                  error={
                                    errors.discountRanges?.[index]?.value
                                      ?.message
                                  }
                                  autoComplete="off"
                                />
                              )}
                            />
                          </Box>
                        </div>
                      </InlineGrid>
                    </BlockStack>
                  </div>
                ))}
              </BlockStack>

              <div>
                <Button
                  icon={PlusIcon}
                  variant="plain"
                  onClick={addDiscountRange}
                >
                  Add range
                </Button>
              </div>
            </BlockStack>
          </div>

          <Bleed marginInline="400">
            <Divider />
          </Bleed>
          <Controller
            control={control}
            name="isSetQuantityTo"
            render={({ field }) => (
              <Checkbox
                label="Set quantity to"
                checked={field.value}
                onChange={(value) => {
                  field.onChange(value);
                  // When unchecked, clear all quantityTo values
                  watchDiscountRanges.forEach((_, i) => {
                    setValue(`discountRanges.${i}.quantityTo`, "", {
                      shouldDirty: true,
                    });
                  });

                  if (value) {
                    setValue(
                      "tableStyle",
                      "full-range-discounts-discount-prices",
                    );
                  } else {
                    setValue("tableStyle", "from-discounts-discounted-prices");
                  }
                }}
              />
            )}
          />
        </CardWithHeader>
      </BlockStack>
    </div>
  );
}

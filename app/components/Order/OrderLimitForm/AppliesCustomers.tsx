import { BlockStack, Checkbox, ChoiceList, Divider } from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import { CardWithHeader } from "~/components/common";
import SelectCustomerSegment from "~/components/common/SelectCustomerSegment";
import SelectCustomerTags from "~/components/common/SelectCustomerTags";
import SelectSpecificCustomer from "~/components/common/SelectSpecificCustomer";
import type { OrderLimitFormData } from "~/modules/order-limit/schemas/order-limit.schema";

export function AppliesCustomers() {
  const { control, watch, setValue, setError } =
    useFormContext<OrderLimitFormData>();

  const applyCustomerType = watch("applyCustomerType");
  const excludeCustomers = watch("excludeCustomers");

  return (
    <CardWithHeader title="Applies to Customers">
      <BlockStack gap={"200"}>
        <Controller
          name="applyCustomerType"
          control={control}
          render={({ field }) => (
            <ChoiceList
              title=""
              choices={[
                { label: "All customers", value: "ALL_CUSTOMERS" },
                {
                  label: "Logged-in customers",
                  value: "LOGGED_IN_CUSTOMERS",
                },
                {
                  label: "Specific customers",
                  value: "SPECIFIC_CUSTOMERS",
                  renderChildren(isSelected) {
                    return (
                      isSelected && (
                        <Controller
                          name="applyCustomerValue"
                          control={control}
                          render={({ field, fieldState: { error } }) => (
                            <div data-ol-field="applyCustomerValue">
                              <SelectSpecificCustomer
                                selectedCustomers={field.value || []}
                                onAddCustomers={(customers) =>
                                  field.onChange(customers)
                                }
                                onDeleteCustomer={(customerId) => {
                                  const updated = (field.value || []).filter(
                                    (c: any) => c.id !== customerId,
                                  );
                                  field.onChange(updated);
                                }}
                                errorMessage={error?.message}
                                isShowEmptyState={false}
                              />
                            </div>
                          )}
                        />
                      )
                    );
                  },
                },
                {
                  label: "Customer tags",
                  value: "CUSTOMER_TAGS",
                  renderChildren(isSelected) {
                    return (
                      isSelected && (
                        <Controller
                          name="applyCustomerValue"
                          control={control}
                          render={({ field, fieldState: { error } }) => (
                            <div data-ol-field="applyCustomerValue">
                              <SelectCustomerTags
                                value={field.value || []}
                                onSelect={(tags) => field.onChange(tags)}
                                onRemove={(tag) => {
                                  const updated = (field.value || []).filter(
                                    (t: string) => t !== tag,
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
                {
                  label: "Customer segments",
                  value: "CUSTOMER_SEGMENTS",
                  renderChildren(isSelected) {
                    return (
                      isSelected && (
                        <Controller
                          name="applyCustomerValue"
                          control={control}
                          render={({ field, fieldState: { error } }) => (
                            <div data-ol-field="applyCustomerValue">
                              <SelectCustomerSegment
                                customerSegmentValue={field.value || []}
                                onChange={(segments: any) =>
                                  field.onChange(segments)
                                }
                                onRemove={(segmentId: string) => {
                                  const updated = (field.value || []).filter(
                                    (s: any) => s.id !== segmentId,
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
                setValue("applyCustomerValue", []);
                setError("applyCustomerValue", {
                  message: "",
                });
              }}
            />
          )}
        />
        {(applyCustomerType === "ALL_CUSTOMERS" ||
          applyCustomerType === "LOGGED_IN_CUSTOMERS") && (
          <>
            <Divider />
            {/* Exclude customers section */}
            <BlockStack>
              <Controller
                name="excludeCustomers"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    label="Exclude customers"
                    checked={field.value}
                    onChange={(value) => {
                      field.onChange(value);
                    }}
                  />
                )}
              />

              {excludeCustomers && (
                <Controller
                  name="excludeCustomerOption"
                  control={control}
                  render={({ field }) => (
                    <ChoiceList
                      title
                      choices={[
                        {
                          label: "Exclude specific customers",
                          value: "SPECIFIC_CUSTOMERS",
                          renderChildren(isSelected) {
                            return (
                              isSelected && (
                                <Controller
                                  name="excludeCustomerValue"
                                  control={control}
                                  render={({
                                    field,
                                    fieldState: { error },
                                  }) => (
                                    <div data-ol-field="excludeCustomerValue">
                                      <SelectSpecificCustomer
                                        selectedCustomers={field.value || []}
                                        onAddCustomers={(customers) =>
                                          field.onChange(customers)
                                        }
                                        errorMessage={error?.message}
                                        isShowEmptyState={false}
                                        onDeleteCustomer={(customerId) => {
                                          const updated = (
                                            field.value || []
                                          ).filter(
                                            (c: any) => c.id !== customerId,
                                          );
                                          field.onChange(updated);
                                        }}
                                      />
                                    </div>
                                  )}
                                />
                              )
                            );
                          },
                        },
                        {
                          label: "Exclude customer tags",
                          value: "CUSTOMER_TAGS",
                          renderChildren(isSelected) {
                            return (
                              isSelected && (
                                <Controller
                                  name="excludeCustomerValue"
                                  control={control}
                                  render={({
                                    field,
                                    fieldState: { error },
                                  }) => (
                                    <div data-ol-field="excludeCustomerValue">
                                      <SelectCustomerTags
                                        value={field.value || []}
                                        onSelect={(tags) =>
                                          field.onChange(tags)
                                        }
                                        onRemove={(tag) => {
                                          const updated = (
                                            field.value || []
                                          ).filter((t: string) => t !== tag);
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
                      onChange={([value]) => {
                        field.onChange(value);
                        setValue("excludeCustomerValue", []);
                        setError("excludeCustomerValue", {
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

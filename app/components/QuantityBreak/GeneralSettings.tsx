import {
  ActiveDatesCard,
  DiscountAppComponentsTestProvider,
} from "@shopify/discount-app-components";
import { BlockStack, Card, Text, TextField } from "@shopify/polaris";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { type QuantityBreakFormValues } from "~/domains/quantity-break/types";

interface GeneralSettingsProps {
  graphqlData: any;
}

export default function GeneralSettings({ graphqlData }: GeneralSettingsProps) {
  const {
    control,
    setValue,
    watch,
    formState: { errors },
  } = useFormContext<QuantityBreakFormValues>();
  const watchEndDate = useWatch({ control, name: "setEndDate" });
  const priority = watch("priority");

  return (
    <BlockStack gap="200">
      <Card>
        <BlockStack gap="400">
          <Controller
            name="discountName"
            control={control}
            rules={{ required: "Discount name is required" }}
            render={({ field }) => (
              <div data-qb-field="discountName">
                <TextField
                  label={
                    <Text as="p" fontWeight="bold">
                      Discount name
                    </Text>
                  }
                  value={field.value}
                  onChange={(value) => {
                    field.onChange(value);
                    // Auto-update message field when discount name changes
                    const messageValue = value
                      .trim()
                      .replace(/\s+/g, "-")
                      .toUpperCase();
                    setValue("message", messageValue, { shouldDirty: true });
                  }}
                  onBlur={() => {
                    const trimmedValue = field.value.trim();
                    field.onChange(trimmedValue);
                    // Auto-update message field on blur as well
                    const messageValue = trimmedValue
                      .replace(/\s+/g, "-")
                      .toUpperCase();
                    setValue("message", messageValue, { shouldDirty: true });
                  }}
                  helpText="Discount name is only shown in the in-app settings."
                  error={errors.discountName?.message}
                  autoComplete="off"
                />
              </div>
            )}
          />

          <Controller
            name="message"
            control={control}
            render={({ field }) => (
              <div data-qb-field="message">
                <TextField
                  label={
                    <Text as="p" fontWeight="bold">
                      Message
                    </Text>
                  }
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={() => {
                    field.onChange(field.value.trim());
                  }}
                  helpText="Customers will see this in their cart and at checkout."
                  error={errors.message?.message}
                  autoComplete="off"
                />
              </div>
            )}
          />

          <Controller
            name="description"
            control={control}
            render={({ field }) => (
              <div data-qb-field="description">
                <TextField
                  label={
                    <Text as="p" fontWeight="bold">
                      Description
                    </Text>
                  }
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={() => {
                    field.onChange(field.value.trim());
                  }}
                  helpText="Description is only shown to merchants."
                  error={errors.description?.message}
                  autoComplete="off"
                  placeholder="Input description of discount"
                />
              </div>
            )}
          />

          <div data-qb-field="priority">
            <TextField
              label={
                <Text as="p" fontWeight="bold">
                  Priority
                </Text>
              }
              type="number"
              value={priority?.toString() || ""}
              onChange={(value) => {
                if (value === "") {
                  setValue("priority", 0, { shouldDirty: true });
                } else {
                  const numValue = parseInt(value);
                  if (!isNaN(numValue)) {
                    setValue("priority", numValue, {
                      shouldDirty: true,
                    });
                  }
                }
              }}
              helpText="0 is the highest priority, and the priority value must not match the B2B pricing."
              autoComplete="off"
              error={errors.priority?.message}
              min={0}
            />
          </div>
        </BlockStack>
      </Card>
      <DiscountAppComponentsTestProvider
        locale="en-US"
        ianaTimezone={graphqlData.shop.ianaTimezone}
      >
        <Controller
          name="startDateTime"
          control={control}
          rules={{ required: "Start date is required" }}
          render={({ field: startDateField }) => (
            <Controller
              name="endDateTime"
              control={control}
              rules={{
                validate: (value) => {
                  if (watchEndDate && !value) {
                    return "End date is required when set end date is enabled";
                  }
                  if (watchEndDate && value && startDateField.value) {
                    const startDate = new Date(startDateField.value);
                    const endDate = new Date(value);
                    if (endDate <= startDate) {
                      return "End date must be after start date";
                    }
                  }
                  return true;
                },
              }}
              render={({ field: endDateField }) => (
                <Controller
                  name="setEndDate"
                  control={control}
                  render={({ field: setEndDateField }) => (
                    <ActiveDatesCard
                      startDate={{
                        value: startDateField.value
                          ? new Date(startDateField.value).toISOString()
                          : new Date().toISOString(),
                        onChange: (value) => {
                          startDateField.onChange(
                            new Date(value).toISOString(),
                          );
                        },
                      }}
                      endDate={{
                        value: endDateField.value
                          ? new Date(endDateField.value).toISOString()
                          : null,
                        onChange: (value) => {
                          if (value) {
                            endDateField.onChange(
                              new Date(value).toISOString(),
                            );
                            setEndDateField.onChange(true);
                          } else {
                            endDateField.onChange("");
                            setEndDateField.onChange(false);
                          }
                        },
                      }}
                      timezoneAbbreviation={
                        graphqlData.shop.timezoneAbbreviation
                      }
                    />
                  )}
                />
              )}
            />
          )}
        />
      </DiscountAppComponentsTestProvider>
    </BlockStack>
  );
}

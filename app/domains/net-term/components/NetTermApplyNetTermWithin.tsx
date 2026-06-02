import { BlockStack, Box, Checkbox, Select, TextField } from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import { type NetTermInput } from "../types";

const applyNetTermWithinOptions = [
  { label: "Due on receipt", value: "DUE_ON_RECEIPT" },
  { label: "Due on fulfillment", value: "DUE_ON_FULFILLMENT" },
  { label: "Within 7 days", value: "WITHIN_7_DAYS" },
  { label: "Within 15 days", value: "WITHIN_15_DAYS" },
  { label: "Within 30 days", value: "WITHIN_30_DAYS" },
  { label: "Within 60 days", value: "WITHIN_60_DAYS" },
  { label: "Within 90 days", value: "WITHIN_90_DAYS" },
  {
    label: "Due on specific day of month",
    value: "DUE_ON_SPECIFIC_DAY_OF_MONTH",
  },
  { label: "Custom", value: "CUSTOM" },
];

const timeOptions = [
  { label: "Day(s)", value: "DAY" },
  { label: "Week(s)", value: "WEEK" },
  { label: "Month(s)", value: "MONTH" },
];

const dayOptions = Array.from({ length: 31 }, (_, i) => ({
  label: `Day ${i + 1}`,
  value: `${i + 1}`,
}));

type Props = {
  isTranslationMode?: boolean;
};

const NetTermApplyNetTermWithin = ({ isTranslationMode }: Props) => {
  const { control, watch, setValue } = useFormContext<NetTermInput>();

  const applyNetTermWithinOption = watch("applyNetTermWithinOption");
  const isAutoAddTagOrders = watch("isAutoAddTagOrders");

  return (
    <BlockStack gap="300">
      <BlockStack gap="400">
        <Controller
          name="applyNetTermWithinOption"
          control={control}
          defaultValue="DUE_ON_RECEIPT"
          render={({ field }) => (
            <Select
              label="Apply Net term within"
              options={applyNetTermWithinOptions}
              value={field.value}
              onChange={(value) => {
                field.onChange(value);

                if (value === "DUE_ON_SPECIFIC_DAY_OF_MONTH") {
                  setValue("applyNetTermWithinValue", {
                    everyMonth: 1,
                    dayOfMonth: 1,
                  });
                } else if (value === "CUSTOM") {
                  setValue("applyNetTermWithinValue", {
                    count: 1,
                    time: "DAY",
                  });
                } else {
                  setValue("applyNetTermWithinValue", null);
                }
              }}
              disabled={isTranslationMode}
            />
          )}
        />

        {/* Special case: Due on specific day of month */}
        {applyNetTermWithinOption === "DUE_ON_SPECIFIC_DAY_OF_MONTH" && (
          <BlockStack gap="400">
            <Controller
              name="applyNetTermWithinValue.everyMonth"
              control={control}
              defaultValue={1}
              render={({ field }) => (
                <TextField
                  label="Every"
                  type="number"
                  min={1}
                  value={field.value ? field.value.toString() : "1"}
                  onChange={(value) => {
                    if (Number.isInteger(Number(value))) {
                      field.onChange(Number(value));
                    }
                  }}
                  suffix="month(s)"
                  autoComplete="off"
                  disabled={isTranslationMode}
                />
              )}
            />

            <Controller
              name="applyNetTermWithinValue.dayOfMonth"
              control={control}
              defaultValue={1}
              render={({ field }) => (
                <Select
                  label="On"
                  options={dayOptions}
                  helpText="If the month doesn't have that particular day, the due date won't be set for that month."
                  value={field.value ? field.value.toString() : "1"}
                  onChange={(value) => {
                    field.onChange(Number(value));
                  }}
                  disabled={isTranslationMode}
                />
              )}
            />
          </BlockStack>
        )}

        {/* Special case: Custom */}
        {applyNetTermWithinOption === "CUSTOM" && (
          <BlockStack gap="400">
            <Controller
              name="applyNetTermWithinValue.count"
              control={control}
              render={({ field, fieldState: { error } }) => (
                <TextField
                  label="Count"
                  type="number"
                  min={1}
                  value={field.value.toString()}
                  onChange={(value) => {
                    field.onChange(+value);
                  }}
                  autoComplete="off"
                  error={error?.message}
                  disabled={isTranslationMode}
                />
              )}
            />

            <Controller
              name="applyNetTermWithinValue.time"
              control={control}
              render={({ field }) => (
                <Select
                  label="Time"
                  options={timeOptions}
                  helpText={
                    field.value === "DAY"
                      ? "The value entered must be a number from 1 to 365 day(s)"
                      : field.value === "WEEK"
                        ? "The value entered must be a number from 1 to 52 week(s)"
                        : "The value entered must be a number from 1 to 12 month(s)"
                  }
                  value={field.value}
                  onChange={(value) => {
                    field.onChange(value);
                  }}
                  disabled={isTranslationMode}
                />
              )}
            />
          </BlockStack>
        )}
      </BlockStack>

      {/* Special case: Checkbox Auto */}
      <BlockStack gap={isAutoAddTagOrders ? "200" : "0"}>
        <BlockStack gap="0">
          <Controller
            name="isAutoAddTagOrders"
            control={control}
            render={({ field }) => (
              <Checkbox
                label="Auto add tag orders"
                checked={field.value}
                onChange={field.onChange}
                disabled={isTranslationMode}
              />
            )}
          />

          {isAutoAddTagOrders && (
            <Box paddingInlineStart="600">
              <Controller
                name="orderTag"
                control={control}
                render={({ field, fieldState: { error } }) => (
                  <TextField
                    label=""
                    placeholder="Example: net30"
                    value={field.value}
                    onChange={field.onChange}
                    autoComplete="off"
                    error={error?.message}
                    disabled={isTranslationMode}
                  />
                )}
              />
            </Box>
          )}
        </BlockStack>

        {/* <Controller
          name="isAutoSendInvoice"
          control={control}
          render={({ field }) => (
            <Checkbox
              label="Auto send invoice"
              checked={field.value}
              onChange={field.onChange}
            />
          )}
        /> */}
      </BlockStack>
    </BlockStack>
  );
};

export default NetTermApplyNetTermWithin;

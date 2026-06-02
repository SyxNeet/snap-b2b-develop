import { BlockStack, TextField } from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import { CardWithHeader } from "~/components/common";
import type { OrderLimitFormData } from "~/modules/order-limit/schemas/order-limit.schema";

export function GeneralSettings() {
  const {
    control,
    formState: { errors },
  } = useFormContext<OrderLimitFormData>();

  return (
    <CardWithHeader title="General settings">
      <BlockStack gap="400">
        <Controller
          name="name"
          control={control}
          render={({ field }) => (
            <div data-ol-field="name">
              <TextField
                label="Name"
                autoComplete="off"
                error={errors.name?.message}
                {...field}
              />
            </div>
          )}
        />

        <Controller
          name="priority"
          control={control}
          render={({ field }) => (
            <div data-ol-field="priority">
              <TextField
                label="Priority"
                type="number"
                placeholder="0-99"
                autoComplete="off"
                helpText="0 is the highest priority."
                error={errors.priority?.message}
                {...field}
                value={
                  field.value !== null ? field.value.toString() : undefined
                }
                onChange={(value) => field.onChange(parseInt(value) || 0)}
                min={0}
              />
            </div>
          )}
        />
      </BlockStack>
    </CardWithHeader>
  );
}

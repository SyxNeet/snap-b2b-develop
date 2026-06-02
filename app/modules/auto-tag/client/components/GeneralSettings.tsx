import { FormLayout, TextField } from "@shopify/polaris";
import type { FieldValues, Control, FieldErrors } from "react-hook-form";
import { Controller } from "react-hook-form";

type Props<FormValues extends FieldValues> = {
  control: Control<FormValues>;
  errors: FieldErrors<FormValues>;
  fieldRefs: React.MutableRefObject<{ [key: string]: HTMLDivElement | null }>;
};

function GeneralSettings<FormValues extends FieldValues>({
  control,
  errors,
  fieldRefs,
}: Props<FormValues>) {
  return (
    <FormLayout>
      <div
        ref={(el) => {
          fieldRefs.current["ruleName"] = el;
        }}
      >
        <Controller
          control={control as unknown as Control<any>}
          name={"ruleName" as any}
          render={({ field }) => (
            <TextField
              label="Name"
              value={field.value as string}
              onChange={field.onChange}
              autoComplete="off"
              error={(errors as any)?.ruleName?.message as string | undefined}
              onBlur={() => {
                field.onChange(field.value?.trim());
              }}
            />
          )}
        />
      </div>
      <div
        style={{ width: "40%" }}
        ref={(el) => {
          fieldRefs.current["priority"] = el;
        }}
      >
        <Controller
          control={control as unknown as Control<any>}
          name={"priority" as any}
          render={({ field }) => (
            <TextField
              label="Priority"
              value={field.value as string}
              onChange={(value) => {
                // Only allow positive integers (including 0)
                const numericValue = value.replace(/[^0-9]/g, "");
                field.onChange(numericValue);
              }}
              autoComplete="off"
              helpText="0 for the highest priority"
              error={(errors as any)?.priority?.message as string | undefined}
            />
          )}
        />
      </div>
    </FormLayout>
  );
}

export default GeneralSettings;

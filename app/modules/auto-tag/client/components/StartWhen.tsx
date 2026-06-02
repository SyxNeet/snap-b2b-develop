import { FormLayout, Select } from "@shopify/polaris";
import type { FieldValues, Control, UseFormSetValue } from "react-hook-form";
import { Controller } from "react-hook-form";

type Props<FormValues extends FieldValues> = {
  control: Control<FormValues>;
  eventOptions: { label: string; value: string }[];
  setValue: UseFormSetValue<FormValues>;
  resetConditionsOnEventChange: (newEventStart: string) => void;
};

function StartWhen<FormValues extends FieldValues>({ 
  control, 
  eventOptions, 
  setValue, 
  resetConditionsOnEventChange 
}: Props<FormValues>) {
  return (
    <FormLayout>
      <div style={{ width: "40%" }}>
        <Controller
          control={control as unknown as Control<any>}
          name={"eventStart" as any}
          render={({ field }) => (
            <Select 
              label="" 
              options={eventOptions} 
              value={field.value as string} 
              onChange={(newEventStart) => {
                field.onChange(newEventStart);
                resetConditionsOnEventChange(newEventStart);
              }} 
            />
          )}
        />
      </div>
    </FormLayout>
  );
}

export default StartWhen;



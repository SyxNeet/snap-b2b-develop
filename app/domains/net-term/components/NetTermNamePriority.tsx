import { BlockStack, TextField } from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import { type NetTermInput } from "../types";

type Props = {
  isTranslationMode?: boolean;
  currentLanguageData?: any;
};

const NetTermNamePriority = ({ isTranslationMode, currentLanguageData }: Props) => {
  const { control } = useFormContext<NetTermInput>();
  return (
    <BlockStack gap="400">
      <Controller
        name="name"
        control={control}
        render={({ field, fieldState: { error } }) => (
          <TextField
            label={currentLanguageData?.uiLabels?.name || "Name"}
            autoComplete="off"
            onChange={(value) => field.onChange(value)}
            value={field.value}
            error={error?.message}
            disabled={isTranslationMode}
          />
        )}
      />

      <Controller
        name="priority"
        control={control}
        render={({ field, fieldState: { error } }) => (
          <TextField
            label={currentLanguageData?.uiLabels?.priority || "Priority"}
            autoComplete="off"
            helpText={currentLanguageData?.uiLabels?.priorityHelpText || "0 indicates the highest priority"}
            type="number"
            min={0}
            onChange={(value) => field.onChange(Number(value))}
            value={
              field.value !== undefined ? field.value.toString() : undefined
            }
            error={error?.message}
            disabled={isTranslationMode}
          />
        )}
      />
    </BlockStack>
  );
};

export default NetTermNamePriority;

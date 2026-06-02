import {
  Bleed,
  BlockStack,
  Card,
  Divider,
  Text,
  TextField,
} from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";

export default function GeneralSettingsTax() {
  const { control } = useFormContext();

  return (
    <Card roundedAbove="xs">
      <BlockStack gap="400">
        <Text as="h2" variant="headingSm">
          General settings
        </Text>

        <Bleed marginInline="400">
          <Divider />
        </Bleed>
        <Controller
          name="name"
          control={control}
          rules={{ required: "Cannot leave blank" }}
          render={({ field, fieldState }) => (
            <TextField
              label="Name"
              value={field.value}
              onChange={field.onChange}
              autoComplete="off"
              error={fieldState.error?.message}
            />
          )}
        />

        <div>
          <Controller
            name="priority"
            control={control}
            rules={{
              required: "Cannot leave blank",
            }}
            render={({ field, fieldState }) => (
              <div className="w-[50%]">
                <TextField
                  label="Priority"
                  onChange={(value) => {
                    if (/^\d*$/.test(value)) {
                      field.onChange(Number(value));
                    }
                  }}
                  value={field.value?.toString()}
                  autoComplete="off"
                  helpText="0 for the highest priority"
                  min={0}
                  error={fieldState.error?.message}
                />
              </div>
            )}
          />
        </div>
        {/* </Box> */}
      </BlockStack>
    </Card>
  );
}

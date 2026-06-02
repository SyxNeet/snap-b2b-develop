import {
  Bleed,
  BlockStack,
  Box,
  Card,
  Divider,
  Text,
  TextField,
} from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import { type ShippingRuleSchema } from "~/routes/app.shipping-rules_.$id";

interface GeneralSettingsProps {
  nameRef: React.RefObject<HTMLDivElement>;
  priorityRef: React.RefObject<HTMLDivElement>;
}

export const GeneralSettings = (props: GeneralSettingsProps) => {
  const { control } = useFormContext<ShippingRuleSchema>();

  return (
    <Card roundedAbove="xs">
      <BlockStack gap="400">
        <Text as="h2" variant="headingSm">
          General settings
        </Text>

        <Bleed marginInline="400">
          <Divider />
        </Bleed>

        <BlockStack gap="400">
          <Controller
            control={control}
            name="name"
            render={({ field, fieldState }) => {
              return (
                <div ref={props.nameRef}>
                  <TextField
                    label="Name"
                    value={field.value}
                    onChange={field.onChange}
                    error={fieldState.error?.message}
                    autoComplete="off"
                  />
                </div>
              );
            }}
          />

          <Box width="100%" maxWidth="454px">
            <Controller
              control={control}
              name="priority"
              render={({ field, fieldState }) => {
                return (
                  <div ref={props.priorityRef}>
                    <TextField
                      label="Priority"
                      onChange={(value) => field.onChange(+value)}
                      value={
                        field.value !== undefined
                          ? field.value.toString()
                          : undefined
                      }
                      onBlur={() => {
                        if (field.value !== null || field.value !== undefined) {
                          if (field.value < 0) {
                            field.onChange(Math.abs(field.value));
                          }
                        }
                      }}
                      helpText="0 for the highest priority"
                      min={0}
                      error={fieldState.error?.message}
                      autoComplete="off"
                      type="number"
                    />
                  </div>
                );
              }}
            />
          </Box>
        </BlockStack>
      </BlockStack>
    </Card>
  );
};

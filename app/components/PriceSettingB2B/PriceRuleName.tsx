import {
  BlockStack,
  Card,
  InlineStack,
  Text,
  TextField,
} from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import type { B2BPricingSetting } from "~/utils/interface";

interface PriceRuleNameProps {}

export const PriceRuleName = (props: PriceRuleNameProps) => {
  const { control, register } = useFormContext<B2BPricingSetting>();

  return (
    <Card roundedAbove="xs">
      <InlineStack align="space-between" gap="200">
        <Text as="h2" variant="headingMd">
          General settings
        </Text>
      </InlineStack>

      <div className="mt-4 flex flex-col">
        <BlockStack gap="400">
          <Controller
            name="name"
            control={control}
            rules={{ required: "Cannot leave blank" }}
            render={({ field, fieldState }) => (
              <div ref={register("name").ref}>
                <TextField
                  label={
                    <Text as="h3" variant="headingSm">
                      Name
                    </Text>
                  }
                  autoComplete=""
                  value={field.value}
                  onChange={field.onChange}
                  error={fieldState.error?.message}
                />
              </div>
            )}
          />
          <Controller
            name="priority"
            control={control}
            rules={{
              required: "Cannot leave blank",
            }}
            render={({ field, fieldState }) => (
              <div
                className="w-[100%] max-w-[470px]"
                ref={register("priority").ref}
              >
                <TextField
                  label={
                    <Text as="h3" variant="headingSm">
                      Priority
                    </Text>
                  }
                  onChange={(value) => {
                    if (/^\d*$/.test(value)) {
                      // Only allow digits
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
        </BlockStack>
      </div>
    </Card>
  );
};

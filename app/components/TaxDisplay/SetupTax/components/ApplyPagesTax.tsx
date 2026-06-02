import {
  Bleed,
  BlockStack,
  Card,
  ChoiceList,
  Divider,
  Text,
} from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";

export default function ApplyPagesTax() {
  const { control } = useFormContext();
  // const applyFor = watch("applyFor");
  return (
    <Card roundedAbove="xs">
      <BlockStack gap="300">
        <Text as="h2" variant="headingSm">
          Apply for
        </Text>

        <Bleed marginInline="400">
          <Divider />
        </Bleed>
        <Controller
          name="applyFor"
          control={control}
          rules={{
            required: "Please select at least one option",
          }}
          render={({ field, fieldState }) => {
            return (
              <ChoiceList
                allowMultiple
                title="Apply for"
                titleHidden
                choices={[
                  {
                    label: "Home page",
                    value: "index",
                  },
                  {
                    label: "Product page",
                    value: "product",
                  },
                  {
                    label: "Collection page",
                    value: "collection",
                  },
                  {
                    label: "Search page",
                    value: "search",
                  },
                  {
                    label: "Quick order form",
                    value: "quick_order_form",
                  },
                ]}
                selected={field.value}
                onChange={(value) => field.onChange(value)}
                error={fieldState.error?.message}
              />
            );
          }}
        />
      </BlockStack>
    </Card>
  );
}

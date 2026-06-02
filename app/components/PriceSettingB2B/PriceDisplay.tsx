import { Card, ChoiceList, InlineStack, Text } from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import type { B2BPricingSetting } from "~/utils/interface";

export const PriceDisplay = () => {
  const { control } = useFormContext<B2BPricingSetting>();

  return (
    <Card roundedAbove="xs">
      <InlineStack align="space-between" gap="200">
        <Text as="h2" variant="headingMd">
          Price display
        </Text>
      </InlineStack>

      <div className="mt-4 flex flex-col">
        <Controller
          name="priceDisplayType"
          control={control}
          render={({ field }) => (
            <ChoiceList
              title=""
              choices={[
                { label: "Show new price only", value: "SHOW_NEW_PRICE" },
                {
                  label: "Show new price and Compare-at-price",
                  value: "SHOW_NEW_PRICE_AND_COMPARE_AT_PRICE",
                },
                {
                  label: "Show new price and Original price",
                  value: "SHOW_NEW_PRICE_AND_ORIGINAL_PRICE",
                },
              ]}
              selected={[field.value]}
              onChange={(selected) => {
                field.onChange(selected[0]);
              }}
            />
          )}
        />
      </div>
    </Card>
  );
};

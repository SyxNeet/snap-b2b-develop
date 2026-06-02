import {
  BlockStack,
  Card,
  ChoiceList,
  InlineStack,
  Text,
} from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import { type B2BPricingSetting } from "~/utils/interface";
import { AutocompleteMarketTag } from "./AutocompleteMarketTag";

export const Markets = () => {
  const { control, watch } = useFormContext<B2BPricingSetting>();
  const watchApplyMarketsType = watch("applyMarketsType", "ALL_MARKETS");

  return (
    <Card roundedAbove="xs">
      <InlineStack align="space-between" gap="200">
        <Text as="h2" variant="headingMd">
          Markets
        </Text>
      </InlineStack>

      <div className="mt-4 flex flex-col">
        <BlockStack gap="200">
          <Controller
            name="applyMarketsType"
            control={control}
            render={({ field }) => (
              <ChoiceList
                title=""
                choices={[
                  { label: "All markets", value: "ALL_MARKETS" },
                  { label: "Specific markets", value: "SPECIFIC_MARKETS" },
                ]}
                selected={[field.value]}
                onChange={(value: string[]) => {
                  field.onChange(value[0]);
                }}
              />
            )}
          />

          {watchApplyMarketsType === "SPECIFIC_MARKETS" && (
            <AutocompleteMarketTag />
          )}
        </BlockStack>
      </div>
    </Card>
  );
};

import { BlockStack, Card, InlineStack, Text } from "@shopify/polaris";
import { useFormContext } from "react-hook-form";
import type { B2BPricingSetting } from "~/utils/interface";
import { AppliesToB2BPricing } from "./AppliesToB2BPricing";
import { RadioB2BPricing } from "./RadioB2BPricing";
import { SelectionPriceRuleB2BPricing } from "./SelectionPriceRuleB2BPricing";

export const SetB2BPricing = () => {
  const { watch } = useFormContext<B2BPricingSetting>();

  const watchB2BPricingType = watch("b2bPricingType");

  return (
    <Card roundedAbove="xs">
      <InlineStack align="space-between" gap="200">
        <Text as="h2" variant="headingMd">
          Set B2B pricing
        </Text>
      </InlineStack>

      <div className="mt-4 flex flex-col">
        <BlockStack gap="0">
          <RadioB2BPricing />
          {watchB2BPricingType === "PRICE_RULE" && (
            <SelectionPriceRuleB2BPricing />
          )}
          <AppliesToB2BPricing />
        </BlockStack>
      </div>
    </Card>
  );
};

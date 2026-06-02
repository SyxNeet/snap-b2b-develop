import { BlockStack, RadioButton } from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import type { B2BPricingSetting } from "~/utils/interface";

interface Props {}

export function RadioB2BPricing(props: Props) {
  const { control, setValue } = useFormContext<B2BPricingSetting>();
  return (
    <BlockStack gap="0">
      <Controller
        name="b2bPricingType"
        control={control}
        render={({ field }) => (
          <RadioButton
            label="Set up price rule"
            checked={field.value === "PRICE_RULE"}
            id="price_rule"
            name="setupB2BPricing"
            onChange={(checked: boolean) => {
              field.onChange("PRICE_RULE");
              setValue("b2bPriceListValue", []);
            }}
          />
        )}
      />

      <Controller
        name="b2bPricingType"
        control={control}
        render={({ field }) => (
          <RadioButton
            label="Set up price list"
            checked={field.value === "PRICE_LIST"}
            id="price_list"
            name="setupB2BPricing"
            onChange={(checked: boolean) => {
              field.onChange("PRICE_LIST");
              setValue("b2bPriceListValue", []);
              setValue("applyProductType", "ALL_PRODUCTS");
            }}
          />
        )}
      />
    </BlockStack>
  );
}

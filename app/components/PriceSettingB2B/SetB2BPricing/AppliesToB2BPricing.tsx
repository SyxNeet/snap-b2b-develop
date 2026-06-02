import { BlockStack, Box, ChoiceList, Text } from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import type { B2BPricingSetting } from "~/utils/interface";
import { SearchSpecificCollectionB2BPricing } from "./SearchSpecificCollectionB2BPricing";
import { SearchSpecificProductB2BPricing } from "./SearchSpecificProductB2BPricing";
import "~/styles/IndexTableSpecificSelected.css";

interface Props {}

export function AppliesToB2BPricing(props: Props) {
  const { control, watch, setValue } = useFormContext<B2BPricingSetting>();

  const watchApplyProductType = watch("applyProductType");
  const watchB2BPricingType = watch("b2bPricingType");

  const isShowProductTable =
    watchApplyProductType === "SPECIFIC_PRODUCTS" ||
    watchB2BPricingType === "PRICE_LIST";

  const isShowCollectionTable =
    watchApplyProductType === "SPECIFIC_COLLECTIONS";

  const isShowChoiceList = watchB2BPricingType === "PRICE_RULE";

  return (
    <Box paddingBlockStart="400">
      {isShowChoiceList && (
        <BlockStack gap="200">
          <Text as="h3" variant="headingSm">
            Applies to
          </Text>
          <Controller
            name="applyProductType"
            control={control}
            render={({ field }) => (
              <ChoiceList
                title=""
                choices={[
                  { label: "All products", value: "ALL_PRODUCTS" },
                  { label: "Specific products", value: "SPECIFIC_PRODUCTS" },
                  {
                    label: "Specific collections",
                    value: "SPECIFIC_COLLECTIONS",
                  },
                ]}
                selected={[field.value]}
                onChange={(value) => {
                  setValue("b2bPriceListValue", []);
                  setValue("applyToCollectionList", []);

                  field.onChange(value[0]);
                }}
              />
            )}
          />
        </BlockStack>
      )}

      {isShowProductTable && <SearchSpecificProductB2BPricing />}

      {isShowCollectionTable && <SearchSpecificCollectionB2BPricing />}
    </Box>
  );
}

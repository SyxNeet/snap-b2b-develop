import {
  Bleed,
  BlockStack,
  Card,
  ChoiceList,
  Divider,
  Text,
} from "@shopify/polaris";
import { useCallback } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { RenderResourcePicker } from "./RenderResourcePicker";

export default function ApplyProductsTax() {
  const { control, clearErrors } = useFormContext();
  const renderSpecificProducts = useCallback(
    (isSelected: boolean) => (
      <RenderResourcePicker isSelected={isSelected} name="productSpecific" />
    ),
    [],
  );
  const renderSpecificCollections = useCallback(
    (isSelected: boolean) => (
      <RenderResourcePicker isSelected={isSelected} name="collectionSpecific" />
    ),
    [],
  );
  return (
    <Card roundedAbove="xs">
      <BlockStack gap="300">
        <Text as="h2" variant="headingSm">
          Apply to products
        </Text>

        <Bleed marginInline="400">
          <Divider />
        </Bleed>
        <Controller
          control={control}
          name="applyProducts.type"
          render={({ field }) => {
            return (
              <ChoiceList
                title="Apply to products"
                titleHidden
                choices={[
                  { label: "All products", value: "all_products" },
                  {
                    label: "Specific products",
                    value: "specific_products",
                    renderChildren: renderSpecificProducts,
                  },
                  {
                    label: "Specific collections",
                    value: "specific_collections",
                    renderChildren: renderSpecificCollections,
                  },
                ]}
                selected={field.value}
                onChange={(value) => {
                  field.onChange(value);
                  clearErrors("applyProducts.productSpecific");
                  clearErrors("applyProducts.collectionSpecific");
                }}
              />
            );
          }}
        />
      </BlockStack>
    </Card>
  );
}

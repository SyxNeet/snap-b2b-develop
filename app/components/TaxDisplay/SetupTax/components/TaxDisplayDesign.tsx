import {
  Bleed,
  BlockStack,
  Card,
  Checkbox,
  Divider,
  InlineGrid,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import { ColorPicker } from "~/components/common/ColorPicker";

export default function TaxDisplayDesign() {
  const { control } = useFormContext();
  const options = [
    { label: "Both prices", value: "both_prices" },
    { label: "Only Exclude Tax", value: "only_exclude_tax" },
    { label: "Only Include Tax", value: "only_include_tax" },
  ];
  const optionsTax = [
    { label: "VAT", value: "VAT" },
    { label: "GST", value: "GST" },
    { label: "SST", value: "SST" },
    { label: "BTW", value: "BTW" },
  ];
  return (
    <Card roundedAbove="xs">
      <BlockStack gap="300">
        <Text as="h2" variant="headingSm">
          Tax display design
        </Text>

        <Bleed marginInline="400">
          <Divider />
        </Bleed>

        <BlockStack gap="400">
          <Controller
            name="taxDisplay.taxType"
            control={control}
            render={({ field }) => {
              return (
                <Select
                  label="Tax display type"
                  options={optionsTax}
                  onChange={(value) => field.onChange(value)}
                  value={field.value}
                />
              );
            }}
          />
          <Controller
            name="taxDisplay.type"
            control={control}
            render={({ field }) => {
              return (
                <Select
                  label="Display type"
                  options={options}
                  onChange={(value) => field.onChange(value)}
                  value={field.value}
                />
              );
            }}
          />

          <InlineGrid gap="400" columns={{ xs: 1, sm: 2 }}>
            <Controller
              name="taxDisplay.exclColor"
              control={control}
              render={({ field }) => (
                <ColorPicker
                  label="Excl Tax text color"
                  color={field.value}
                  onchangeColor={(color) => field.onChange(color)}
                />
              )}
            />
            <Controller
              name="taxDisplay.exclFontSize"
              control={control}
              render={({ field }) => (
                <TextField
                  label="Excl Tax font size"
                  type="number"
                  value={field.value}
                  onChange={(value) => field.onChange(Math.max(0, +value))}
                  autoComplete="off"
                />
              )}
            />
            <Controller
              name="taxDisplay.incColor"
              control={control}
              render={({ field }) => (
                <ColorPicker
                  label="Inc Tax text color"
                  color={field.value}
                  onchangeColor={(color) => field.onChange(color)}
                />
              )}
            />
            <Controller
              name="taxDisplay.incFrontSize"
              control={control}
              render={({ field }) => (
                <TextField
                  label="Inc Tax font size"
                  type="number"
                  value={field.value}
                  onChange={(value) => field.onChange(Math.max(0, +value))}
                  autoComplete="off"
                />
              )}
            />
          </InlineGrid>
          <Controller
            name="includeTaxInPrice"
            control={control}
            render={({ field }) => (
              <Checkbox
                label="Use tax-included pricing"
                helpText="Turn on if taxes are already built into your Shopify prices"
                checked={field.value}
                onChange={(value) => field.onChange(value)}
              />
            )}
          />
        </BlockStack>
      </BlockStack>
    </Card>
  );
}

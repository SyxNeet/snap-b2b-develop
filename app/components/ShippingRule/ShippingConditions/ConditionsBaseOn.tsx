import { Box, Select } from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import { type ShippingRuleSchema } from "~/routes/app.shipping-rules_.$id";

const ConditionsBaseOn = () => {
  const { control, setValue } = useFormContext<ShippingRuleSchema>();

  const options = [
    { label: "Quantity range", value: "QUANTITY_RANGE" },
    { label: "Amount range", value: "AMOUNT_RANGE" },
    { label: "Weight range", value: "WEIGHT_RANGE" },
  ];

  return (
    <Box width="100%" maxWidth="454px">
      <Controller
        control={control}
        name="baseOn"
        render={({ field, fieldState: { error } }) => {
          return (
            <Select
              label="Based on"
              options={options}
              onChange={(value) => {
                field.onChange(value);
                if (value === "WEIGHT_RANGE") {
                  setValue("rateRanges", [
                    {
                      from: 1,
                      to: 0,
                      rateCalculation: "PERCENTAGE",
                      value: 0,
                      unit: "kg",
                    },
                  ]);
                }
              }}
              value={field.value}
              error={error?.message}
            />
          );
        }}
      />
    </Box>
  );
};

export default ConditionsBaseOn;

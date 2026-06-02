import { useLoaderData } from "@remix-run/react";
import {
  BlockStack,
  Box,
  Grid,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";

import { Controller, useFormContext } from "react-hook-form";
import type { B2BPriceRule } from "~/utils/interface";

interface Props {}

export function SelectionPriceRuleB2BPricing(props: Props) {
  const { control } = useFormContext<{
    b2bPriceRuleValue: B2BPriceRule;
  }>();

  const { shopCurrencyCode } = useLoaderData() as {
    shopCurrencyCode: string;
  };

  return (
    <Box paddingBlockStart="400">
      <BlockStack gap="200">
        <Text as="h3" variant="headingSm">
          Set discount value
        </Text>

        <div className="flex flex-col gap-4 items-start w-full xs:flex-row xs:items-center">
          <Text as="h3" variant="bodyMd" alignment="start">
            Decrease
          </Text>

          <Grid
            gap={{ xs: "16px", sm: "8px", md: "8px", lg: "8px", xl: "16px" }}
            columns={{ xs: 1, sm: 2, md: 2, lg: 2, xl: 2 }}
          >
            {/* <Controller
            control={control}
            name="b2bPriceRuleValue"
            render={({ field }) => (
              <Select
                label=""
                options={[{ label: "Decrease", value: "DECREASE" }]}
                onChange={(selected: string) => {
                  field.onChange({
                    ...field.value,
                    first: selected as B2BPriceRule["first"],
                  });
                }}
                value={field.value.first}
              />
            )}
          /> */}

            <Controller
              control={control}
              name="b2bPriceRuleValue"
              render={({ field }) => (
                <Select
                  label=""
                  options={[
                    { label: "By percentage", value: "PERCENTAGE" },
                    { label: "By amount", value: "AMOUNT" },
                  ]}
                  onChange={(selected: string) => {
                    field.onChange({
                      ...field.value,
                      second: selected as B2BPriceRule["second"],
                    });
                  }}
                  value={field.value.second}
                />
              )}
            />

            <Controller
              control={control}
              name="b2bPriceRuleValue"
              rules={{
                validate: (value) =>
                  value.third === "" ? "Required" : undefined,
              }}
              render={({ field, fieldState }) => (
                <TextField
                  label=""
                  value={field.value.third}
                  onChange={(newValue) => {
                    if (
                      (/^\d*\.?\d*$/.test(newValue) &&
                        field.value.second === "AMOUNT") ||
                      newValue === ""
                    ) {
                      // Only allow digits
                      field.onChange({
                        ...field.value,
                        third: newValue,
                      });
                    }

                    if (
                      (field.value.second === "PERCENTAGE" &&
                        /^\d*\.?\d*$/.test(newValue) &&
                        parseFloat(newValue) <= 100) ||
                      newValue === ""
                    ) {
                      field.onChange({
                        ...field.value,
                        third: newValue,
                      });
                    }
                  }}
                  suffix={
                    field.value.second === "PERCENTAGE" ? "%" : shopCurrencyCode
                  }
                  autoComplete="off"
                  error={fieldState.error?.message}
                  min={0}
                  max={100}
                />
              )}
            />
          </Grid>
        </div>
      </BlockStack>
    </Box>
  );
}

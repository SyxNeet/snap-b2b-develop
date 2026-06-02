import { useLoaderData } from "@remix-run/react";
import { BlockStack, Select, TextField } from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import { type NetTermInput } from "../types";

const conditionTypeOptions = [
  { label: "Minimum order amount", value: "MIN_ORDER_AMOUNT" },
  { label: "Maximum order amount", value: "MAX_ORDER_AMOUNT" },
  { label: "Minimum order quantity", value: "MIN_ORDER_QUANTITY" },
  { label: "Maximum order quantity", value: "MAX_ORDER_QUANTITY" },
];

type Props = {
  isTranslationMode?: boolean;
};

const NetTermCondition = ({ isTranslationMode = false }: Props) => {
  const { graphqlData } = useLoaderData<any>();

  const { control, watch } = useFormContext<NetTermInput>();
  const conditionType = watch("conditionType");

  return (
    <BlockStack gap="400">
      <Controller
        name="conditionType"
        control={control}
        render={({ field }) => (
          <Select
            label="Condition type"
            options={conditionTypeOptions}
            value={field.value}
            onChange={(value) => {
              field.onChange(value);
            }}
            disabled={isTranslationMode}
          />
        )}
      />

      <Controller
        name="conditionValue"
        control={control}
        render={({ field, fieldState }) => (
          <TextField
            label="Value"
            autoComplete="off"
            type="number"
            min={0}
            value={field.value.toString()}
            onChange={(value) => {
              const isQuantityType =
                conditionType === "MIN_ORDER_QUANTITY" ||
                conditionType === "MAX_ORDER_QUANTITY";

              const numericValue = Number(value);

              if (isNaN(numericValue)) {
                return;
              }

              if (isQuantityType) {
                if (Number.isInteger(numericValue) && numericValue > 0) {
                  field.onChange(numericValue);
                }
              } else {
                field.onChange(+value);
              }
            }}
            suffix={
              conditionType === "MIN_ORDER_AMOUNT" ||
              conditionType === "MAX_ORDER_AMOUNT"
                ? graphqlData.shop.currencyCode
                : ""
            }
            error={fieldState.error?.message}
            disabled={isTranslationMode}
          />
        )}
      />
    </BlockStack>
  );
};

export default NetTermCondition;

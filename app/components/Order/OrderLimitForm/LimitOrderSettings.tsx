import { useLoaderData } from "@remix-run/react";
import { BlockStack, ChoiceList, Divider, Select } from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import { CardWithHeader } from "~/components/common";
import { DecimalInput } from "~/components/DecimalInput";
import type { OrderLimitFormData } from "~/modules/order-limit/schemas/order-limit.schema";
// formatMoney is not needed here because we keep templates with {{limit_variant}}

export function LimitOrderSettings() {
  const {
    control,
    watch,
    formState: { errors },
    setValue,
  } = useFormContext<OrderLimitFormData>();
  const loaderData = useLoaderData<any>();

  const limitType = watch("limitType");
  const limitLevel = watch("limitLevel");
  const limitValue = watch("limitValue");

  function computeWarningTemplate(level: string, type: string, value: number) {
    const messages: Record<string, Record<string, string>> = {
      PER_VARIANT: {
        MIN_ORDER_QUANTITY:
          "You must choose at least {{limit_variant}} products for each option",
        MAX_ORDER_QUANTITY:
          "You can only choose up to {{limit_variant}} products for each option",
        MIN_ORDER_AMOUNT:
          "The amount for each option must be greater than (or equal to) {{limit_variant}}",
        MAX_ORDER_AMOUNT:
          "The amount for each option must be less than (or equal to) {{limit_variant}}",
      },
      PER_PRODUCT: {
        MIN_ORDER_QUANTITY:
          "You must choose at least {{limit_variant}} products for this item",
        MAX_ORDER_QUANTITY:
          "You can only choose up to {{limit_variant}} products for this item",
        MIN_ORDER_AMOUNT:
          "The amount for this item must be greater than (or equal to) {{limit_variant}}",
        MAX_ORDER_AMOUNT:
          "The amount for this item must be less than (or equal to) {{limit_variant}}",
      },
      PER_ORDER: {
        MIN_ORDER_QUANTITY:
          "You must choose at least {{limit_variant}} products",
        MAX_ORDER_QUANTITY:
          "You can only choose up to {{limit_variant}} products",
        MIN_ORDER_AMOUNT:
          "Your order amount must be greater than (or equal to) {{limit_variant}}",
        MAX_ORDER_AMOUNT:
          "Your order amount must be less than (or equal to) {{limit_variant}}",
      },
    };

    return messages[level]?.[type] || "";
  }
  return (
    <CardWithHeader title="Order Limit Rule">
      <BlockStack gap="200">
        {/* Level Section */}
        <Controller
          name="limitLevel"
          control={control}
          render={({ field }) => {
            function handleLimitLevelChange(value: string) {
              field.onChange(value);
              setValue("limitType", "MIN_ORDER_QUANTITY");
              setValue("limitValue", "5");
              setValue(
                "warningMessage",
                computeWarningTemplate(value, "MIN_ORDER_QUANTITY", 5),
              );
            }

            return (
              <ChoiceList
                title=""
                choices={[
                  // {
                  //   label: "Apply order limit per variant",
                  //   value: "PER_VARIANT",
                  //   helpText:
                  //     "Each variant must meet the minimum/maximum value",
                  // },
                  {
                    label: "Apply order limit per product",
                    value: "PER_PRODUCT",
                    helpText:
                      "Each product or variant must meet its own quantity or amount limits.",
                  },
                  {
                    label: "Apply order limit per order",
                    value: "PER_ORDER",
                    helpText:
                      "The quantity or amount limits apply to the entire order total (combined across all items).",
                  },
                ]}
                selected={[field.value]}
                onChange={([value]) => handleLimitLevelChange(value)}
              />
            );
          }}
        />

        <Divider />

        {/* Type Section */}
        <Controller
          name="limitType"
          control={control}
          render={({ field }) => (
            <Select
              {...field}
              label="Type"
              options={[
                {
                  label: "Minimum Order Quantity",
                  value: "MIN_ORDER_QUANTITY",
                },
                {
                  label: "Maximum Order Quantity",
                  value: "MAX_ORDER_QUANTITY",
                },
                {
                  label: "Minimum Order Amount",
                  value: "MIN_ORDER_AMOUNT",
                },
                {
                  label: "Maximum Order Amount",
                  value: "MAX_ORDER_AMOUNT",
                },
              ]}
              onChange={(value) => {
                field.onChange(value);
                let nextValue = limitValue;
                switch (value) {
                  case "MIN_ORDER_QUANTITY":
                    nextValue = "5";
                    break;
                  case "MAX_ORDER_QUANTITY":
                    nextValue = "10";
                    break;
                  case "MIN_ORDER_AMOUNT":
                    nextValue = "50";
                    break;
                  case "MAX_ORDER_AMOUNT":
                    nextValue = "100";
                    break;
                }
                setValue("limitValue", nextValue);
                setValue(
                  "warningMessage",
                  computeWarningTemplate(limitLevel, value, +nextValue),
                );
              }}
            />
          )}
        />

        {/* Minimum/Maximum Value */}
        <Controller
          name="limitValue"
          control={control}
          render={({ field }) => (
            <div data-ol-field="limitValue">
              <DecimalInput
                onChange={(value) => {
                  field.onChange(value);
                }}
                mode={
                  limitType === "MAX_ORDER_QUANTITY" ||
                  limitType === "MIN_ORDER_QUANTITY"
                    ? "integer"
                    : "decimal"
                }
                prefix={
                  limitType === "MIN_ORDER_AMOUNT" ||
                  limitType === "MAX_ORDER_AMOUNT"
                    ? loaderData.graphqlData.shop.currencyCode
                    : undefined
                }
                error={errors.limitValue?.message}
                value={field.value?.toString() || ""}
                label={
                  limitType === "MIN_ORDER_QUANTITY" ||
                  limitType === "MIN_ORDER_AMOUNT"
                    ? "Minimum"
                    : "Maximum"
                }
              />
              {/* <TextField
                label={
                  limitType === "MIN_ORDER_QUANTITY" ||
                  limitType === "MIN_ORDER_AMOUNT"
                    ? "Minimum"
                    : "Maximum"
                }
                type="number"
                autoComplete="off"
                error={errors.limitValue?.message}
                {...field}
                value={field.value?.toString() || ""}
                onChange={(value) => {
                  field.onChange(value);
                  // setValue(
                  //   "warningMessage",
                  //   computeWarningTemplate(limitLevel, limitType, +value),
                  // );
                }}
                prefix={
                  limitType === "MIN_ORDER_AMOUNT" ||
                  limitType === "MAX_ORDER_AMOUNT"
                    ? loaderData.graphqlData.shop.currencyCode
                    : undefined
                }
                min={0}
              /> */}
            </div>
          )}
        />
      </BlockStack>
    </CardWithHeader>
  );
}

import { useLoaderData } from "@remix-run/react";
import {
  BlockStack,
  Box,
  Button,
  Divider,
  Icon,
  InlineGrid,
  InlineStack,
  Select,
  Text,
  TextField,
  Tooltip,
} from "@shopify/polaris";
import { AlertCircleIcon, DeleteIcon, PlusIcon } from "@shopify/polaris-icons";
import { Fragment } from "react";
import { Controller, useFieldArray, useFormContext } from "react-hook-form";
import {
  type RateRangeItem,
  type ShippingRuleSchema,
} from "~/routes/app.shipping-rules_.$id";

interface RateRangeProps {
  rateRangesRef: React.RefObject<HTMLDivElement>;
}

export default function RateRange(props: RateRangeProps) {
  const { control, watch, getValues, setValue } =
    useFormContext<ShippingRuleSchema>();
  const watchBaseOn = watch("baseOn");
  const loaderData = useLoaderData<any>();

  const { fields, append, remove } = useFieldArray<
    ShippingRuleSchema,
    "rateRanges",
    "id"
  >({
    control,
    name: "rateRanges",
  });

  const getDefaultRateRangeItem = (
    currentBaseOn: ShippingRuleSchema["baseOn"],
    from: number,
    unit: string,
  ): RateRangeItem => {
    const common: RateRangeItem = {
      from,
      to: 0,
      rateCalculation: "PERCENTAGE",
      value: 0,
    };
    if (currentBaseOn === "WEIGHT_RANGE") {
      return { ...common, unit: unit as "kg" | "g" | "lb" | "oz" };
    }
    return common;
  };

  const handleAddRate = () => {
    const currentRanges = getValues("rateRanges");

    let newFrom = 1;
    let newUnit = "kg";
    if (currentRanges.length > 0) {
      const lastTo = currentRanges[currentRanges.length - 1]?.to || 0;
      newFrom = lastTo + 1;
      newUnit = (currentRanges[currentRanges.length - 1] as any)?.unit || "kg";
    }

    append(getDefaultRateRangeItem(watchBaseOn, newFrom, newUnit));
  };

  const renderHelpText = (from: number, to: number, unit?: string) => {
    if (watchBaseOn === "QUANTITY_RANGE") {
      if (to === 0) {
        return `Quantity >= ${from}`;
      }

      return `${from} <= Quantity <= ${to}`;
    }
    if (watchBaseOn === "AMOUNT_RANGE") {
      if (to === 0) {
        return `Amount >= ${from} ${loaderData.graphqlData?.data?.shop?.currencyCode}`;
      }

      return `${from} ${loaderData.graphqlData?.data?.shop?.currencyCode} <= Amount <= ${to} ${loaderData.graphqlData?.data?.shop?.currencyCode}`;
    }
    if (watchBaseOn === "WEIGHT_RANGE") {
      if (to === 0) {
        return `Weight >= ${from} ${unit}`;
      }

      return `${from} ${unit} <= Weight <= ${to} ${unit}`;
    }
    return null;
  };

  return (
    <BlockStack gap="400" inlineAlign="start">
      <BlockStack gap="200">
        <InlineStack gap="100" wrap={false} align="start" blockAlign="center">
          <Text as="h3" variant="bodyMd">
            Rate range
          </Text>

          <Tooltip content="Set 0 for unlimited">
            <Icon source={AlertCircleIcon} tone="subdued" />
          </Tooltip>
        </InlineStack>

        {fields.map((field, index) => (
          <Fragment key={field.id}>
            {index !== 0 && (
              <Box paddingBlock="200">
                <Divider />
              </Box>
            )}

            <InlineStack gap="200" align="space-between" blockAlign="center">
              <Text as="p" variant="bodyMd">
                Rate #{index + 1}
              </Text>

              {index !== 0 && (
                <Button
                  icon={DeleteIcon}
                  variant="tertiary"
                  tone="critical"
                  onClick={() => remove(index)}
                />
              )}
            </InlineStack>

            <InlineGrid
              alignItems="start"
              gap="400"
              columns={{
                xs: 1,
                sm: 2,
                md: `${watchBaseOn === "WEIGHT_RANGE" ? 3 : 4}`,
                lg: `${watchBaseOn === "WEIGHT_RANGE" ? 5 : 4}`,
              }}
            >
              {watchBaseOn === "WEIGHT_RANGE" && (
                <Controller
                  name={`rateRanges.${index}.unit`}
                  render={({ field, fieldState: { error } }) => (
                    <Select
                      label="Unit"
                      helpText={renderHelpText(
                        watch(`rateRanges.${index}.from`),
                        watch(`rateRanges.${index}.to`),
                        field.value,
                      )}
                      options={[
                        { label: "kg", value: "kg" },
                        { label: "g", value: "g" },
                        { label: "lb", value: "lb" },
                        { label: "oz", value: "oz" },
                      ]}
                      onChange={(value) => {
                        field.onChange(value);
                        const currentRanges = getValues("rateRanges");
                        setValue(
                          "rateRanges",
                          currentRanges.map((item) => {
                            return { ...item, unit: value };
                          }),
                        );
                      }}
                      value={field.value}
                      error={error?.message}
                    />
                  )}
                />
              )}

              <Controller
                name={`rateRanges.${index}.from`}
                render={({ field, fieldState: { error } }) => (
                  <TextField
                    label="From"
                    helpText={
                      watchBaseOn !== "WEIGHT_RANGE" &&
                      renderHelpText(
                        field.value,
                        watch(`rateRanges.${index}.to`),
                      )
                    }
                    value={(field.value as number).toString()}
                    onChange={(value) => field.onChange(Number(value))}
                    error={error?.message}
                    autoComplete="off"
                    type="number"
                    min={1}
                    suffix={
                      watchBaseOn === "AMOUNT_RANGE" &&
                      loaderData.graphqlData?.data?.shop?.currencyCode
                    }
                    onBlur={() => {
                      if (field.value !== null || field.value !== undefined) {
                        if (field.value < 0) {
                          field.onChange(Math.abs(field.value));
                        }
                      }
                    }}
                  />
                )}
              />

              <Controller
                name={`rateRanges.${index}.to`}
                render={({ field, fieldState: { error } }) => (
                  <div ref={props.rateRangesRef}>
                    <TextField
                      label="To"
                      value={(field.value as number | undefined)?.toString()}
                      onChange={(value) => field.onChange(Number(value))}
                      error={error?.message}
                      autoComplete="off"
                      type="number"
                      min={0}
                      suffix={
                        watchBaseOn === "AMOUNT_RANGE" &&
                        loaderData.graphqlData?.data?.shop?.currencyCode
                      }
                      onBlur={() => {
                        if (field.value !== null || field.value !== undefined) {
                          if (field.value < 0) {
                            field.onChange(Math.abs(field.value));
                          }
                        }
                      }}
                    />
                  </div>
                )}
              />

              <Box width="100svw" maxWidth="100%">
                <Controller
                  name={`rateRanges.${index}.rateCalculation`}
                  render={({ field, fieldState: { error } }) => (
                    <Select
                      label="Shipping rate calculation"
                      options={[
                        { label: "Percentage", value: "PERCENTAGE" },
                        { label: "Amount", value: "AMOUNT" },
                      ]}
                      onChange={field.onChange}
                      value={field.value}
                      error={error?.message}
                    />
                  )}
                />
              </Box>

              <Controller
                name={`rateRanges.${index}.value`}
                render={({ field, fieldState: { error } }) => (
                  <TextField
                    label="Value"
                    type="number"
                    suffix={
                      watch(`rateRanges.${index}.rateCalculation`) ===
                      "PERCENTAGE"
                        ? "%"
                        : loaderData.graphqlData?.data?.shop?.currencyCode
                    }
                    value={(field.value as number).toString()}
                    onChange={(value) => field.onChange(Number(value))}
                    error={error?.message}
                    autoComplete="off"
                    min={0}
                    max={
                      watch(`rateRanges.${index}.rateCalculation`) ===
                      "PERCENTAGE"
                        ? 100
                        : undefined
                    }
                    onBlur={() => {
                      if (field.value !== null || field.value !== undefined) {
                        if (field.value < 0) {
                          field.onChange(Math.abs(field.value));
                        }
                      }
                    }}
                  />
                )}
              />
            </InlineGrid>
          </Fragment>
        ))}
      </BlockStack>

      <Button variant="primary" icon={PlusIcon} onClick={handleAddRate}>
        Add rate
      </Button>
    </BlockStack>
  );
}

import { useLoaderData } from "@remix-run/react";
import {
  BlockStack,
  Button,
  ChoiceList,
  FormLayout,
  InlineError,
  LegacyStack,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import { DeleteIcon } from "@shopify/polaris-icons";
import {
  Controller,
  useWatch,
  type Control,
  type FieldErrors,
  type FieldValues,
  type UseFieldArrayReturn,
  type UseFormSetValue,
} from "react-hook-form";
import TextfieldTagInput from "~/components/TextfieldTagInput";

type Props<FormValues extends FieldValues> = {
  control: Control<FormValues>;
  errors: FieldErrors<FormValues>;
  fieldArray: UseFieldArrayReturn<FormValues, any, "id">;
  conditionTypeOptions: { label: string; value: string }[];
  getFieldOptions: (
    conditionType: string,
  ) => { label: string; value: string }[];
  getOperatorOptions: (field: string) => { label: string; value: string }[];
  addCondition: () => void;
  removeCondition: (index: number) => void;
  setValue: UseFormSetValue<FormValues>;
  fieldRefs: React.MutableRefObject<{ [key: string]: HTMLDivElement | null }>;
};

function Conditions<FormValues extends FieldValues>({
  control,
  errors,
  fieldArray,
  conditionTypeOptions,
  getFieldOptions,
  getOperatorOptions,
  addCondition,
  removeCondition,
  setValue,
  fieldRefs,
}: Props<FormValues>) {
  // Watch all condition types to get field options
  const conditionTypes = useWatch({
    control: control as unknown as Control<any>,
    name: "conditions" as any,
  });

  // Watch eventStart to determine if we should hide the condition type selection
  const eventStart = useWatch({
    control: control as unknown as Control<any>,
    name: "eventStart" as any,
  });

  const loaderData = useLoaderData<any>();

  return (
    <>
      <Text as="p" variant="bodyMd">
        Type of condition combination
      </Text>
      <Controller
        control={control as unknown as Control<any>}
        name={"combination" as any}
        render={({ field }) => (
          <ChoiceList
            title=""
            choices={[
              { label: "AND", value: "AND" },
              { label: "OR", value: "OR" },
            ]}
            selected={[field.value as string]}
            onChange={(value) => field.onChange(value[0])}
          />
        )}
      />
      {/* <Bleed marginInline="400">
        <Divider />
      </Bleed> */}
      {fieldArray.fields.map((c, idx) => (
        <BlockStack key={(c as any).id} gap="200">
          {/* Hide condition type selection when eventStart is customer_created */}
          {eventStart !== "customer_created" && (
            <div
              style={{
                width: "40%",
                display: "flex",
                gap: "10px",
              }}
            >
              <Controller
                control={control as unknown as Control<any>}
                name={`conditions.${idx}.type` as any}
                render={({ field }) => (
                  <Select
                    label="Select condition type"
                    options={conditionTypeOptions}
                    value={field.value as string}
                    onChange={(newType) => {
                      field.onChange(newType);
                      const newFieldOptions = getFieldOptions(newType);
                      const nextField = newFieldOptions?.[0]?.value ?? "";
                      setValue(
                        `conditions.${idx}.field` as any,
                        nextField as any,
                        {
                          shouldDirty: true,
                          shouldValidate: true,
                        },
                      );
                      const newOperatorOptions = getOperatorOptions(nextField);
                      const nextOperator =
                        newOperatorOptions?.[0]?.value ?? "contains";
                      setValue(
                        `conditions.${idx}.operator` as any,
                        nextOperator as any,
                        { shouldDirty: true },
                      );
                      // Reset value when condition type changes
                      setValue(`conditions.${idx}.value` as any, "" as any, {
                        shouldDirty: true,
                      });
                    }}
                  />
                )}
              />
              <div
                style={{
                  marginTop: "30px",
                }}
              >
                <Text as="p" variant="bodyMd">
                  If
                </Text>
              </div>
            </div>
          )}
          {eventStart === "customer_created" && (
            <Text as="p" variant="bodyMd">
              If
            </Text>
          )}

          <LegacyStack wrap={false} alignment="center" spacing="loose">
            <LegacyStack.Item fill>
              <FormLayout>
                <FormLayout.Group condensed>
                  <Controller
                    control={control as unknown as Control<any>}
                    name={`conditions.${idx}.field` as any}
                    render={({ field }) => {
                      const conditionType =
                        conditionTypes?.[idx]?.type || "default_field";
                      const fieldOptions = getFieldOptions(conditionType);

                      return (
                        <Select
                          labelHidden
                          label="Collection rule type"
                          options={fieldOptions}
                          value={field.value as string}
                          onChange={(newField) => {
                            field.onChange(newField);
                            const newOperatorOptions =
                              getOperatorOptions(newField);
                            const nextOperator =
                              newOperatorOptions?.[0]?.value ?? "contains";
                            setValue(
                              `conditions.${idx}.operator` as any,
                              nextOperator as any,
                              { shouldDirty: true },
                            );
                            // Reset value when field changes
                            setValue(
                              `conditions.${idx}.value` as any,
                              "" as any,
                              { shouldDirty: true },
                            );
                          }}
                        />
                      );
                    }}
                  />
                  <Controller
                    control={control as unknown as Control<any>}
                    name={`conditions.${idx}.operator` as any}
                    render={({ field }) => {
                      const selectedField =
                        (conditionTypes?.[idx]?.field as string) || "";
                      const operatorOptions = getOperatorOptions(selectedField);
                      return (
                        <Select
                          labelHidden
                          label="Collection rule condition"
                          options={operatorOptions}
                          value={field.value as string}
                          onChange={field.onChange}
                        />
                      );
                    }}
                  />
                  <Controller
                    control={control as unknown as Control<any>}
                    name={`conditions.${idx}.value` as any}
                    render={({ field }) => {
                      const textFieldID = `condition-value-${idx}`;
                      const errorMessage =
                        ((errors as any)?.conditions?.[idx]?.value
                          ?.message as string) || undefined;

                      // Check if current field is a currency field, quantity field, or customer tags field
                      const selectedField =
                        (conditionTypes?.[idx]?.field as string) || "";
                      const isCurrencyField = [
                        "total_spent",
                        "order_amount",
                      ].includes(selectedField);
                      const isQuantityField = ["order_quantity"].includes(
                        selectedField,
                      );
                      const isCustomerTagsField =
                        selectedField === "customer_tags";
                      const isNumericField = isCurrencyField || isQuantityField;

                      return (
                        <>
                          <div
                            ref={(el) => {
                              fieldRefs.current[`conditions.${idx}.value`] = el;
                            }}
                          >
                            {isCustomerTagsField ? (
                              <TextfieldTagInput
                                value={
                                  field.value ? field.value.split(",") : []
                                }
                                onAddTag={(tag) => {
                                  const tagArray = (
                                    field.value ? field.value.split(",") : []
                                  ) as string[];
                                  const isExist = tagArray
                                    .map((item) => item.toLocaleLowerCase())
                                    .includes(tag.toLocaleLowerCase());
                                  if (isExist) {
                                    return;
                                  }
                                  field.onChange([...tagArray, tag].join(","));
                                }}
                                onRemoveTag={(tag) => {
                                  const tagArray = field.value
                                    ? field.value.split(",")
                                    : [];
                                  field.onChange(
                                    tagArray
                                      .filter((t: string) => t !== tag)
                                      .join(","),
                                  );
                                }}
                                errorMessage={errorMessage}
                                labelHidden
                              />
                            ) : (
                              <TextField
                                labelHidden
                                label="Collection rule content"
                                id={textFieldID}
                                type={isNumericField ? "number" : "text"}
                                value={(field.value as string) ?? ""}
                                onChange={(value) => {
                                  // For quantity fields, only allow integers
                                  if (isQuantityField) {
                                    // Remove any non-digit characters and leading zeros
                                    const integerValue = value.replace(
                                      /[^0-9]/g,
                                      "",
                                    );
                                    field.onChange(integerValue);
                                  } else {
                                    field.onChange(value);
                                  }
                                }}
                                autoComplete="off"
                                error={Boolean(errorMessage)}
                                prefix={
                                  isCurrencyField
                                    ? loaderData?.graphqlData?.shop
                                        ?.currencyCode
                                    : undefined
                                }
                                step={isQuantityField ? 1 : undefined}
                                onBlur={() => {
                                  field.onChange(field.value?.trim());
                                }}
                              />
                            )}
                          </div>
                          {!isCustomerTagsField && (
                            <div style={{ marginTop: "4px" }}>
                              {errorMessage ? (
                                <InlineError
                                  message={errorMessage}
                                  fieldID={textFieldID}
                                />
                              ) : null}
                            </div>
                          )}
                        </>
                      );
                    }}
                  />
                </FormLayout.Group>
              </FormLayout>
            </LegacyStack.Item>
            <Button
              icon={DeleteIcon}
              variant="tertiary"
              tone="critical"
              onClick={() => removeCondition(idx)}
              accessibilityLabel="Remove item"
              disabled={fieldArray.fields.length <= 1}
            />
          </LegacyStack>
        </BlockStack>
      ))}
      <div>
        <Button onClick={addCondition}>+ Add condition</Button>
      </div>
    </>
  );
}

export default Conditions;

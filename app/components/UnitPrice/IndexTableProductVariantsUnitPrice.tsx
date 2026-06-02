import { Box, Card, IndexTable, Text, TextField } from "@shopify/polaris";
import type { FieldArrayWithId } from "react-hook-form";
import { Controller, useFieldArray, useFormContext } from "react-hook-form";
import type { FormValues } from "~/routes/app.price.setting.unit-price";
import "./custom-styles.css";

interface Props {
  product: FieldArrayWithId<FormValues, "products", "id">;
  productIndex: number;
}

export function IndexTableProductVariantsUnitPrice(props: Props) {
  const { control } = useFormContext();
  const { fields: variantFields } = useFieldArray({
    control,
    name: `products.${props.productIndex}.variants`,
  });
  const rowMarkup = variantFields.map((variant: any, index: number) => {
    return (
      <IndexTable.Row id={variant.id} key={variant.id} position={index}>
        <IndexTable.Cell>
          <Box paddingBlock="400" width="200px">
            <Text variant="bodyMd" fontWeight="bold" as="span" truncate>
              {variant.title === "Default Title"
                ? props.product.title
                : variant.title}
            </Text>
          </Box>
        </IndexTable.Cell>

        <IndexTable.Cell>
          <Controller
            name={`products.${props.productIndex}.variants.${index}.numberOfUnits`}
            control={control}
            rules={{
              required: "This field is required",
              validate: (val) =>
                !isNaN(Number(val)) ? true : "Must be a number",
            }}
            render={({ field, fieldState }) => {
              return (
                <Box width="150px">
                  <TextField
                    label="Number of Units"
                    labelHidden
                    placeholder="e.g.10"
                    {...field}
                    value={field.value}
                    onChange={(value) => {
                      if (isNaN(Number(value))) {
                        return;
                      }
                      field.onChange(value);
                    }}
                    error={fieldState.error?.message}
                    autoComplete="off"
                  />
                </Box>
              );
            }}
          />
        </IndexTable.Cell>

        <IndexTable.Cell>
          <Controller
            name={`products.${props.productIndex}.variants.${index}.unitOfMeasurement`}
            control={control}
            rules={{
              required: "This field is required",
              validate: (val) =>
                !isNaN(Number(val)) ? "Must be a string" : true,
            }}
            render={({ field, fieldState }) => {
              return (
                <Box width="150px">
                  <TextField
                    label="Unit of  Measurement"
                    labelHidden
                    placeholder="e.g. kg"
                    {...field}
                    error={fieldState.error?.message}
                    autoComplete="off"
                  />
                </Box>
              );
            }}
          />
        </IndexTable.Cell>

        <IndexTable.Cell>
          <Controller
            name={`products.${props.productIndex}.variants.${index}.priceFormat`}
            control={control}
            rules={{ required: "This field is required" }}
            render={({ field, fieldState }) => (
              <Box width="320px">
                <TextField
                  label="Price Format"
                  labelHidden
                  {...field}
                  error={fieldState.error?.message}
                  autoComplete="off"
                />
              </Box>
            )}
          />
        </IndexTable.Cell>
      </IndexTable.Row>
    );
  });

  return (
    <Card roundedAbove="xs" padding="0">
      <IndexTable
        key={props.product.id}
        itemCount={props.product.variants.length}
        headings={[
          { title: "Variant" },
          { title: "Number of Units" },
          { title: "Unit of  Measurement" },
          { title: "Price Format" },
        ]}
        selectable={false}
      >
        {rowMarkup}
      </IndexTable>
    </Card>
  );
}

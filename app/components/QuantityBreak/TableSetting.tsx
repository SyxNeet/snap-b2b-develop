import {
  BlockStack,
  Checkbox,
  InlineStack,
  RangeSlider,
  Select,
  TextField,
} from "@shopify/polaris";
import { useMemo } from "react";
import { useFormContext } from "react-hook-form";
import type { QuantityBreakFormValues } from "~/domains/quantity-break/types";
import { CardWithHeader } from "../common";
import { ColorPicker } from "../common/ColorPicker";

const TableSetting = () => {
  const {
    setValue,
    watch,
    formState: { errors },
  } = useFormContext<QuantityBreakFormValues>();

  // Watch form values
  const tableStyle = watch("tableStyle");
  const headerBackgroundColor = watch("headerBackgroundColor");
  const headerTextColor = watch("headerTextColor");
  const headerTextAlign = watch("headerTextAlign");
  const headerTextSize = watch("headerTextSize");
  const tableBackgroundColor = watch("tableBackgroundColor");
  const tableTextColor = watch("tableTextColor");
  const tableHoverBackgroundColor = watch("tableHoverBackgroundColor");
  const tableHoverTextColor = watch("tableHoverTextColor");
  const borderRadius = watch("borderRadius");
  const borderWidth = watch("borderWidth");
  const borderColor = watch("borderColor");
  const borderStyle = watch("borderStyle");
  const isSetQuantityTo = watch("isSetQuantityTo");
  const showAddToCart = watch("showAddToCart");

  // Table style options: Full range (when "Set quantity to") and From (when not). No cart variants—cart is controlled by checkbox.
  const tableStyleOptions = useMemo(() => {
    return [
      {
        label: "Full range & Discounts",
        value: "full-range-discounts",
        disabled: !isSetQuantityTo,
      },
      {
        label: "Full range & Discounted prices",
        value: "full-range-discount-prices",
        disabled: !isSetQuantityTo,
      },
      {
        label: "Full range & Discounts with Discounted prices",
        value: "full-range-discounts-discount-prices",
        disabled: !isSetQuantityTo,
      },
      {
        label: "From & Discounts",
        value: "from-discounts",
        disabled: !!isSetQuantityTo,
      },
      {
        label: "From & Discounted prices",
        value: "from-discount-prices",
        disabled: !!isSetQuantityTo,
      },
      {
        label: "From & Discounts with Discounted prices",
        value: "from-discounts-discounted-prices",
        disabled: !!isSetQuantityTo,
      },
    ];
  }, [isSetQuantityTo]);

  return (
    <BlockStack gap="200">
      <CardWithHeader title="Table style">
        <BlockStack gap="300">
          <div data-qb-field="tableStyle">
            <Select
              label="Table style"
              options={tableStyleOptions}
              value={tableStyle}
              onChange={(value) =>
                setValue("tableStyle", value, { shouldDirty: true })
              }
              labelHidden
              error={errors.tableStyle?.message}
            />
          </div>
          <div data-qb-field="showAddToCart">
            <Checkbox
              label="Show Add to Cart button"
              checked={!!showAddToCart}
              onChange={(checked) =>
                setValue("showAddToCart", !!checked, { shouldDirty: true })
              }
            />
          </div>
        </BlockStack>
      </CardWithHeader>
      <CardWithHeader title="Header">
        <BlockStack gap="300">
          <InlineStack gap="200" wrap>
            <div style={{ flex: 1, minWidth: "150px" }}>
              <ColorPicker
                color={headerBackgroundColor}
                onchangeColor={(value) =>
                  setValue("headerBackgroundColor", value, {
                    shouldDirty: true,
                  })
                }
                label="Header background"
              />
            </div>
            <div style={{ flex: 1, minWidth: "150px" }}>
              <ColorPicker
                color={headerTextColor}
                onchangeColor={(value) =>
                  setValue("headerTextColor", value, { shouldDirty: true })
                }
                label="Colour of Header text"
              />
            </div>
          </InlineStack>
          <div data-qb-field="headerTextAlign">
            <Select
              label="Header text style"
              options={[
                { label: "Center", value: "center" },
                { label: "Left", value: "left" },
                { label: "Right", value: "right" },
              ]}
              value={headerTextAlign}
              onChange={(value) =>
                setValue(
                  "headerTextAlign",
                  value as "left" | "center" | "right",
                  { shouldDirty: true },
                )
              }
              error={errors.headerTextAlign?.message}
            />
          </div>
          <div data-qb-field="headerTextSize">
            <TextField
              label="Header text size"
              type="number"
              value={headerTextSize.toString()}
              onChange={(value) => {
                if (value === "") {
                  setValue("headerTextSize", 0, { shouldDirty: true });
                } else {
                  const numValue = parseInt(value);
                  if (!isNaN(numValue)) {
                    setValue("headerTextSize", numValue, { shouldDirty: true });
                  }
                }
              }}
              autoComplete="off"
              error={errors.headerTextSize?.message}
            />
          </div>
        </BlockStack>
      </CardWithHeader>
      <CardWithHeader title="Table">
        <BlockStack gap="300">
          <InlineStack gap="200" wrap>
            <div style={{ flex: 1, minWidth: "150px" }}>
              <ColorPicker
                color={tableBackgroundColor}
                onchangeColor={(value) =>
                  setValue("tableBackgroundColor", value, { shouldDirty: true })
                }
                label="Background color"
              />
            </div>
            <div style={{ flex: 1, minWidth: "150px" }}>
              <ColorPicker
                color={tableTextColor}
                onchangeColor={(value) =>
                  setValue("tableTextColor", value, { shouldDirty: true })
                }
                label="Text color"
              />
            </div>
          </InlineStack>
          <InlineStack gap="200" wrap>
            <div style={{ flex: 1, minWidth: "150px" }}>
              <ColorPicker
                color={tableHoverBackgroundColor}
                onchangeColor={(value) =>
                  setValue("tableHoverBackgroundColor", value, {
                    shouldDirty: true,
                  })
                }
                label="Background color on hover"
              />
            </div>
            <div style={{ flex: 1, minWidth: "150px" }}>
              <ColorPicker
                color={tableHoverTextColor}
                onchangeColor={(value) =>
                  setValue("tableHoverTextColor", value, { shouldDirty: true })
                }
                label="Text color on hover"
              />
            </div>
          </InlineStack>
        </BlockStack>
      </CardWithHeader>
      <div className="mb-4">
        <CardWithHeader title="Border">
          <BlockStack gap="300">
            <div data-qb-field="borderRadius">
              <RangeSlider
                label="Border radius"
                value={borderRadius}
                onChange={(value) =>
                  setValue("borderRadius", value as number, {
                    shouldDirty: true,
                  })
                }
                min={0}
                max={100}
                output
                error={errors.borderRadius?.message}
              />
            </div>
            <div data-qb-field="borderWidth">
              <RangeSlider
                label="Border width"
                value={borderWidth}
                onChange={(value) =>
                  setValue("borderWidth", value as number, {
                    shouldDirty: true,
                  })
                }
                min={0}
                max={20}
                output
                error={errors.borderWidth?.message}
              />
            </div>
            <InlineStack gap="200" wrap>
              <div
                style={{ flex: 1, minWidth: "150px" }}
                data-qb-field="borderStyle"
              >
                <Select
                  label="Border style"
                  options={[
                    { label: "None", value: "none" },
                    { label: "Solid", value: "solid" },
                    { label: "Dotted", value: "dotted" },
                    { label: "Dashed", value: "dashed" },
                    { label: "Double", value: "double" },
                  ]}
                  value={borderStyle}
                  onChange={(value) => {
                    setValue(
                      "borderStyle",
                      value as
                        | "none"
                        | "solid"
                        | "dotted"
                        | "dashed"
                        | "double",
                      { shouldDirty: true },
                    );
                    // Ensure double borders are visible by default
                    if (value === "double" && (borderWidth ?? 0) < 3) {
                      setValue("borderWidth", 3, { shouldDirty: true });
                    } else if (value !== "double") {
                      setValue("borderWidth", 1);
                    }
                  }}
                  error={errors.borderStyle?.message}
                />
              </div>
              <div style={{ flex: 1, minWidth: "150px" }}>
                <ColorPicker
                  color={borderColor}
                  onchangeColor={(value) =>
                    setValue("borderColor", value, { shouldDirty: true })
                  }
                  label="Border colour"
                />
              </div>
            </InlineStack>
          </BlockStack>
        </CardWithHeader>
      </div>
    </BlockStack>
  );
};

export default TableSetting;

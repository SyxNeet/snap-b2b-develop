import { TextField, type TextFieldProps } from "@shopify/polaris";
import { useField } from "@shopify/react-form";

export const FloatTextField = ({
  value,
  onChange,
  max,
  min,
  ...others
}: Omit<TextFieldProps, "value" | "onChange"> & {
  value: number;
  onChange: (value: number) => void;
}) => {
  const strValue = useField(value?.toString());
  return (
    <TextField
      type="number"
      value={strValue.value}
      onChange={(val) => {
        strValue.onChange(val);
        const numVal = +val;
        if (!isNaN(numVal)) {
          onChange(numVal);
        }
      }}
      onBlur={() => {
        let newValue = value;
        if (typeof min !== "undefined" && value < +min) newValue = +min;
        if (typeof max !== "undefined" && value > +max) newValue = +max;
        onChange(newValue);
        strValue.onChange(newValue.toString());
      }}
      {...others}
    />
  );
};

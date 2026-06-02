import { TextField } from "@shopify/polaris";
import React, { useEffect, useState } from "react";

interface DecimalInputProps {
  value?: string;
  onChange?: (value: string) => void;
  maxDecimals?: number; // số chữ số tối đa sau dấu thập phân
  placeholder?: string;
  mode?: "integer" | "decimal"; // chế độ nhập: chỉ số nguyên hoặc cho phép thập phân
  label?: string;
  error?: string;
  prefix?: string;
}

export const DecimalInput: React.FC<DecimalInputProps> = ({
  value = "",
  onChange,
  maxDecimals = 2,
  placeholder,
  mode = "decimal",
  label,
  error,
  prefix,
}) => {
  const [internalValue, setInternalValue] = useState(value);

  const handleChange = (value: string) => {
    // nếu là chế độ chỉ nhập số nguyên
    if (mode === "integer") {
      // chỉ cho phép chữ số, không dấu chấm, không số âm
      if (!/^\d*$/.test(value)) return;
    }

    // nếu là chế độ nhập số thập phân
    if (mode === "decimal") {
      // chỉ cho phép chữ số và tối đa 1 dấu chấm
      if (!/^\d*\.?\d*$/.test(value)) return;

      // nếu có dấu chấm, giới hạn số chữ số sau dấu chấm
      if (value.includes(".")) {
        const [, decPart] = value.split(".");
        if (decPart.length > maxDecimals) return;
      }
    }

    // cập nhật state và callbackk
    setInternalValue(value);
    onChange?.(value);
  };

  useEffect(() => {
    setInternalValue(value);
  }, [value]);

  return (
    <TextField
      type="text"
      value={internalValue}
      onChange={(value) => {
        handleChange(value);
      }}
      placeholder={placeholder}
      autoComplete=""
      label={label}
      error={error}
      prefix={prefix}
    />
  );
};

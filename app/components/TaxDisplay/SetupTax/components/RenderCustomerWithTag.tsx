import {
  Autocomplete,
  BlockStack,
  InlineError,
  InlineStack,
  Tag,
} from "@shopify/polaris";
import { memo, useCallback, useEffect, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";

interface CustomerWithTagProps {
  isSelected: boolean;
}

type TagOption = {
  value: string;
  label: string;
};

const CustomerWithTag = ({ isSelected }: CustomerWithTagProps) => {
  const { control, watch, setValue } = useFormContext();
  const [tags, setTags] = useState<TagOption[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [options, setOptions] = useState<TagOption[]>([]);
  const tagValue = watch("applyCustomers.tagValue");
  useEffect(() => {
    fetch("/api/shop/customer-tags")
      .then((response) => response.json())
      .then((data) => {
        setTags(data?.data);
        setOptions(data?.data);
      });
  }, []);
  const updateText = useCallback(
    (value: string) => {
      setInputValue(value);

      if (value === "") {
        setOptions(tags);
        return;
      }
      const filterRegex = new RegExp(value, "i");
      const resultOptions = tags.filter((option) =>
        option.label.match(filterRegex),
      );

      setOptions(resultOptions);
    },
    [tags],
  );
  const verticalContentMarkup =
    tagValue.length > 0 ? (
      <InlineStack gap="100">
        {tagValue.map((option: string) => {
          let tagLabel = "";
          tagLabel = option.replace("_", " ");
          tagLabel = titleCase(tagLabel);
          return (
            <Tag
              key={`option${option}`}
              onRemove={() => {
                setValue(
                  "applyCustomers.tagValue",
                  tagValue.filter((tag: string) => tag !== option),
                );
              }}
            >
              {tagLabel}
            </Tag>
          );
        })}
      </InlineStack>
    ) : null;

  const textField = (
    <Autocomplete.TextField
      onChange={updateText}
      label="Text Field Customer With Tag"
      labelHidden
      value={inputValue}
      placeholder="Search tags"
      verticalContent={verticalContentMarkup}
      autoComplete="off"
    />
  );

  if (!isSelected) return null;

  return (
    <Controller
      name="applyCustomers.tagValue"
      rules={{
        required: "Please select at least one tag",
      }}
      control={control}
      render={({ field, fieldState }) => (
        <BlockStack gap="100">
          <Autocomplete
            allowMultiple
            options={options}
            selected={tagValue}
            textField={textField}
            onSelect={field.onChange}
            listTitle="Your customer tags"
          />
          {fieldState.error?.message && (
            <InlineError
              message={fieldState.error?.message}
              fieldID="apply-customers-tag"
            />
          )}
        </BlockStack>
      )}
    />
  );

  function titleCase(string: string) {
    return string
      .toLowerCase()
      .split(" ")
      .map((word) => word.replace(word[0], word[0].toUpperCase()))
      .join("");
  }
};

export const RenderCustomerWithTag = memo(CustomerWithTag);

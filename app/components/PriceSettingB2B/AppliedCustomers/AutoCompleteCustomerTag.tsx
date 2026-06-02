import { Autocomplete, InlineStack, Tag } from "@shopify/polaris";
import { useEffect, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";

interface Props {
  name: string;
  applyToCustomerValueRef?: React.RefObject<HTMLDivElement>;
}

interface ApiResponseOptions {
  data: {
    value: string;
    label: string;
  }[];
}

export function AutoCompleteCustomerTags(props: Props) {
  const {
    watch,
    setValue,
    control,
    formState: { errors },
  } = useFormContext(); // retrieve all hook methods
  const watchApplyCustomerValue = watch(props.name, []) as string[];
  const [deselectedOptions, setDeselectedOptions] = useState<
    ApiResponseOptions["data"]
  >([]);

  const [isLoading, setIsLoading] = useState(true);
  const [inputValue, setInputValue] = useState("");
  const [options, setOptions] = useState(deselectedOptions);

  const updateText = (value: string) => {
    setInputValue(value);

    if (value === "") {
      setOptions(deselectedOptions);
      return;
    }

    const filterRegex = new RegExp(value, "i");
    const resultOptions = deselectedOptions.filter((option) =>
      option.label.match(filterRegex),
    );

    setOptions(resultOptions);
  };

  const removeTag = (tag: string) => {
    const newTags = watchApplyCustomerValue.filter((option) => option !== tag);
    setValue(props.name, newTags, {
      shouldDirty: true,
    });
  };

  const verticalContentMarkup =
    watchApplyCustomerValue.length > 0 ? (
      <InlineStack blockAlign="center" align="start" gap="150">
        {watchApplyCustomerValue.map((option) => {
          return (
            <Tag
              key={`option${option}`}
              onRemove={() => {
                removeTag(option);
              }}
            >
              {option}
            </Tag>
          );
        })}
      </InlineStack>
    ) : null;

  const textField = (
    <Autocomplete.TextField
      onChange={(value: string) => {
        updateText(value);
      }}
      label=""
      value={inputValue}
      placeholder="Search tag"
      verticalContent={verticalContentMarkup}
      autoComplete="off"
      error={errors[props.name]?.message as string | undefined}
    />
  );

  useEffect(() => {
    fetch("/api/shop/customer-tags")
      .then((response) => response.json())
      .then((data: ApiResponseOptions) => {
        setDeselectedOptions(data.data);
        setOptions(data.data);
        setIsLoading(false);
      });
  }, []);

  return (
    <div style={{ maxHeight: "325px" }}>
      <Controller
        name={props.name}
        control={control}
        rules={{
          validate: (value) => {
            return value.length > 0 || "Select at least one tag";
          },
        }}
        render={({ field, fieldState }) => (
          <div ref={props.applyToCustomerValueRef}>
            <Autocomplete
              allowMultiple
              options={options}
              selected={field.value}
              textField={textField}
              onSelect={(selected: string[]) => {
                field.onChange(selected);
              }}
              listTitle="Your customer tags"
              loading={isLoading}
            />
          </div>
        )}
      />
    </div>
  );
}

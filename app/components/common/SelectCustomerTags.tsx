import { Autocomplete, InlineStack, Tag } from "@shopify/polaris";
import { useEffect, useMemo, useState } from "react";

interface Props {
  value: string[];
  errorMessage?: string;
  onSelect: (value: string[]) => void;
  onRemove: (value: string) => void;
}

const SelectCustomerTags = (props: Props) => {
  const [isLoading, setIsLoading] = useState(true);
  const [inputValue, setInputValue] = useState("");
  const [options, setOptions] = useState([]);

  const filteredOptions = useMemo(() => {
    return options.filter((option: any) =>
      option.label.toLowerCase().includes(inputValue.toLowerCase()),
    );
  }, [options, inputValue]);

  const verticalContentMarkup =
    props.value.length > 0 ? (
      <InlineStack blockAlign="center" align="start" gap="150">
        {props.value.map((option) => {
          return (
            <Tag
              key={`option${option}`}
              onRemove={() => {
                props.onRemove(option);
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
        setInputValue(value);
      }}
      label=""
      value={inputValue}
      placeholder="Search tag"
      verticalContent={verticalContentMarkup}
      autoComplete="off"
      error={props.errorMessage}
    />
  );

  useEffect(() => {
    fetch("/api/shop/customer-tags")
      .then((response) => response.json())
      .then((data: any) => {
        setOptions(data.data);
        setIsLoading(false);
      });
  }, []);

  return (
    <Autocomplete
      allowMultiple
      options={filteredOptions}
      selected={props.value}
      textField={textField}
      onSelect={props.onSelect}
      listTitle="Your customer tags"
      loading={isLoading}
    />
  );
};

export default SelectCustomerTags;

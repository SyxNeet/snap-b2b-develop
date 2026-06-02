import {
  Autocomplete,
  BlockStack,
  // InlineError,
  InlineStack,
  Tag,
} from "@shopify/polaris";
import { useState } from "react";

interface Props {
  type: "CUSTOMER_TAGS" | "SPECIFIC_MARKETS";
  selectedOptions: string[];
  onChange: (selected: string[]) => void;
  onRemove: (selected: string) => void;
  error?: string;
}

interface Option {
  value: string;
  label: string;
}

export function AutoCompleteHidePriceCustomer(props: Props) {
  const [options, setOptions] = useState<Option[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchValue, setSearchValue] = useState("");

  async function getCustomerTags() {
    setLoading(true);
    const response = await fetch("/api/shop/customer-tags");
    const { data } = (await response.json()) as {
      data: Option[];
    };

    if (!data) return;

    setOptions(data);
    setLoading(false);
  }

  async function getMarkets() {
    setLoading(true);
    const response = await fetch("/api/shop/markets");
    const { data } = (await response.json()) as {
      data: {
        name: string;
        handle: string;
        enabled: boolean;
      }[];
    };

    if (!data) return;

    setOptions(
      data.map((market) => ({ value: market.handle, label: market.name })),
    );
    setLoading(false);
  }

  const verticalContentMarkup =
    props.selectedOptions.length > 0 ? (
      <InlineStack blockAlign="center" align="start" gap="150">
        {props.selectedOptions.map((option) => {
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
      onChange={async (value: string) => {
        if (value === "") {
          if (props.type === "CUSTOMER_TAGS") {
            getCustomerTags();
          } else {
            getMarkets();
          }
        } else {
          setOptions(
            options.filter((option) =>
              option.label.toLowerCase().includes(value.toLowerCase()),
            ),
          );
        }
        setSearchValue(value);
      }}
      onFocus={() => {
        if (props.type === "CUSTOMER_TAGS") {
          getCustomerTags();
        } else {
          getMarkets();
        }
      }}
      label={
        props.type === "CUSTOMER_TAGS" ? "Customer tags" : "Specific markets"
      }
      labelHidden
      value={searchValue}
      placeholder={
        props.type === "CUSTOMER_TAGS" ? "Search tags" : "Search markets"
      }
      verticalContent={verticalContentMarkup}
      autoComplete="off"
      error={props.error}
    />
  );

  return (
    <div style={{ maxHeight: "325px", marginBlockStart: "4px" }}>
      <BlockStack gap="100">
        <Autocomplete
          loading={loading}
          allowMultiple
          options={options}
          selected={props.selectedOptions}
          textField={textField}
          onSelect={props.onChange}
          listTitle={
            props.type === "CUSTOMER_TAGS"
              ? "Your customer tags"
              : "Your markets"
          }
          emptyState={"No results found"}
        />

        {/* <InlineError
          fieldID="hidePriceWithCustomerValue"
          message={"ErrorMessage"}
        /> */}
      </BlockStack>
    </div>
  );
}

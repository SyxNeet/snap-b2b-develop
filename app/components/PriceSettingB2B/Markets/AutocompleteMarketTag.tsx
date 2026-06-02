import { Autocomplete, InlineError, InlineStack, Tag } from "@shopify/polaris";
import { useCallback, useEffect, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";
import type { B2BPricingSetting } from "~/utils/interface";

interface Props {}

export function AutocompleteMarketTag(props: Props) {
  const { control, watch, setValue, register } =
    useFormContext<B2BPricingSetting>();

  const watchApplyMarketsValue = watch("applyMarketsValue", []);

  const [isLoading, setIsLoading] = useState(true);
  const [deselectedOptions, setDeselectedOptions] = useState<
    {
      value: string;
      label: string;
    }[]
  >([]);
  const [inputValue, setInputValue] = useState("");
  const [options, setOptions] = useState<
    {
      value: string;
      label: string;
    }[]
  >([]);

  const updateText = useCallback(
    (value: string) => {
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
    },
    [deselectedOptions],
  );

  const verticalContentMarkup =
    watchApplyMarketsValue.length > 0 ? (
      <InlineStack blockAlign="center" align="start" gap="150">
        {watchApplyMarketsValue.map((option) => {
          const tagLabel = deselectedOptions.find(
            (deselectedOption) => deselectedOption.value === option,
          )?.label;

          return (
            <Tag
              key={`option${option}`}
              onRemove={() => {
                const newValue = watchApplyMarketsValue.filter(
                  (value) => value !== option,
                );

                setValue("applyMarketsValue", newValue);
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
      label=""
      value={inputValue}
      placeholder="Search markets"
      verticalContent={verticalContentMarkup}
      autoComplete="off"
    />
  );

  useEffect(() => {
    fetch("/api/shop/markets")
      .then((response) => response.json())
      .then((data) => {
        const markets: {
          name: string;
          handle: string;
          enabled: boolean;
        }[] = data.data;
        const marketOptions = markets.map((market) => ({
          value: market.handle,
          label: market.name,
        }));
        setOptions(marketOptions);
        setDeselectedOptions(marketOptions);
        setIsLoading(false);
      });
  }, []);

  return (
    <div style={{ maxHeight: "325px" }}>
      <Controller
        control={control}
        name="applyMarketsValue"
        rules={{
          validate: (value) => {
            if (value.length === 0) {
              return "Please select at least one market";
            }
            return true;
          },
        }}
        render={({ field, fieldState }) => (
          <div ref={register("applyMarketsValue").ref}>
            <Autocomplete
              allowMultiple
              options={options}
              selected={field.value}
              textField={textField}
              onSelect={field.onChange}
              listTitle="Your markets"
              loading={isLoading}
            />
            {fieldState.error?.message && (
              <InlineError
                fieldID="applyMarketsValue"
                message={fieldState.error?.message}
              />
            )}
          </div>
        )}
      />
    </div>
  );
}

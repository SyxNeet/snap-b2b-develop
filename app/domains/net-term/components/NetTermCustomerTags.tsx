import { Autocomplete } from "@shopify/polaris";
import { useEffect, useMemo, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { type NetTermInput } from "../types";
import NetTermTagList from "./NetTermTagList";

type Props = {
  isTranslationMode?: boolean;
};

const NetTermCustomerTags = ({ isTranslationMode = false }: Props) => {
  const { control } = useFormContext<NetTermInput>();
  const [tagInput, setTagInput] = useState("");
  const [tagOptions, setTagOptions] = useState<
    { value: string; label: string }[]
  >([]);
  const [loadingTags, setLoadingTags] = useState(false);

  useEffect(() => {
    setLoadingTags(true);
    fetch("/api/shop/customer-tags")
      .then((response) => response.json())
      .then((data) => {
        setTagOptions(data.data || []);
        setLoadingTags(false);
      })
      .catch(() => setLoadingTags(false));
  }, []);

  const filteredTagOptions = useMemo(() => {
    if (!tagInput) return tagOptions;
    const filterRegex = new RegExp(tagInput, "i");
    return tagOptions.filter((option) => option.label.match(filterRegex));
  }, [tagInput, tagOptions]);

  return (
    <Controller
      name="applyCustomerValue"
      control={control}
      render={({ field, fieldState: { error } }) => {
        const updateTagInput = (value: string) => setTagInput(value);
        const updateTagSelection = (selected: string[]) => {
          if (isTranslationMode) return;
          field.onChange(selected);
          setTagInput("");
        };
        const verticalContent =
          (field.value || []).length > 0 ? (
            <NetTermTagList
              tags={field.value as string[]}
              onRemove={(tag: string) =>
                !isTranslationMode && updateTagSelection(
                  (field.value as string[]).filter((t: string) => t !== tag),
                )
              }
              isTranslationMode={isTranslationMode}
            />
          ) : null;
        return (
          <Autocomplete
            options={filteredTagOptions}
            selected={(field.value as string[]) ?? []}
            onSelect={updateTagSelection}
            allowMultiple
            loading={loadingTags}
            textField={
              <Autocomplete.TextField
                onChange={updateTagInput}
                label="Customer Tags"
                labelHidden
                value={tagInput}
                placeholder="Search tags"
                autoComplete="off"
                verticalContent={verticalContent}
                error={error?.message}
                disabled={isTranslationMode}
              />
            }
          />
        );
      }}
    />
  );
};

export default NetTermCustomerTags;

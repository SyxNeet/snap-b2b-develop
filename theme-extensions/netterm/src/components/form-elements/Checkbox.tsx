import React from "react";
import type { CheckboxProps } from "../../types/form";
import FormLabel from "./components/FormLabel";
import FormDescription from "./components/FormDescription";
import FormErrorMessage from "./components/FormErrorMessage";
import { getFormFieldContainerClassesWithType } from "../../utils/form-utils";
import { getTranslatedText } from "../../utils/translation";

const Checkbox: React.FC<CheckboxProps> = ({
  id,
  label,
  options,
  isRequired,
  columnWidth,
  description,
  errorMessage,
  checked = [],
  onChange,
}) => {
  // Handle checked values as an array of selected option values
  const checkedValues = Array.isArray(checked) ? checked : [];

  const translatedLabel = getTranslatedText("label", label || "", id);
  const translatedDescription = getTranslatedText(
    "description",
    description || "",
    id,
  );
  // Only translate error message if it's a real error, not a placeholder
  const translatedErrorMessage = errorMessage
    ? getTranslatedText("errorMessage", errorMessage, id)
    : "";

  // Translate option labels
  const translatedOptions = options.map((option, index) => ({
    ...option,
    label: getTranslatedText(
      "label",
      option.label ?? option.value,
      id,
      true,
      index,
    ),
  }));

  const handleOptionChange = (optionValue: string, isChecked: boolean) => {
    if (isChecked) {
      // Add option to checked values
      const newCheckedValues = [...checkedValues, optionValue];
      onChange?.(newCheckedValues);
    } else {
      // Remove option from checked values
      const newCheckedValues = checkedValues.filter(
        (value) => value !== optionValue,
      );
      onChange?.(newCheckedValues);
    }
  };

  return (
    <div
      className={getFormFieldContainerClassesWithType("checkbox", columnWidth)}
    >
      <FormLabel label={translatedLabel} isRequired={isRequired} />

      <FormDescription description={translatedDescription} />

      <div className="sb2b__netterm-checkbox-options w2-flex w2-flex-col w2-gap-[6px]">
        {translatedOptions.map((option) => (
          <label
            key={option.value}
            className="sb2b__netterm-checkbox-option w2-flex w2-flex-nowrap w2-items-center w2-gap-[8px] w2-cursor-pointer"
          >
            <input
              type="checkbox"
              value={option.value}
              checked={checkedValues.includes(option.value)}
              onChange={(e) =>
                handleOptionChange(option.value, e.target.checked)
              }
              className="sb2b__netterm-checkbox-input !w2-flex w2-items-center w2-justify-center w2-flex-shrink-0 w2-relative !w2-h-[16px] !w2-w-[16px] w2-border-[1px] w2-border-solid w2-border-[#8f8f8f] w2-rounded-[3px] w2-appearance-none w2-transition-all w2-duration-[200ms] checked:w2-bg-[#303030] checked:w2-border-[#303030] checked:after:w2-content-['✓'] checked:after:w2-absolute checked:after:w2-text-[#fff] checked:after:w2-text-[10px] checked:after:w2-leading-none checked:after:w2-flex checked:after:w2-items-center checked:after:w2-justify-center focus-visible:!w2-outline-none !w2-m-0 !w2-cursor-pointer"
              required={isRequired}
            />

            <span className="sb2b__netterm-checkbox-label w2-text-[14px] w2-font-[450] w2-text-[#303030]">
              {option.label}
            </span>
          </label>
        ))}
      </div>

      <FormErrorMessage errorMessage={translatedErrorMessage} />
    </div>
  );
};

export default Checkbox;

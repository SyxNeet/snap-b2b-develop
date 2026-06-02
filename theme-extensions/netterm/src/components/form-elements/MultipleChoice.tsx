import React from "react";
import type { MultipleChoiceProps } from "../../types/form";
import FormLabel from "./components/FormLabel";
import FormDescription from "./components/FormDescription";
import FormErrorMessage from "./components/FormErrorMessage";
import { getFormFieldContainerClassesWithType } from "../../utils/form-utils";
import { getTranslatedText } from "../../utils/translation";

const MultipleChoice: React.FC<MultipleChoiceProps> = ({
  id,
  label,
  options,
  isRequired,
  columnWidth,
  description,
  errorMessage,
  selectedValue,
  onChange,
}) => {
  const translatedLabel = getTranslatedText('label', label || "", id);
  const translatedDescription = getTranslatedText('description', description || "", id);
  // Only translate error message if it's a real error, not a placeholder
  const translatedErrorMessage = errorMessage ? getTranslatedText('errorMessage', errorMessage, id) : "";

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

  return (
    <div
      className={getFormFieldContainerClassesWithType(
        "multiple-choice",
        columnWidth,
      )}
    >
      <FormLabel label={translatedLabel} isRequired={isRequired} />

      <FormDescription description={translatedDescription} />

      <div className="sb2b__netterm-multiple-choice-options w2-flex w2-flex-col w2-gap-[6px]">
        {translatedOptions.map((option) => (
          <label
            key={option.value}
            className="sb2b__netterm-multiple-choice-option w2-flex w2-flex-nowrap w2-items-center w2-gap-[8px] w2-cursor-pointer"
          >
            <input
              type="radio"
              name={translatedLabel}
              value={option.value}
              checked={selectedValue === option.value}
              onChange={(e) => onChange?.(e.target.value)}
              className="sb2b__netterm-multiple-choice-radio w2-flex w2-items-center w2-justify-center w2-flex-shrink-0 w2-relative !w2-h-[16px] !w2-w-[16px] focus-visible:!w2-outline-none w2-border-[1px] w2-border-solid w2-border-[#8f8f8f] w2-appearance-none w2-rounded-full checked:w2-bg-[#303030] checked:w2-border-[#303030] checked:after:w2-content-[''] checked:after:w2-absolute checked:after:w2-h-[8px] checked:after:w2-w-[8px] checked:after:w2-rounded-full checked:after:w2-bg-[#fff] w2-transition-all w2-duration-[200ms] !w2-cursor-pointer"
              required={isRequired}
            />

            <span className="sb2b__netterm-multiple-choice-label w2-text-[14px] w2-font-[450] w2-text-[#303030]">
              {option.label}
            </span>
          </label>
        ))}
      </div>

      <FormErrorMessage errorMessage={translatedErrorMessage} />
    </div>
  );
};

export default MultipleChoice;

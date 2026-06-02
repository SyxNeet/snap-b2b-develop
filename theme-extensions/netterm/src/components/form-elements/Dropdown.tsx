import React from "react";
import type { DropdownProps } from "../../types/form";
import DropdownIcon from "../icon/DropdownIcon";
import FormLabel from "./components/FormLabel";
import FormDescription from "./components/FormDescription";
import FormErrorMessage from "./components/FormErrorMessage";
import { getFormFieldContainerClassesWithType } from "../../utils/form-utils";
import { getTranslatedText } from "../../utils/translation";

const Dropdown: React.FC<DropdownProps> = ({
  id,
  label,
  options,
  isRequired,
  columnWidth,
  description,
  errorMessage,
  selectedValue,
  onChange,
  saveAs,
}) => {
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

  // Translate option labels (use field id for matching and prefer label fallback to value)
  const translatedOptions = options.map((option, index) => ({
    ...option,
    label: getTranslatedText(
      "label",
      option.label ?? option.value,
      id,
      true,
      index,
      saveAs,
    ),
  }));


  return (
    <div
      className={getFormFieldContainerClassesWithType("dropdown", columnWidth)}
    >
      <FormLabel label={translatedLabel} isRequired={isRequired} />

      <FormDescription description={translatedDescription} />

      <div className="sb2b__netterm-dropdown-container w2-relative">
        <select
          value={selectedValue}
          onChange={(e) => onChange?.(e.target.value)}
          className={`sb2b__netterm-dropdown-select w2-w-full w2-px-[12px] w2-py-[10px] w2-pr-[32px] w2-border w2-border-[#d1d5db] w2-rounded-[6px] w2-text-[14px] w2-text-[#111827] w2-bg-white focus:w2-outline-none focus:w2-ring-[2px] focus:w2-ring-[#3b82f6] focus:w2-ring-opacity-20 focus:w2-border-[#3b82f6] w2-transition-all w2-duration-[200ms] w2-appearance-none ${
            translatedErrorMessage
              ? "!w2-border-[#8e1f0b] focus:!w2-ring-[#8e1f0b4d]"
              : ""
          }`}
          required={isRequired}
        >
          {translatedOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <DropdownIcon className="sb2b__netterm-dropdown-icon w2-absolute !w2-w-[12px] !w2-h-[12px] w2-right-[12px] w2-top-[50%] w2-transform w2-translate-y-[-50%] w2-pointer-events-none" />
      </div>

      <FormErrorMessage errorMessage={translatedErrorMessage} />
    </div>
  );
};

export default Dropdown;

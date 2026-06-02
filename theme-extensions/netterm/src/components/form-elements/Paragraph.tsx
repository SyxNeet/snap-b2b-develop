import React from "react";
import type { ParagraphProps } from "../../types/form";
import FormLabel from "./components/FormLabel";
import FormDescription from "./components/FormDescription";
import FormErrorMessage from "./components/FormErrorMessage";
import { getFormFieldContainerClassesWithType } from "../../utils/form-utils";
import { getTranslatedText } from "../../utils/translation";

const Paragraph: React.FC<ParagraphProps> = ({
  id,
  label,
  multiline,
  isRequired,
  columnWidth,
  description,
  isHideLabel,
  placeholder,
  errorMessage,
  value,
  onChange,
}) => {
  const translatedLabel = getTranslatedText('label', label || "", id);
  const translatedDescription = getTranslatedText('description', description || "", id);
  const translatedPlaceholder = getTranslatedText('placeholder', placeholder || "", id);
  const translatedErrorMessage = getTranslatedText('errorMessage', errorMessage || "", id);

  return (
    <div
      className={getFormFieldContainerClassesWithType("paragraph", columnWidth)}
    >
      <FormLabel
        label={translatedLabel}
        isRequired={isRequired}
        isHideLabel={isHideLabel}
      />

      <FormDescription description={translatedDescription} />

      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={translatedPlaceholder}
          rows={multiline}
          className={`sb2b__netterm-paragraph-textarea w2-w-full w2-px-[12px] w2-py-[10px] w2-border w2-border-[#d1d5db] w2-rounded-[6px] w2-text-[14px] w2-text-[#111827] w2-bg-white focus:w2-outline-none focus:w2-ring-[2px] focus:w2-ring-[#3b82f6] focus:w2-ring-opacity-20 focus:w2-border-[#3b82f6] w2-resize-vertical w2-transition-all w2-duration-[200ms] ${
            translatedErrorMessage
              ? "!w2-border-[#8e1f0b] focus:!w2-ring-[#8e1f0b4d]"
              : ""
          }`}
          required={isRequired}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={translatedPlaceholder}
          className={`sb2b__netterm-paragraph-input w2-w-full w2-px-[12px] w2-py-[10px] w2-border w2-border-[#d1d5db] w2-rounded-[6px] w2-text-[14px] w2-text-[#111827] w2-bg-white focus:w2-outline-none focus:w2-ring-[2px] focus:w2-ring-[#3b82f6] focus:w2-ring-opacity-20 focus:w2-border-[#3b82f6] w2-transition-all w2-duration-[200ms] ${
            translatedErrorMessage ? "w2-border-[#8e1f0b] focus:!w2-ring-[#8e1f0b4d]" : ""
          }`}
          required={isRequired}
        />
      )}

      <FormErrorMessage errorMessage={translatedErrorMessage} />
    </div>
  );
};

export default Paragraph;

import React from "react";
import type { TermsAndConditionsProps } from "../../types/form";
import FormErrorMessage from "./components/FormErrorMessage";
import { getFormFieldContainerClassesWithType } from "../../utils/form-utils";
import { getTranslatedText } from "../../utils/translation";

const TermsAndConditions: React.FC<TermsAndConditionsProps> = ({
  id,
  label,
  isRequired,
  columnWidth,
  errorMessage,
  isCheckedByDefault,
  checked,
  onChange,
}) => {
  const translatedLabel = getTranslatedText('label', label || 'I have read and agree to the terms and conditions', id);

  return (
    <div
      className={getFormFieldContainerClassesWithType(
        "terms-and-conditions",
        columnWidth,
      )}
    >
      <div
        className="sb2b__netterm-terms-and-conditions-container w2-flex w2-items-center w2-gap-[8px] w2-cursor-pointer"
        onClick={() => onChange?.(!checked)}
      >
        <input
          type="checkbox"
          checked={checked}
          defaultChecked={isCheckedByDefault}
          onChange={(e) => onChange?.(e.target.checked)}
          className="sb2b__netterm-terms-and-conditions-checkbox !w2-flex w2-items-center w2-justify-center w2-flex-shrink-0 w2-relative !w2-h-[16px] !w2-w-[16px] w2-border-[1px] w2-border-solid w2-border-[#8f8f8f] w2-rounded-[3px] w2-appearance-none w2-transition-all w2-duration-[200ms] checked:w2-bg-[#303030] checked:w2-border-[#303030] checked:after:w2-content-['✓'] checked:after:w2-absolute checked:after:w2-text-[#fff] checked:after:w2-text-[10px] checked:after:w2-leading-none checked:after:w2-flex checked:after:w2-items-center checked:after:w2-justify-center focus-visible:!w2-outline-none !w2-m-0 !w2-cursor-pointer"
          required={isRequired}
        />

        <label
          className="sb2b__netterm-terms-and-conditions-label w2-text-[14px] w2-font-[450] w2-text-[#303030] w2-cursor-pointer"
          dangerouslySetInnerHTML={{
            __html: translatedLabel,
          }}
        />
      </div>

      <FormErrorMessage errorMessage={errorMessage} />
    </div>
  );
};

export default TermsAndConditions;

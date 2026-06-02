import React from "react";

interface FormLabelProps {
  label: string;
  isRequired?: boolean;
  isHideLabel?: boolean;
}

const FormLabel: React.FC<FormLabelProps> = ({
  label,
  isRequired,
  isHideLabel,
}) => {
  if (isHideLabel) return null;

  return (
    <label className="sb2b__netterm-form-label w2-block w2-text-[14px] w2-font-[550] w2-text-[#303030]">
      {label}

      {isRequired && (
        <span className="sb2b__netterm-form-label-required w2-text-[15px] w2-font-[450] w2-text-[#8e1f0b] w2-pl-[4px]">
          *
        </span>
      )}
    </label>
  );
};

export default FormLabel;

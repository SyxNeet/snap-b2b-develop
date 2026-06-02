import React from "react";
import ErrorIcon from "../../icon/ErrorIcon";

interface FormErrorMessageProps {
  errorMessage?: string;
}

const FormErrorMessage: React.FC<FormErrorMessageProps> = ({
  errorMessage,
}) => {
  if (!errorMessage) return null;

  return (
    <div className="sb2b__netterm-form-error-message w2-flex w2-items-start w2-gap-[4px]">
      <ErrorIcon className="sb2b__netterm-error-icon !w2-w-[20px] !w2-h-[20px] w2-flex-shrink-0 w2-aspect-square" />
      <small className="sb2b__netterm-form-error-text w2-text-[14px] w2-font-[450] w2-text-[#8e1f0b]">
        {errorMessage}
      </small>
    </div>
  );
};

export default FormErrorMessage;

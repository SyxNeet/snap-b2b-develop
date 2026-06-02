import React from "react";

interface FormDescriptionProps {
  description?: string;
}

const FormDescription: React.FC<FormDescriptionProps> = ({ description }) => {
  if (!description) return null;

  return (
    <span className="sb2b__netterm-form-description w2-text-[14px] w2-font-[450] w2-text-[#616161]">
      {description}
    </span>
  );
};

export default FormDescription;

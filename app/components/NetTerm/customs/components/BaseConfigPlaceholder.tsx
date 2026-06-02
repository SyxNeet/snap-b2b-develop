import React from "react";
import { TextField } from "@shopify/polaris";
import type { FormElement } from "../../types";

interface BaseConfigPlaceholderProps {
  selectedElement: FormElement;
  onUpdate: (element: FormElement) => void;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
}

const BaseConfigPlaceholder = ({
  selectedElement,
  onUpdate,
  isTranslationMode = false,
  currentLanguageData,
}: BaseConfigPlaceholderProps) => {
  // Use translated placeholder if available in translation mode
  const displayValue = isTranslationMode && currentLanguageData
    ? (currentLanguageData.formFields?.find((field: any) => field.id === selectedElement.id)?.placeholder || selectedElement.placeholder || "")
    : (selectedElement.placeholder || "");

  return (
    <TextField
      label={isTranslationMode && currentLanguageData?.uiLabels?.placeholderText ? currentLanguageData.uiLabels.placeholderText : "Placeholder text"}
      value={displayValue}
      onChange={(value) => onUpdate({ ...selectedElement, placeholder: value })}
      autoComplete="off"
      disabled={false} // Allow editing translated placeholders
    />
  );
};

export default BaseConfigPlaceholder;

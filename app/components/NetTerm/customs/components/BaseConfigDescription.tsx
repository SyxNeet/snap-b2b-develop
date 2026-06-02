import React from "react";
import { TextField } from "@shopify/polaris";
import type { FormElement } from "../../types";

interface BaseConfigDescriptionProps {
  selectedElement: FormElement;
  onUpdate: (element: FormElement) => void;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
}

const BaseConfigDescription = ({
  selectedElement,
  onUpdate,
  isTranslationMode = false,
  currentLanguageData,

}: BaseConfigDescriptionProps) => {

  // Use translated description if available in translation mode
  const displayValue = isTranslationMode && currentLanguageData
    ? (currentLanguageData.formFields?.find((field: any) => field.id === selectedElement.id)?.description || selectedElement.description || "")
    : (selectedElement.description || "");


  return (
    <TextField
      label={isTranslationMode && currentLanguageData?.uiLabels?.descriptionOptional ? currentLanguageData.uiLabels.descriptionOptional : "Description (Optional)"}
      value={displayValue}
      onChange={(value) => onUpdate({ ...selectedElement, description: value })}
      multiline={3}
      autoComplete="off"
      disabled={false} // Allow editing translated descriptions
    />
  );
};

export default BaseConfigDescription;

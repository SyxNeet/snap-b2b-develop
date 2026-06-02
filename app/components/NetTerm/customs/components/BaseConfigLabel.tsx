import { TextField } from "@shopify/polaris";

interface BaseConfigLabelProps {
  selectedElement: any;
  onUpdate: (element: any) => void;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
}

const BaseConfigLabel = ({
  selectedElement,
  onUpdate,
  isTranslationMode = false,
  currentLanguageData,
}: BaseConfigLabelProps) => {

  // Use translated label if available in translation mode
  const displayValue = isTranslationMode && currentLanguageData
    ? (currentLanguageData.formFields?.find((field: any) => field.id === selectedElement.id)?.label || selectedElement.label)
    : selectedElement.label;

  return (
    <TextField
      label={isTranslationMode && currentLanguageData?.uiLabels?.label ? currentLanguageData.uiLabels.label : "Label"}
      value={displayValue}
      onChange={(value) => onUpdate({ ...selectedElement, label: value })}
      autoComplete="off"
      disabled={false} // Allow editing translated labels
    />
  );
};

export default BaseConfigLabel;

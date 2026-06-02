import { TextField } from "@shopify/polaris";

interface BaseConfigErrorMessageProps {
  selectedElement: any;
  onUpdate: (element: any) => void;
  defaultValue?: string;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
}

const BaseConfigErrorMessage = ({
  selectedElement,
  onUpdate,
  defaultValue,
  isTranslationMode = false,
  currentLanguageData,
}: BaseConfigErrorMessageProps) => {
  // Use translated error message if available in translation mode
  const translatedField = currentLanguageData?.formFields?.find((field: any) => field.id === selectedElement.id);
  const displayErrorMessage = isTranslationMode && currentLanguageData
    ? (translatedField?.errorMessage || translatedField?.config?.errorMessage || selectedElement.errorMessage || defaultValue)
    : (selectedElement.errorMessage || defaultValue);

  return (
    <TextField
      label="Error message"
      value={displayErrorMessage}
      onChange={(value) =>
        onUpdate({ ...selectedElement, errorMessage: value })
      }
      autoComplete="off"
      disabled={false} // Allow editing translated error messages
    />
  );
};

export default BaseConfigErrorMessage;

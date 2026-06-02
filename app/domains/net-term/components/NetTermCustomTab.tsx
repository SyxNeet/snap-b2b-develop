import { Box, Text } from "@shopify/polaris";
import { useFormContext } from "react-hook-form";
import CheckboxConfig from "../../../components/NetTerm/customs/CheckboxConfig";
import DropdownConfig from "../../../components/NetTerm/customs/DropdownConfig";
import FileUploadConfig from "../../../components/NetTerm/customs/FileUploadConfig";
import FormTitleConfig from "../../../components/NetTerm/customs/FormTitleConfig";
import MultipleChoiceConfig from "../../../components/NetTerm/customs/MultipleChoiceConfig";
import ParagraphConfig from "../../../components/NetTerm/customs/ParagraphConfig";
import TermsAndConditionsConfig from "../../../components/NetTerm/customs/TermsAndConditionsConfig";
import TextResponseConfig from "../../../components/NetTerm/customs/TextResponseConfig";
import { type NetTermInput } from "../types";

interface NetTermCustomTabProps {
  selectedElement: any | null;
  onBack: () => void;
  onUpdate: (element: any) => void;
  formElements?: any[];
  isFormTitleSelected?: boolean;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
}

const NetTermCustomTab = ({
  selectedElement,
  onBack,
  onUpdate,
  formElements,
  isFormTitleSelected,
  isTranslationMode = false,
  currentLanguageData,
}: NetTermCustomTabProps) => {
  const { watch, setValue } = useFormContext<NetTermInput>();
  const formName = watch("formName");
  const formFields = watch("formFields");

  // Use translated form name if available
  const displayFormName =
    isTranslationMode && currentLanguageData?.formName
      ? currentLanguageData.formName
      : formName;

  // The onUpdate function already handles both default and translation modes correctly

  // If form title is selected, show FormTitleConfig
  if (isFormTitleSelected) {
    return (
      <Box paddingBlockStart="200" paddingInline="200">
        <FormTitleConfig
          formTitle={displayFormName || ""}
          onUpdate={onUpdate}
          onBack={onBack}
          currentLanguageData={currentLanguageData}
          isTranslationMode={isTranslationMode}
        />
      </Box>
    );
  }

  if (!selectedElement) {
    return (
      <Box paddingBlockStart="200" paddingInline="200">
        <Text as="p" variant="bodyMd" tone="subdued">
          Select a form element to configure its settings.
        </Text>
      </Box>
    );
  }


  const renderConfigElement = () => {
    const effectiveFormFields = isTranslationMode
      ? currentLanguageData?.formFields || []
      : formFields;


    switch (selectedElement.type) {
      case "textResponse":
        return (
          <TextResponseConfig
            selectedElement={selectedElement}
            onBack={onBack}
            onUpdate={onUpdate}
            isTranslationMode={isTranslationMode}
            currentLanguageData={currentLanguageData}
            formFields={effectiveFormFields}
          />
        );
      case "paragraph":
        return (
          <ParagraphConfig
            selectedElement={selectedElement}
            onBack={onBack}
            onUpdate={onUpdate}
            formElements={formElements || currentLanguageData?.formFields || []}
            isTranslationMode={isTranslationMode}
            currentLanguageData={currentLanguageData}
            formFields={effectiveFormFields}
          />
        );
      case "multipleChoice":
        return (
          <MultipleChoiceConfig
            selectedElement={selectedElement}
            onBack={onBack}
            onUpdate={onUpdate}
            isTranslationMode={isTranslationMode}
            currentLanguageData={currentLanguageData}
            formFields={effectiveFormFields}
          />
        );
      case "checkbox":
        return (
          <CheckboxConfig
            selectedElement={selectedElement}
            onBack={onBack}
            onUpdate={onUpdate}
            formFields={effectiveFormFields}
            isTranslationMode={isTranslationMode}
            currentLanguageData={currentLanguageData}
          />
        );
      case "termsAndConditions":
        return (
          <TermsAndConditionsConfig
            selectedElement={selectedElement}
            onBack={onBack}
            onUpdate={onUpdate}
            isTranslationMode={isTranslationMode}
            currentLanguageData={currentLanguageData}
          />
        );
      case "dropdown":
        return (
          <DropdownConfig
            selectedElement={selectedElement}
            onBack={onBack}
            onUpdate={onUpdate}
            isTranslationMode={isTranslationMode}
            currentLanguageData={currentLanguageData}
            formFields={effectiveFormFields}
          />
        );
      case "fileUpload":
        return (
          <FileUploadConfig
            selectedElement={selectedElement}
            onBack={onBack}
            onUpdate={onUpdate}
            isTranslationMode={isTranslationMode}
            currentLanguageData={currentLanguageData}
            formFields={effectiveFormFields}
          />
        );
      default:
        return (
          <Box padding="400">
            <Text as="p" variant="bodyMd" tone="subdued">
              Unknown element type: {selectedElement.type}
            </Text>
          </Box>
        );
    }
  };

  return (
    <Box paddingBlockStart="200" paddingInline="200">
      {renderConfigElement()}
    </Box>
  );
};

export default NetTermCustomTab;

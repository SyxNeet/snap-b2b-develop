import { Bleed, BlockStack, Checkbox, Divider } from "@shopify/polaris";
import BaseConfigColumnWidth from "./components/BaseConfigColumnWidth";
import BaseConfigDescription from "./components/BaseConfigDescription";
import BaseConfigHeader from "./components/BaseConfigHeader";
import BaseConfigHideLabelToggle from "./components/BaseConfigHideLabelToggle";
import BaseConfigLabel from "./components/BaseConfigLabel";
import BaseConfigRequiredToggle from "./components/BaseConfigRequiredToggle";

interface FileUploadConfigProps {
  selectedElement: any;
  onUpdate: (element: any) => void;
  onBack: () => void;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
  formFields?: any[];
}

const FileUploadConfig = ({
  selectedElement,
  onUpdate,
  onBack,
  isTranslationMode = false,
  currentLanguageData,
  formFields,
}: FileUploadConfigProps) => {
  const formField = formFields?.find((field: any) => field.id === selectedElement.id) || selectedElement;
  return (
    <BlockStack gap="400">
      <BaseConfigHeader title="File upload" onBack={onBack} />

      <BaseConfigLabel
        selectedElement={formField}
        onUpdate={onUpdate}
        isTranslationMode={isTranslationMode}
        currentLanguageData={currentLanguageData}
      />

      <Checkbox
        label="Allow multiple files"
        checked={formField.isAllowMultiple ?? false}
        onChange={() =>
          onUpdate({
            ...formField,
            isAllowMultiple: !formField.isAllowMultiple,
          })
        }
      />

      <BaseConfigDescription
        selectedElement={formField}
        onUpdate={onUpdate}
        isTranslationMode={isTranslationMode}
        currentLanguageData={currentLanguageData}
      />

      <BaseConfigColumnWidth
        selectedElement={formField}
        onUpdate={onUpdate}
        isTranslationMode={isTranslationMode}
        currentLanguageData={currentLanguageData}
      />

      <Bleed marginInline="400">
        <Divider />
      </Bleed>

      <BaseConfigRequiredToggle
        selectedElement={formField}
        onUpdate={onUpdate}
        isTranslationMode={isTranslationMode}
        currentLanguageData={currentLanguageData}
      />

      <BaseConfigHideLabelToggle
        selectedElement={formField}
        onUpdate={onUpdate}
        isTranslationMode={isTranslationMode}
        currentLanguageData={currentLanguageData}
      />
    </BlockStack>
  );
};

export default FileUploadConfig;

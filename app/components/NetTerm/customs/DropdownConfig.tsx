import { Bleed, BlockStack, Divider } from "@shopify/polaris";
import BaseConfigColumnWidth from "./components/BaseConfigColumnWidth";
import BaseConfigDescription from "./components/BaseConfigDescription";
import BaseConfigHeader from "./components/BaseConfigHeader";
import BaseConfigLabel from "./components/BaseConfigLabel";
import BaseConfigOptionValue from "./components/BaseConfigOptionValue";

interface DropdownConfigProps {
  selectedElement: any;
  onBack: () => void;
  onUpdate: (element: any) => void;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
  formFields?: any[];
}

const DropdownConfig = ({
  selectedElement,
  onBack,
  onUpdate,
  isTranslationMode = false,
  currentLanguageData,
  formFields,
}: DropdownConfigProps) => {
  const formField = formFields?.find((field: any) => field.id === selectedElement.id) || selectedElement;
  return (
    <BlockStack gap="400">
      <BaseConfigHeader title="Dropdown" onBack={onBack} />

      <BaseConfigLabel
        selectedElement={formField}
        onUpdate={onUpdate}
        isTranslationMode={isTranslationMode}
        currentLanguageData={currentLanguageData}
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

      <BaseConfigOptionValue
        selectedElement={formField}
        onUpdate={onUpdate}
        isToggle={false}
        title="Option value"
        addButtonText="Add option value"
        isTranslationMode={isTranslationMode}
        currentLanguageData={currentLanguageData}
      />
    </BlockStack>
  );
};

export default DropdownConfig;

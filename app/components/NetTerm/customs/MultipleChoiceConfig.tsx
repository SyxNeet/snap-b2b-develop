import { Bleed, BlockStack, Divider } from "@shopify/polaris";
import BaseConfigColumnWidth from "./components/BaseConfigColumnWidth";
import BaseConfigDescription from "./components/BaseConfigDescription";
import BaseConfigErrorMessage from "./components/BaseConfigErrorMessage";
import BaseConfigHeader from "./components/BaseConfigHeader";
import BaseConfigLabel from "./components/BaseConfigLabel";
import BaseConfigOptionValue from "./components/BaseConfigOptionValue";
import BaseConfigRequiredToggle from "./components/BaseConfigRequiredToggle";
import BaseConfigHideLabelToggle from "./components/BaseConfigHideLabelToggle";

interface MultipleChoiceConfigProps {
  selectedElement: any;
  onUpdate: (element: any) => void;
  onBack: () => void;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
  formFields?: any[];
}

const MultipleChoiceConfig = ({
  selectedElement,
  onUpdate,
  onBack,
  isTranslationMode = false,
  currentLanguageData,
  formFields,
}: MultipleChoiceConfigProps) => {
  const formField = formFields?.find((field: any) => field.id === selectedElement.id) || selectedElement;
  return (

    <BlockStack gap="400">
      <BaseConfigHeader title="Multiple choice" onBack={onBack} />

      <BaseConfigLabel selectedElement={selectedElement} onUpdate={onUpdate} isTranslationMode={isTranslationMode} currentLanguageData={currentLanguageData} />

      <BaseConfigDescription
        selectedElement={formField}
        onUpdate={onUpdate}
        isTranslationMode={isTranslationMode}
        currentLanguageData={currentLanguageData}
      />

      <BaseConfigErrorMessage
        selectedElement={formField}
        onUpdate={onUpdate}
        isTranslationMode={isTranslationMode}
        currentLanguageData={currentLanguageData}
      />

      <BaseConfigColumnWidth
        selectedElement={formField}
        onUpdate={onUpdate}
        isTranslationMode={isTranslationMode}
      />

      <Bleed marginInline="400">
        <Divider />
      </Bleed>

      <BaseConfigOptionValue
        selectedElement={formField}
        onUpdate={onUpdate}
        isToggle={true}
        title="Option values"
        addButtonText="Add option value"
        isTranslationMode={isTranslationMode}
        currentLanguageData={currentLanguageData}
      />

      <Bleed marginInline="400">
        <Divider />
      </Bleed>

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

export default MultipleChoiceConfig;

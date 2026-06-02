import { Bleed, BlockStack, Divider } from "@shopify/polaris";
import BaseConfigColumnWidth from "./components/BaseConfigColumnWidth";
import BaseConfigDescription from "./components/BaseConfigDescription";
import BaseConfigHeader from "./components/BaseConfigHeader";
import BaseConfigHideLabelToggle from "./components/BaseConfigHideLabelToggle";
import BaseConfigLabel from "./components/BaseConfigLabel";
import BaseConfigPlaceholder from "./components/BaseConfigPlaceholder";
import BaseConfigRequiredToggle from "./components/BaseConfigRequiredToggle";
import BaseConfigSaveAs from "./components/BaseConfigSaveAs";

interface TextResponseConfigProps {
  selectedElement: any;
  onBack: () => void;
  onUpdate: (element: any) => void;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
  formFields?: any[];
}

const TextResponseConfig = ({
  selectedElement,
  onBack,
  onUpdate,
  isTranslationMode = false,
  currentLanguageData,
  formFields,
}: TextResponseConfigProps) => {
  const formField = formFields?.find((field: any) => field.id === selectedElement.id) || selectedElement;
  return (
    <BlockStack gap="400">
      <BaseConfigHeader title="Text response" onBack={onBack} />

      <BaseConfigLabel
        selectedElement={formField}
        onUpdate={onUpdate}
        isTranslationMode={isTranslationMode}
        currentLanguageData={currentLanguageData}
      />

      <BaseConfigPlaceholder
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

      <BaseConfigSaveAs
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

export default TextResponseConfig;

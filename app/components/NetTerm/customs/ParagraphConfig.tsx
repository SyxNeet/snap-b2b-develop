import { Bleed, BlockStack, Divider, TextField } from "@shopify/polaris";
import type { FormElement } from "../types";
import BaseConfigColumnWidth from "./components/BaseConfigColumnWidth";
import BaseConfigDescription from "./components/BaseConfigDescription";
import BaseConfigHeader from "./components/BaseConfigHeader";
import BaseConfigLabel from "./components/BaseConfigLabel";
import BaseConfigPlaceholder from "./components/BaseConfigPlaceholder";
import BaseConfigSaveAs from "./components/BaseConfigSaveAs";
import BaseConfigHideLabelToggle from "./components/BaseConfigHideLabelToggle";
import BaseConfigRequiredToggle from "./components/BaseConfigRequiredToggle";

interface ParagraphConfigProps {
  selectedElement: FormElement;
  onBack: () => void;
  onUpdate: (element: FormElement) => void;
  formElements?: FormElement[];
  isTranslationMode?: boolean;
  currentLanguageData?: any;
  formFields?: any[];
}

const ParagraphConfig = ({
  selectedElement,
  onBack,
  onUpdate,
  formElements = [],
  isTranslationMode = false,
  currentLanguageData,
  formFields,
}: ParagraphConfigProps) => {
  const formField = formFields?.find((field: any) => field.id === selectedElement.id) || selectedElement;
  return (
    <BlockStack gap="400">
      <BaseConfigHeader title="Paragraph" onBack={onBack} />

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

      <TextField
        label="Multiline"
        type="number"
        value={formField.multiline?.toString() || "4"}
        onChange={(value) =>
          onUpdate({
            ...formField,
            multiline: parseInt(value) || 4,
          })
        }
        autoComplete="off"
        disabled={isTranslationMode}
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

export default ParagraphConfig;

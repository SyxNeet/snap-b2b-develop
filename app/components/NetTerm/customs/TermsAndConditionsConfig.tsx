import {
  Bleed,
  BlockStack,
  Divider,
  InlineStack,
  Text,
} from "@shopify/polaris";
import { Knob } from "../../common/Knob/Knob";
import { RichTextEditor } from "../../common/RichTextEditor/RichTextEditor.client";
import BaseConfigColumnWidth from "./components/BaseConfigColumnWidth";
import BaseConfigErrorMessage from "./components/BaseConfigErrorMessage";
import BaseConfigHeader from "./components/BaseConfigHeader";
import BaseConfigRequiredToggle from "./components/BaseConfigRequiredToggle";

interface TermsAndConditionsConfigProps {
  selectedElement: any;
  onUpdate: (element: any) => void;
  onBack: () => void;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
}

const TermsAndConditionsConfig = ({
  selectedElement,
  onUpdate,
  onBack,
  isTranslationMode = false,
  currentLanguageData,
}: TermsAndConditionsConfigProps) => {
  return (
    <BlockStack gap="400">
      <BaseConfigHeader title="Terms and conditions" onBack={onBack} />

      <RichTextEditor
        label="Checkbox label"
        value={selectedElement.label || ""}
        onChange={(value: string) =>
          onUpdate({
            ...selectedElement,
            label: value,
          })
        }
        placeholder="Enter checkbox label..."
        modules={{
          toolbar: [["bold", "italic", "underline"], ["link"], ["clean"]],
        }}
      />

      <BaseConfigErrorMessage
        selectedElement={selectedElement}
        onUpdate={onUpdate}
        defaultValue="You must choose at least one option"
        isTranslationMode={isTranslationMode}
        currentLanguageData={currentLanguageData}
      />

      <BaseConfigColumnWidth
        selectedElement={selectedElement}
        onUpdate={onUpdate}
        isTranslationMode={isTranslationMode}
        currentLanguageData={currentLanguageData}
      />

      <Bleed marginInline="400">
        <Divider />
      </Bleed>

      <InlineStack gap="200" align="space-between" blockAlign="center">
        <Text as="h4" variant="bodyMd">
          Checked by default
        </Text>

        <Knob
          ariaLabel="Checked by default"
          selected={selectedElement.isCheckedByDefault || false}
          onClick={() =>
            onUpdate({
              ...selectedElement,
              isCheckedByDefault: !selectedElement.isCheckedByDefault,
            })
          }
        />
      </InlineStack>

      <BaseConfigRequiredToggle
        selectedElement={selectedElement}
        onUpdate={onUpdate}
        isTranslationMode={isTranslationMode}
        currentLanguageData={currentLanguageData}
      />
    </BlockStack>
  );
};

export default TermsAndConditionsConfig;

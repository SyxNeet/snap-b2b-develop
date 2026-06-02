import { InlineStack, Text } from "@shopify/polaris";
import { Knob } from "../../../common/Knob/Knob";

interface BaseConfigRequiredToggleProps {
  selectedElement: any;
  onUpdate: (element: any) => void;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
}

const BaseConfigRequiredToggle = ({
  selectedElement,
  onUpdate,
  isTranslationMode = false,
  currentLanguageData,
}: BaseConfigRequiredToggleProps) => {
  return (
    <InlineStack gap="200" align="space-between" blockAlign="center">
      <Text as="span" variant="bodyMd">
        {isTranslationMode && currentLanguageData?.uiLabels?.required ? currentLanguageData.uiLabels.required : "Required"}
      </Text>

      <Knob
        ariaLabel="Knob Required"
        selected={selectedElement.isRequired}
        onClick={() =>
          onUpdate({
            ...selectedElement,
            isRequired: !selectedElement.isRequired,
          })
        }
        disabled={isTranslationMode} // Disable required toggle in translation mode
      />
    </InlineStack>
  );
};

export default BaseConfigRequiredToggle;

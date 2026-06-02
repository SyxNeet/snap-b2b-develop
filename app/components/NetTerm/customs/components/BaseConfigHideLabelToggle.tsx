import { InlineStack, Text } from "@shopify/polaris";
import { Knob } from "../../../common/Knob/Knob";

interface BaseConfigHideLabelToggleProps {
  selectedElement: any;
  onUpdate: (element: any) => void;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
}

const BaseConfigHideLabelToggle = ({
  selectedElement,
  onUpdate,
  isTranslationMode = false,
  currentLanguageData,
}: BaseConfigHideLabelToggleProps) => {
  return (
    <InlineStack gap="200" align="space-between" blockAlign="center">
      <Text as="span" variant="bodyMd">
        {isTranslationMode && currentLanguageData?.uiLabels?.hideLabel ? currentLanguageData.uiLabels.hideLabel : "Hide label"}
      </Text>

      <Knob
        ariaLabel="Knob Hide Label"
        selected={selectedElement.isHideLabel}
        onClick={() =>
          onUpdate({
            ...selectedElement,
            isHideLabel: !selectedElement.isHideLabel,
          })
        }
        disabled={isTranslationMode} // Disable hide label toggle in translation mode
      />
    </InlineStack>
  );
};

export default BaseConfigHideLabelToggle;

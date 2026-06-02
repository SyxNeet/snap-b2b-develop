import { Select } from "@shopify/polaris";

interface BaseConfigColumnWidthProps {
  selectedElement: any;
  onUpdate: (element: any) => void;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
}

const BaseConfigColumnWidth = ({
  selectedElement,
  onUpdate,
  isTranslationMode = false,
  currentLanguageData,
}: BaseConfigColumnWidthProps) => {
  const columnWidthOptions = [
    { label: isTranslationMode && currentLanguageData?.uiLabels?.thirtyThreePercent ? currentLanguageData.uiLabels.thirtyThreePercent : "33%", value: "33" },
    { label: isTranslationMode && currentLanguageData?.uiLabels?.fiftyPercent ? currentLanguageData.uiLabels.fiftyPercent : "50%", value: "50" },
    { label: isTranslationMode && currentLanguageData?.uiLabels?.oneHundredPercent ? currentLanguageData.uiLabels.oneHundredPercent : "100%", value: "100" },
  ];

  return (
    <Select
      label={isTranslationMode && currentLanguageData?.uiLabels?.columnWidth ? currentLanguageData.uiLabels.columnWidth : "Column width"}
      options={columnWidthOptions}
      value={selectedElement.columnWidth}
      onChange={(value) => onUpdate({ ...selectedElement, columnWidth: value })}
      disabled={isTranslationMode} // Disable column width in translation mode
    />
  );
};

export default BaseConfigColumnWidth;

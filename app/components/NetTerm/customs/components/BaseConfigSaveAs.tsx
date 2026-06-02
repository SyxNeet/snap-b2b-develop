import { Select } from "@shopify/polaris";
import { useFormContext } from "react-hook-form";
import { type NetTermInput } from "~/domains/net-term/types";

interface BaseConfigSaveAsProps {
  selectedElement: any;
  onUpdate: (element: any) => void;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
}

const BaseConfigSaveAs = ({
  selectedElement,
  onUpdate,
  isTranslationMode = false,
  currentLanguageData,
}: BaseConfigSaveAsProps) => {

  const { watch } = useFormContext<NetTermInput>();
  const formFields = watch("formFields");
  // Get all used saveAs values from other elements
  const usedSaveAsValues = formFields
    .filter((element) => element.id !== selectedElement.id) // Exclude current element
    .map((element) => (element as any).saveAs);

  // Define special types that can only be used once
  const specialTypes = [
    "FIRST_NAME",
    "LAST_NAME",
    "ADDRESS",
    "EMAIL",
    "COUNTRY",
    "POSTAL_CODE",
  ];

  const saveAsOptions = [
    { label: isTranslationMode && currentLanguageData?.uiLabels?.firstName ? currentLanguageData.uiLabels.firstName : "First name", value: "FIRST_NAME" },
    { label: isTranslationMode && currentLanguageData?.uiLabels?.lastName ? currentLanguageData.uiLabels.lastName : "Last name", value: "LAST_NAME" },
    { label: isTranslationMode && currentLanguageData?.uiLabels?.company ? currentLanguageData.uiLabels.company : "Company", value: "COMPANY" },
    { label: isTranslationMode && currentLanguageData?.uiLabels?.email ? currentLanguageData.uiLabels.email : "Email", value: "EMAIL" },
    { label: isTranslationMode && currentLanguageData?.uiLabels?.phone ? currentLanguageData.uiLabels.phone : "Phone", value: "PHONE" },
    { label: isTranslationMode && currentLanguageData?.uiLabels?.address ? currentLanguageData.uiLabels.address : "Address", value: "ADDRESS" },
    { label: isTranslationMode && currentLanguageData?.uiLabels?.state ? currentLanguageData.uiLabels.state : "State", value: "STATE" },
    { label: isTranslationMode && currentLanguageData?.uiLabels?.country ? currentLanguageData.uiLabels.country : "Country", value: "COUNTRY" },
    { label: isTranslationMode && currentLanguageData?.uiLabels?.city ? currentLanguageData.uiLabels.city : "City", value: "CITY" },
    { label: isTranslationMode && currentLanguageData?.uiLabels?.postalCode ? currentLanguageData.uiLabels.postalCode : "Postal code", value: "POSTAL_CODE" },
    { label: isTranslationMode && currentLanguageData?.uiLabels?.notes ? currentLanguageData.uiLabels.notes : "Notes", value: "NOTES" },
  ].map((option) => ({
    ...option,
    disabled:
      usedSaveAsValues.includes(option.value) &&
      option.value !== "NOTES" &&
      (specialTypes.includes(option.value) ||
        formFields.some(
          (el) =>
            el.id !== selectedElement.id && (el as any).saveAs === option.value,
        )),
  }));

  return (
    <Select
      label={isTranslationMode && currentLanguageData?.uiLabels?.saveAs ? currentLanguageData.uiLabels.saveAs : "Save as"}
      options={saveAsOptions}
      value={selectedElement.saveAs || "notes"}
      onChange={(value) => onUpdate({ ...selectedElement, saveAs: value })}
      helpText={isTranslationMode && currentLanguageData?.uiLabels?.saveAsHelpText ? currentLanguageData.uiLabels.saveAsHelpText : "Choose to save in which field of Shopify customer profile"}
      disabled={isTranslationMode} // Disable save as field only in translation mode
    />
  );
};

export default BaseConfigSaveAs;

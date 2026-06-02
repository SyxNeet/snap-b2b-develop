import React from "react";
import TextInput from "./inputs/TextInput";
import DropdownInput from "./inputs/DropdownInput";
import ParagraphInput from "./inputs/ParagraphInput";
import MultipleChoiceInput from "./inputs/MultipleChoiceInput";
import CheckboxInput from "./inputs/CheckboxInput";
import TermAndConditionInput from "./inputs/TermAndConditionInput";
// import FileUpload from "./inputs/FileUpload";
import type { AppearanceSettings, AssetUrls, Question, QuestionConfig } from "../types";
import FileUpload from "./inputs/FileUpload";

interface FormFieldProps {
  question: Question;
  value: any;
  error?: string;
  isVisible: boolean;
  getInputType: (validateType?: QuestionConfig["validate"], saveAs?: QuestionConfig["saveAs"]) => string;
  onChange: (id: number, value: any) => void;
  assetUrls?: AssetUrls;
  countryValue?: string;
  appearanceSettings?: AppearanceSettings;
  currentLanguage?: string;
  formId?: string;
}

const FormField: React.FC<FormFieldProps> = ({
  question,
  value,
  error,
  isVisible,
  getInputType,
  onChange,
  assetUrls,
  countryValue = "",
  appearanceSettings,
  currentLanguage,
  formId,
}) => {
  if (!isVisible) return null;
  const { id, type, config } = question;
  const handleChange = (newValue: any) => onChange(id, newValue);
  const columnWidth = config?.columnWidth ?? "100";
  const widthClass =
    columnWidth === "33" ? "sb2b__col-33" : columnWidth === "50" ? "sb2b__col-50" : "sb2b__col-100";

  const renderField = () => {
    switch (type) {
      case "textResponse":
        return (
          <TextInput
            id={id}
            config={config}
            value={value}
            error={error}
            getInputType={getInputType}
            onChange={handleChange}
            assetUrls={assetUrls}
            appearanceSettings={appearanceSettings}
            currentLanguage={currentLanguage}
            formId={formId}
          />
        );
      case "dropdown":
        return (
          <DropdownInput
            id={id}
            config={config}
            value={value}
            error={error}
            onChange={handleChange}
            assetUrls={assetUrls}
            countryValue={countryValue}
            appearanceSettings={appearanceSettings}
            currentLanguage={currentLanguage}
            formId={formId}
          />
        );
      case "paragraph":
        return (
          <ParagraphInput
            id={id}
            config={config}
            value={value}
            error={error}
            onChange={handleChange}
            assetUrls={assetUrls}
            appearanceSettings={appearanceSettings}
            currentLanguage={currentLanguage}
            formId={formId}
          />
        );
      case "multipleChoice":
        return (
          <MultipleChoiceInput
            id={id}
            config={config}
            value={value}
            error={error}
            onChange={handleChange}
            assetUrls={assetUrls}
            appearanceSettings={appearanceSettings}
            currentLanguage={currentLanguage}
            formId={formId}
          />
        );
      case "checkbox":
        return (
          <CheckboxInput
            id={id}
            config={config}
            value={value}
            error={error}
            onChange={handleChange}
            assetUrls={assetUrls}
            appearanceSettings={appearanceSettings}
            currentLanguage={currentLanguage}
            formId={formId}
          />
        );
      case "termAndCondition":
        return (
          <TermAndConditionInput
            id={id}
            config={config}
            value={value}
            error={error}
            onChange={handleChange}
            assetUrls={assetUrls}
            appearanceSettings={appearanceSettings}
            currentLanguage={currentLanguage}
            formId={formId}
          />
        );
      case "fileUpload":
        return (
          <FileUpload
            id={id}
            config={config as any}
            files={Array.isArray(value) ? value : []}
            error={error}
            onChange={handleChange}
            appearanceSettings={appearanceSettings}
            getFontWeightValue={getFontWeightValue}
            currentLanguage={currentLanguage}
            formId={formId}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className={`sb2b__block--form-field ${widthClass}`} data-question-id={id} data-question-type={type}>
      {renderField()}
    </div>
  );
};

export default FormField;

export const getFontWeightValue = (weight?: "regular" | "medium" | "bold"): string => {
  switch (weight) {
    case "regular":
      return "450";
    case "medium":
      return "550";
    case "bold":
      return "650";
    default:
      return "450";
  }
};



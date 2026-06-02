import React from "react";
import type { AppearanceSettings, AssetUrls, QuestionConfig } from "../../types";

interface TermAndConditionInputProps {
  id: number;
  config?: QuestionConfig;
  value: boolean;
  error?: string;
  onChange: (value: boolean) => void;
  assetUrls?: AssetUrls;
  appearanceSettings?: AppearanceSettings;
  currentLanguage?: string;
  formId?: string;
}

// Translation helper function - aligned with DropdownInput
const getTranslatedField = (
  questionId: number,
  fieldType: 'label' | 'description' | 'placeholder' | 'errorMessage' | 'options',
  currentLanguage?: string,
  formId?: string
): string | string[] => {
  if (!currentLanguage || currentLanguage === 'Default') {
    return fieldType === 'options' ? [] : '';
  }

  const fullTranslationData = (window as any).sb2bGlData?.translationData;
  if (!fullTranslationData) {
    return fieldType === 'options' ? [] : '';
  }

  const formTranslationKey = formId ? `${formId}_registration_form` : null;
  const formTranslations = formTranslationKey ? fullTranslationData[formTranslationKey] : null;

  if (!formTranslations || !formTranslations.translations || !formTranslations.translations[currentLanguage]) {
    return fieldType === 'options' ? [] : '';
  }

  try {
    const languageTranslations = formTranslations.translations[currentLanguage];
    if (languageTranslations.questions) {
      const questions = languageTranslations.questions;
      const foundQuestion = questions.find((q: any) => q.id === questionId);

      if (foundQuestion && foundQuestion.config) {
        const config = foundQuestion.config;

        if (fieldType === 'options' && config.options) {
          return config.options.map((option: any) => option.value || option);
        }

        const translatedValue = config[fieldType];
        if (translatedValue) {
          return translatedValue;
        }
      }
    }

    return fieldType === 'options' ? [] : '';
  } catch (error) {
    console.error('Error getting translated field:', error);
    return fieldType === 'options' ? [] : '';
  }
};

const TermAndConditionInput: React.FC<TermAndConditionInputProps> = ({ id, config, value, error, onChange, assetUrls, appearanceSettings, currentLanguage, formId }) => {
  const handleCheckboxChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    onChange(e.target.checked);
  };

  return (
    <div className="sb2b__block-input d-flex f-direction-col">
      <div className="d-flex alt-center">
        <input className="sb2b__input-radio c-pointer" type="checkbox" checked={value || false} onChange={handleCheckboxChange} id={String(id)} name={String(id)} />
        <label
          className="sb2b__input-label sb2b__term_and_condition_label sb2b__input-label-medium c-pointer"
          htmlFor={String(id)}
          style={{ color: appearanceSettings?.labelColor || "#333333", fontSize: `${appearanceSettings?.fontSize || "16"}px` }}
          dangerouslySetInnerHTML={{ __html: String((getTranslatedField(id, 'label', currentLanguage, formId) as string) || config?.label || "") }}
        />
      </div>

      {config?.description && (
        <p className="sb2b__input-description" style={{ fontSize: `${appearanceSettings?.fontSize || "16"}px` }}>
          {getTranslatedField(id, 'description', currentLanguage, formId) || config.description}
        </p>
      )}

      {error && (
        <div className="d-flex alt-center" style={{ gap: "4px" }}>
          <img className="d-flex sb2b__error-icon" src={assetUrls?.errorIcon || "/assets/error-icon.svg"} width="20px" height="20px" alt="Error icon" />
          <small className="sb2b__input-error">{(getTranslatedField(id, 'errorMessage', currentLanguage, formId) as string) || error}</small>
        </div>
      )}
    </div>
  );
};

export default TermAndConditionInput;



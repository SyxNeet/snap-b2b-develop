import React from "react";
import type { AppearanceSettings, AssetUrls, QuestionConfig } from "../../types";

interface MultipleChoiceInputProps {
  id: number;
  config?: QuestionConfig;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  assetUrls?: AssetUrls;
  appearanceSettings?: AppearanceSettings;
  currentLanguage?: string;
  formId?: string;
}

// Translation helper function - NEW APPROACH
const getTranslatedField = (
  questionId: number,
  fieldType: 'label' | 'description' | 'errorMessage' | 'options',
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

  // Find translation for current form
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

// Legacy function for backward compatibility
const getTranslatedText = (
  text: string,
  currentLanguage?: string,
  questionId?: number,
  formId?: string
): string => {
  if (!questionId) return text;

  // For labels, try to get translated label directly
  const translatedLabel = getTranslatedField(questionId, 'label', currentLanguage, formId);
  if (translatedLabel) {
    return translatedLabel;
  }

  // Fallback to original text
  return text;
};

const MultipleChoiceInput: React.FC<MultipleChoiceInputProps> = ({ id, config, value, error, onChange, assetUrls, appearanceSettings, currentLanguage, formId }) => {
  const handleRadioChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    onChange(e.target.value);
  };

  return (
    <div className="sb2b__block-input d-flex f-direction-col">
      {!config?.hideLabel && (
        <div className="sb2b__input-label d-flex">
          <label className="sb2b__label" style={{ color: appearanceSettings?.labelColor || "#303030", fontSize: `${appearanceSettings?.fontSize || 14}px` }}>
            {getTranslatedField(id, 'label', currentLanguage, formId) || config?.label}
          </label>
          {config?.required && <span className="sb2b__label-required">*</span>}
        </div>
      )}

      {config?.description && (
        <p className="sb2b__input-description" style={{ fontSize: `${appearanceSettings?.fontSize || 14}px` }}>
          {getTranslatedField(id, 'description', currentLanguage, formId) || config.description}
        </p>
      )}

      {config?.options?.map((option, index) => (
        <div key={index} className="d-flex alt-center">
          <input
            className="sb2b__input-radio c-pointer"
            id={`${id}_${index}`}
            name={String(id)}
            type="radio"
            value={option.value}
            checked={value === option.value}
            onChange={handleRadioChange}
          />
          <label className="sb2b__input-label c-pointer" htmlFor={`${id}_${index}`} style={{ color: appearanceSettings?.labelColor || "#303030", fontSize: `${appearanceSettings?.fontSize || 14}px`, fontWeight: 450 }}>
            {(() => {
              const translatedOptions = getTranslatedField(id, 'options', currentLanguage, formId) as string[];
              return translatedOptions[index] || option.value;
            })()}
          </label>
        </div>
      ))}

      {error && (
        <div className="d-flex alt-center" style={{ gap: "4px" }}>
          <img className="d-flex sb2b__error-icon" src={assetUrls?.errorIcon || "/assets/error-icon.svg"} width="20px" height="20px" alt="Error icon" />
          <small className="sb2b__input-error">{getTranslatedField(id, 'errorMessage', currentLanguage, formId) || error}</small>
        </div>
      )}
    </div>
  );
};

export default MultipleChoiceInput;



import React from "react";
import type { AppearanceSettings, AssetUrls, QuestionConfig } from "../../types";

interface CheckboxInputProps {
  id: number;
  config?: QuestionConfig;
  value: string[];
  error?: string;
  onChange: (value: string[]) => void;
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

const CheckboxInput: React.FC<CheckboxInputProps> = ({ id, config, value, error, onChange, assetUrls, appearanceSettings, currentLanguage, formId }) => {
  const handleCheckboxChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    const checkedValue = e.target.value;
    const isChecked = e.target.checked;
    let newValue: string[];
    if (isChecked) {
      newValue = Array.isArray(value) ? [...value, checkedValue] : [checkedValue];
    } else {
      newValue = Array.isArray(value) ? value.filter((v) => v !== checkedValue) : [];
    }
    onChange(newValue);
  };

  return (
    <div className="sb2b__block-input d-flex f-direction-col">
      {!config?.hideLabel && (
        <div className="sb2b__input-label d-flex">
          <label className="sb2b__label" style={{ color: appearanceSettings?.labelColor || "#303030", fontSize: `${appearanceSettings?.fontSize || "14"}px` }}>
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

      {config?.options?.map((option, index) => {
        const translatedOptions = getTranslatedField(id, 'options', currentLanguage, formId) as string[];
        const optionValue = option.value;
        const translatedValue = translatedOptions[index] || optionValue;
        return (
          <div key={index} className="d-flex alt-center">
            <input
              className="sb2b__input-checkbox c-pointer"
              id={`${id}_${index}`}
              name={String(id)}
              type="checkbox"
              value={optionValue}
              checked={Array.isArray(value) && value.includes(optionValue)}
              onChange={handleCheckboxChange}
            />
            <label className="sb2b__input-label c-pointer" htmlFor={`${id}_${index}`} style={{ color: appearanceSettings?.labelColor || "#303030", fontSize: `${appearanceSettings?.fontSize || 14}px`, fontWeight: 450 }}>
              {translatedValue}
            </label>
          </div>
        );
      })}

      {error && Array.isArray(value) && value.length === 0 && (
        <div className="d-flex alt-center" style={{ gap: "4px" }}>
          <img className="d-flex sb2b__error-icon" src={assetUrls?.errorIcon || "/assets/error-icon.svg"} width="20px" height="20px" alt="Error icon" />
          <small className="sb2b__input-error">{(getTranslatedField(id, 'errorMessage', currentLanguage, formId) as string) || error}</small>
        </div>
      )}
    </div>
  );
};

export default CheckboxInput;



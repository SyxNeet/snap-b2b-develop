import React, { useState } from "react";
import type { AppearanceSettings, AssetUrls, QuestionConfig } from "../../types";

interface TextInputProps {
  id: number;
  config?: QuestionConfig;
  value: string;
  error?: string;
  getInputType: (validateType?: QuestionConfig["validate"], saveAs?: QuestionConfig["saveAs"]) => string;
  onChange: (value: string) => void;
  assetUrls?: AssetUrls;
  appearanceSettings?: AppearanceSettings;
  currentLanguage?: string;
  formId?: string;
}

// Translation helper function - NEW APPROACH
const getTranslatedField = (
  questionId: number,
  fieldType: 'label' | 'description' | 'placeholder' | 'errorMessage',
  currentLanguage?: string,
  formId?: string
): string => {
  if (!currentLanguage || currentLanguage === 'Default') {
    return '';
  }

  const fullTranslationData = (window as any).sb2bGlData?.translationData;
  if (!fullTranslationData) {
    return '';
  }

  // Find translation for current form
  const formTranslationKey = formId ? `${formId}_registration_form` : null;
  const formTranslations = formTranslationKey ? fullTranslationData[formTranslationKey] : null;

  if (!formTranslations || !formTranslations.translations || !formTranslations.translations[currentLanguage]) {
    return '';
  }

  try {
    const languageTranslations = formTranslations.translations[currentLanguage];
    if (languageTranslations.questions) {
      const questions = languageTranslations.questions;
      const foundQuestion = questions.find((q: any) => q.id === questionId);

      if (foundQuestion && foundQuestion.config) {
        const config = foundQuestion.config;
        const translatedValue = config[fieldType];

        if (translatedValue) {
          return translatedValue;
        }
      }
    }

    return '';
  } catch (error) {
    console.error('Error getting translated field:', error);
    return '';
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

const TextInput: React.FC<TextInputProps> = ({
  id,
  config,
  value,
  error,
  getInputType,
  onChange,
  assetUrls,
  appearanceSettings,
  currentLanguage,
  formId,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  const inputType = getInputType(config?.validate, config?.saveAs);
  const isPassword = inputType === "password";
  const isDate = inputType === "date";
  const isNumber = inputType === "number";


  const handleInputChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    onChange(e.target.value);
  };

  const togglePasswordVisibility = () => setShowPassword((p) => !p);

  const shouldShowErrorIcon = !isPassword && !isDate && !isNumber;
  const shouldShowPasswordIcon = isPassword;
  const shouldShowPadding = isPassword || (Boolean(error) && !value && config?.validate !== "dateTime");

  return (
    <div className="sb2b__block-input d-flex f-direction-col">
      <div className="sb2b__block--label-description d-flex f-direction-col">
        {!config?.hideLabel && (
          <div className="sb2b__input-label d-flex">
            <label
              className="sb2b__label"
              htmlFor={String(id)}
              style={{
                color: appearanceSettings?.labelColor || "#333333",
                fontSize: `${appearanceSettings?.fontSize || 14}px`,
              }}
            >
              {getTranslatedField(id, 'label', currentLanguage, formId) || config?.label}
            </label>
            {config?.required && <span className="sb2b__label-required">*</span>}
          </div>
        )}

          <p className="sb2b__description" style={{ fontSize: `${appearanceSettings?.fontSize || 14}px` }}>
            {getTranslatedField(id, 'description', currentLanguage,formId) || config?.description}
          </p>
      </div>

      <div className={`sb2b__input-icon p-relative ${error ? "input-valid-error" : ""}`}>
        <input
          className="sb2b__input-text-field"
          id={String(id)}
          type={isPassword ? (showPassword ? "text" : "password") : inputType}
          minLength={config?.minLength}
          maxLength={config?.maxLength}
          placeholder={getTranslatedField(id, 'placeholder', currentLanguage) || config?.placeholder}
          name={String(id)}
          value={value || ""}
          onChange={handleInputChange}
          style={{ ...(shouldShowPadding ? { paddingRight: "40px" } : {}), color: appearanceSettings?.inputFieldColor || "#303030" }}
        />

        {shouldShowErrorIcon && error && (
          <div>
            <img className="d-flex sb2b__error-icon" src={assetUrls?.errorIcon || "/assets/error-icon.svg"} width="20px" height="20px" alt="Error icon" />
          </div>
        )}

        {shouldShowPasswordIcon && (
          <button type="button" onClick={togglePasswordVisibility} style={{ background: "transparent", border: 0, padding: 0 }}>
            <img
              className="sb2b__btn-eye-icon d-flex c-pointer"
              src={showPassword ? assetUrls?.eyeOffIcon || "/assets/eye-off-icon.svg" : assetUrls?.eyeIcon || "/assets/eye-icon.svg"}
              width="20px"
              height="20px"
              alt="Eye icon"
            />
          </button>
        )}
      </div>

      {error && <small className="sb2b__input-error">{getTranslatedField(id, 'errorMessage', currentLanguage) || error}</small>}
    </div>
  );
};

export default TextInput;



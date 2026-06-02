import React from "react";
import type {
  AppearanceSettings,
  AssetUrls,
  QuestionConfig,
} from "../../types";

interface ParagraphInputProps {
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

const ParagraphInput: React.FC<ParagraphInputProps> = ({
  id,
  config,
  value,
  error,
  onChange,
  assetUrls,
  appearanceSettings,
  currentLanguage,
  formId,
}) => {
  const handleTextareaChange: React.ChangeEventHandler<HTMLTextAreaElement> = (
    e,
  ) => {
    onChange(e.target.value);
  };

  return (
    <div className="sb2b__block-input d-flex f-direction-col">
      {!config?.hideLabel && (
        <div className="sb2b__input-label d-flex">
          <label
            className="sb2b__label"
            htmlFor={String(id)}
            style={{
              color: appearanceSettings?.labelColor || "#333333",
              fontSize: `${appearanceSettings?.fontSize || "16"}px`,
            }}
          >
            {getTranslatedField(id, 'label', currentLanguage, formId) || config?.label}
          </label>
          {config?.required && <span className="sb2b__label-required">*</span>}
        </div>
      )}

      {config?.description && (
        <p
          className="sb2b__input-description"
          style={{ fontSize: `${appearanceSettings?.fontSize || "16"}px` }}
        >
          {getTranslatedField(id, 'description', currentLanguage, formId) || config.description}
        </p>
      )}

      <div
        className={`sb2b__input-icon p-relative ${error && !value ? "input-valid-error" : ""}`}
      >
        <textarea
          className="sb2b__input-textarea"
          id={String(id)}
          name={String(id)}
          rows={config?.multiline || 4}
          placeholder={getTranslatedField(id, 'placeholder', currentLanguage, formId) || config?.placeholder}
          value={value || ""}
          onChange={handleTextareaChange}
          style={{
            ...(error && !value ? { paddingRight: "40px" } : {}),
            color: appearanceSettings?.inputFieldColor || "#000000",
          }}
        />

        {error && !value && (
          <img
            className="d-flex sb2b__error-icon"
            src={assetUrls?.errorIcon || "/assets/error-icon.svg"}
            width="20px"
            height="20px"
            alt="Error icon"
          />
        )}
      </div>

      {error && !value && <small className="sb2b__input-error">{getTranslatedField(id, 'errorMessage', currentLanguage, formId) || error}</small>}
    </div>
  );
};

export default ParagraphInput;



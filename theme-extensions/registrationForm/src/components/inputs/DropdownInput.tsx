import React, { useEffect, useState } from "react";
import { getCountries, getCountry } from "../../constants";
import type { AppearanceSettings, AssetUrls, QuestionConfig } from "../../types";

interface DropdownInputProps {
  id: number;
  config?: QuestionConfig;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  assetUrls?: AssetUrls;
  countryValue?: string;
  appearanceSettings?: AppearanceSettings;
  currentLanguage?: string;
  formId?: string;
}

type Option = { value: string; label?: string } | string;

// Translation helper function - NEW APPROACH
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


const DropdownInput: React.FC<DropdownInputProps> = ({ id, config, value, error, onChange, assetUrls, countryValue = "", appearanceSettings, currentLanguage, formId }) => {
  const [options, setOptions] = useState<Option[]>([]);

  useEffect(() => {
    if (config?.dropType === "country") {
      const allCountries = getCountries();
      const countryOptions = allCountries.map((country) => ({ value: country.code, label: country.name }));
      setOptions(countryOptions);
    } else if (config?.dropType === "state") {
      if (!countryValue || countryValue === "") {
        setOptions([]);
        return;
      }
      const selectedCountry = getCountry(countryValue);
      if (selectedCountry && Array.isArray(selectedCountry.zones) && selectedCountry.zones.length > 0) {
        const zoneOptions = selectedCountry.zones.map((zone: any) => ({ value: zone.code, label: zone.name }));
        setOptions(zoneOptions);
      } else {
        setOptions([]);
      }
    } else {
      setOptions(config?.options || []);
    }
  }, [config?.dropType, config?.options, countryValue]);

  if (config?.dropType === "state") {
    if (!countryValue || countryValue === "") {
      return null;
    }
    const selectedCountry = getCountry(countryValue);
    if (!selectedCountry || !Array.isArray(selectedCountry.zones) || selectedCountry.zones.length === 0) {
      return null;
    }
  }

  const getOptionValue = (opt: Option): string => {
    return typeof opt === 'string' ? opt : String(opt.value ?? '');
  };

  const getOptionLabel = (idx: number, opt: Option): string => {
    const translatedOptions = getTranslatedField(id, 'options', currentLanguage, formId) as any[];
    const translated = translatedOptions && translatedOptions[idx];
    if (typeof translated === 'string' && translated.trim() !== '') {
      return translated;
    }
    if (translated && typeof translated === 'object') {
      // Some sources might provide { value, highlight } objects; prefer 'value'
      if (typeof translated.value === 'string') return translated.value;
      if (typeof translated.label === 'string') return translated.label;
    }
    if (typeof opt === 'string') return opt;
    return String(opt.label ?? opt.value ?? '');
  };

  return (
    <div className="sb2b__block-input d-flex f-direction-col">
      {!config?.hideLabel && (
        <div className="sb2b__input-label d-flex">
          <label className="sb2b__label" htmlFor={String(id)} style={{ color: appearanceSettings?.labelColor || "#303030", fontSize: `${appearanceSettings?.fontSize || 14}px` }}>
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

      <div className="sb2b__select p-relative">
        <select
          className="sb2b__block-input-select"
          required={config?.required}
          id={String(id)}
          name={String(id)}
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          style={{ color: appearanceSettings?.inputFieldColor || "#303030" }}
        >
          <option value="">{getTranslatedField(id, 'placeholder', currentLanguage, formId) || config?.placeholder || "Select an option"}</option>
          {options.map((option, index) => (
            <option key={index} value={getOptionValue(option)}>
              {getOptionLabel(index, option)}
            </option>
          ))}
        </select>

        <img
          className="d-flex sb2b__arrow-down-icon c-pointer"
          style={{ pointerEvents: "none" }}
          src={assetUrls?.arrowDownIcon || "/assets/arrow-down.svg"}
          width="20px"
          height="20px"
          alt="Arrow down icon"
        />
      </div>

      {error && <p className="sb2b__input-error">{getTranslatedField(id, 'errorMessage', currentLanguage, formId) || error}</p>}
    </div>
  );
};

export default DropdownInput;



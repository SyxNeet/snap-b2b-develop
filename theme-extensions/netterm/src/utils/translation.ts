// Translation utility for NetTerm extension
export const getTranslatedText = (
  field: string,
  defaultValue: string,
  fieldId?: string,
  isOption?: boolean,
  optionIndex?: number,
  saveAs?: string,
): string => {
  try {
    const translationData = window.sb2bGlData?.translationData;
    const currentLanguage = window.sb2bGlData?.currentLanguage || "Default";
    const nettermId = window.sb2bGlData?.nettermId;

    // Common fields that should be taken from b2b_general_translations
    const commonFields = [
      "payLater",
      "confirm",
      "continue",
      "back",
      "total",
      "subtotal",
      "discounts",
      "shipping",
      "tax",
      "paymentDueOn",
      "shippingMethod",
      "shippingAddress",
      "orderNumberLabel",
      "contactInformation",
      "confirmationHeading",
      "confirmationMessage",
      "calculatedAtNextStep",
    ];

    // Check if field is a common field that should use b2b_general_translations
    const isCommonField = commonFields.includes(field);

    // For common fields, first check b2b_general_translations
    if (isCommonField && translationData?.b2b_general_translations?.translations) {
      const generalLanguageData =
        translationData.b2b_general_translations.translations[currentLanguage] ||
        translationData.b2b_general_translations.translations.Default;

      if (
        generalLanguageData?.netTerms &&
        Array.isArray(generalLanguageData.netTerms) &&
        generalLanguageData.netTerms[0]?.[field]
      ) {
        return generalLanguageData.netTerms[0][field];
      }
    }

    // For form-specific fields or when nettermId is available, check specific netterm translation
    if (nettermId && translationData) {
      const nettermKey = `${nettermId}_net_term`;
      const nettermData = translationData[nettermKey];

      if (nettermData?.translations) {
        const nettermLanguageData =
          nettermData.translations[currentLanguage] ||
          nettermData.translations.Default;

        // Handle form-level translations (name, formName)
        if (field === "name" && nettermLanguageData?.name) {
          return nettermLanguageData.name;
        }
        if (field === "formName" && nettermLanguageData?.formName) {
          return nettermLanguageData.formName;
        }

        // Handle formTexts translations
        if (
          nettermLanguageData?.formTexts &&
          typeof nettermLanguageData.formTexts === "object" &&
          nettermLanguageData.formTexts[field]
        ) {
          return nettermLanguageData.formTexts[field];
        }

        // If fieldId is provided, try to find field-specific translations
        if (
          fieldId &&
          nettermLanguageData?.formFields &&
          Array.isArray(nettermLanguageData.formFields)
        ) {
          for (const formField of nettermLanguageData.formFields) {
            if (formField?.id === fieldId) {
              // Handle special cases for isOption
              if (isOption && saveAs != "STATE" && saveAs != "COUNTRY") {
                const optionLabel = formField.options?.[optionIndex]?.label;
                if (optionLabel) {
                  return optionLabel;
                }
              }

              // Try direct field properties first (label, placeholder, description, etc.)
              if (
                formField[field] &&
                saveAs != "STATE" &&
                saveAs != "COUNTRY"
              ) {
                return formField[field];
              }

              // Try in config object
              if (formField.config && formField.config[field]) {
                return formField.config[field];
              }

              // If fieldId was found but no translation, return defaultValue
              break;
            }
          }
        }

        // If fieldId not provided, search in all formFields (for backward compatibility)
        if (
          !fieldId &&
          nettermLanguageData?.formFields &&
          Array.isArray(nettermLanguageData.formFields)
        ) {
          for (const formField of nettermLanguageData.formFields) {
            // Handle special cases for isOption
            if (isOption && saveAs != "STATE" && saveAs != "COUNTRY") {
              const optionLabel = formField.options?.[optionIndex]?.label;
              if (optionLabel) {
                return optionLabel;
              }
            }

            // Try in config object first
            if (formField?.config && formField.config[field]) {
              return formField.config[field];
            }

            // Try direct field properties
            if (
              formField[field] &&
              saveAs != "STATE" &&
              saveAs != "COUNTRY"
            ) {
              return formField[field];
            }
          }
        }
      }
    }

    // Fallback: For common fields, try b2b_general_translations one more time
    if (isCommonField && translationData?.b2b_general_translations?.translations) {
      const generalLanguageData =
        translationData.b2b_general_translations.translations[currentLanguage] ||
        translationData.b2b_general_translations.translations.Default;

      if (
        generalLanguageData?.netTerms &&
        Array.isArray(generalLanguageData.netTerms) &&
        generalLanguageData.netTerms[0]?.[field]
      ) {
        return generalLanguageData.netTerms[0][field];
      }
    }

    // Final fallback: return defaultValue
    return defaultValue;
  } catch (error) {
    console.log(error);
    return defaultValue;
  }
};


export const getGeneralTranslatedText = (
  field: string,
  defaultValue: string,
) => {
  const translationData = window.sb2bGlData?.translationData;
  const currentLanguage = window.sb2bGlData?.currentLanguage || "Default";
  const nettermId = (window as any).sb2bGlData?.nettermId;
  if (!translationData) {
    return defaultValue;
  }
  if (nettermId && translationData && translationData[`${nettermId}_net_term`]) {
    return translationData[`${nettermId}_net_term`].translations?.[currentLanguage]?.formTexts?.[field] || defaultValue;
  }

  return defaultValue;
};

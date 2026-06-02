import type { FormFieldConfig } from "../utils/generate-form-fields";
import { getCountry } from "../constant";
import type { SaveAsType } from "../types/form";
import { getGeneralTranslatedText, getTranslatedText } from "./translation";

/**
 * Validate form data and return errors object
 * @param formData - Form data to validate
 * @returns Object containing validation errors
 */
export const validateForm = (
  formData: Record<string, any>, // Changed to any to handle file arrays
  formFields: FormFieldConfig[],
): Record<string, string> => {
  const newErrors: Record<string, string> = {};
  // Validate each form field based on its type and requirements
  formFields.forEach((field) => {
    // Use field.id as both data key and error key - it's always unique
    const dataKey = field.id;
    const errorKey = field.id;

    const value = formData[dataKey];

    if (field.isRequired) {
      // Handle different field types
      switch (field.type) {
        case "textResponse":
          // Text response should have a value
          {
            const countryField = formFields.find(
              (field) =>
                field?.type === "textResponse" &&
                field?.saveAs === ("COUNTRY" as SaveAsType),
            );
            const stateField = formFields.find(
              (field) =>
                field?.type === "textResponse" &&
                field?.saveAs === ("STATE" as SaveAsType),
            );
            if (field.saveAs == ("STATE" as SaveAsType)) {
              const country = getCountry(formData[countryField?.id]);
              const hasZones =
                country && country.zones && country.zones.length > 0;

              if (hasZones && !formData[stateField?.id]) {
                newErrors[errorKey] = getTranslatedText('errorMessage', `${field.label} is required`, errorKey);
                break;
              }else{
                break;
              }
            }


            if (!value || (typeof value === "string" && value.trim() === "")) {
              newErrors[errorKey] = getTranslatedText('errorMessage', `${field.label} is required`, errorKey);
            }
          }
          break;
        case "paragraph":
          // Paragraph should have a value
          if (!value || (typeof value === "string" && value.trim() === "")) {
            newErrors[errorKey] = getTranslatedText('errorMessage', `${field.label} is required`, errorKey);
          }
          break;
        case "checkbox":
          // Checkbox should have at least one option selected
          if (!Array.isArray(value) || value.length === 0) {
            newErrors[errorKey] = getTranslatedText('errorMessage', `Please select at least one option for ${field.label}`, errorKey);
          }
          break;
        case "multipleChoice":
          // Multiple choice should have a selected value
          if (!value || (typeof value === "string" && value.trim() === "")) {
            newErrors[errorKey] = getTranslatedText('errorMessage', `Please select an option for ${field.label}`, errorKey);
          }
          break;
        case "termsAndConditions":
          // Terms and conditions must be checked
          if (!value || value === false) {
            newErrors[errorKey] = getTranslatedText('errorMessage', `You must agree with the Terms and Conditions`, errorKey);
          }else{
           delete newErrors[errorKey];
          }
          break;
        case "fileUpload":
          // File upload should have at least one file
          if (!Array.isArray(value) || value.length === 0) {
            newErrors[errorKey] = getTranslatedText('errorMessage', `${field.label} is required`, errorKey);
          }
          break;
        case "dropdown":
          // Dropdown should have a selected value
          if (!value || (typeof value === "string" && value.trim() === "")) {
            newErrors[errorKey] = getTranslatedText('errorMessage', `${field.label} is required`, errorKey);
          }
          break;
        default:
          // Default validation for text fields
          if (typeof value === "string" && !value.trim()) {
            newErrors[errorKey] = getTranslatedText('errorMessage', `${(field as any).label} is required`, errorKey);
          }
          break;
      }
    }

    // Email validation
    if (
      "saveAs" in field &&
      field.saveAs === "EMAIL" &&
      typeof value === "string" &&
      !/\S+@\S+\.\S+/.test(value) &&
      field?.isRequired
    ) {
      newErrors[errorKey] = getGeneralTranslatedText('errorEmailMessage', "Please enter a valid email address");
    }
  });

  // Validate zone if country has zones
  const selectedCountry = getCountry(formData.country);
  const hasZones =
    selectedCountry &&
    selectedCountry.zones &&
    selectedCountry.zones.length > 0;
  if (hasZones && !formData.state) {
    newErrors.state = `${selectedCountry?.labels?.zone || "Region"} is required`;
  } else if ("state" in newErrors && !hasZones) {
    delete newErrors.state;
  }

  return newErrors;
};

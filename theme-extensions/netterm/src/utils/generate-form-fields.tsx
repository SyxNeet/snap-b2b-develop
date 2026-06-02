import type {
  ColumnWidthType,
  ParagraphSaveAsType,
  SaveAsType,
  TextResponseSaveAsType,
} from "../types/form";
import { getCountry, getCountries } from "../constant/index";

export type FormFieldConfig =
  | {
      id: string;
      type: "textResponse";
      label: string;
      saveAs: TextResponseSaveAsType;
      isRequired: boolean;
      columnWidth: ColumnWidthType;
      description?: string;
      isHideLabel: boolean;
      placeholder?: string;
    }
  | {
      id: string;
      type: "paragraph";
      label: string;
      saveAs: ParagraphSaveAsType;
      multiline: number;
      isRequired: boolean;
      columnWidth: ColumnWidthType;
      description?: string;
      isHideLabel: boolean;
      placeholder?: string;
    }
  | {
      id: string;
      type: "multipleChoice";
      label: string;
      options: Array<{ value: string; isDefaultSelected: boolean }>;
      isRequired: boolean;
      columnWidth: ColumnWidthType;
      description?: string;
      errorMessage?: string;
      saveAs?: string;
    }
  | {
      id: string;
      type: "dropdown";
      label: string;
      options: Array<{ value: string }>;
      isRequired: boolean;
      columnWidth: ColumnWidthType;
      description?: string;
      saveAs?: string;
    }
  | {
      id: string;
      type: "checkbox";
      label: string;
      options: Array<{ value: string; isDefaultSelected: boolean }>;
      isRequired: boolean;
      columnWidth: ColumnWidthType;
      description?: string;
      errorMessage?: string;
      saveAs?: string;
    }
  | {
      id: string;
      type: "termsAndConditions";
      label: string;
      isRequired: boolean;
      columnWidth: ColumnWidthType;
      errorMessage?: string;
      isCheckedByDefault: boolean;
      saveAs?: string;
    }
  | {
      id: string;
      type: "fileUpload";
      label: string;
      isRequired: boolean;
      columnWidth: ColumnWidthType;
      description?: string;
      isHideLabel: boolean;
      isAllowMultiple: boolean;
      saveAs?: string;
    };

/**
 * Generate form fields dynamically based on current form data
 * @param formData - Current form data state
 * @returns Array of form field configurations
 */
export const generateFormFields = (
  formData: Record<string, any>,
  formFields: FormFieldConfig[],
  zoneOptions: { value: string; label: string }[] = [],
): FormFieldConfig[] => {
  // Get all countries for dropdown
  const allCountries = getCountries();
  const countryOptions = allCountries.map((country) => ({
    value: country.code,
    label: country.name,
  }));


  // Get zones for selected country
  const countryField = formFields.find(
    (field) =>
      field?.type === "textResponse" &&
      field?.saveAs === ("COUNTRY" as SaveAsType),
  );

  const selectedCountry = getCountry(formData?.[countryField?.id]);

  // Check if selected country has zones
  const hasZones =
    selectedCountry &&
    selectedCountry.zones &&
    selectedCountry.zones.length > 0;


  const result = formFields
    .filter((field) => {
      if (
        !hasZones &&
        field?.type === "textResponse" &&
        field?.saveAs === ("STATE" as SaveAsType)
      ) {
        return false;
      }
      return true;
    })
    .map((field) => {
      if (
        field?.type === "textResponse" &&
        field?.saveAs == ("COUNTRY" as SaveAsType)
      ) {
        return {
          id: field.id,
          type: "dropdown" as const,
          label: field.label,
          options: countryOptions,
          isRequired: field.isRequired,
          columnWidth: field.columnWidth,
          description: field?.description,
          saveAs: field?.saveAs,
        };
      }
      if (
        field?.type === "textResponse" &&
        field?.saveAs == ("STATE" as SaveAsType)
      ) {
        return {
          id: field.id,
          type: "dropdown" as const,
          label: field.label,
          options: zoneOptions,
          isRequired: field.isRequired,
          columnWidth: field.columnWidth,
          description: field.description,
          saveAs: field?.saveAs,
        };
      }


      // Handle other field types based on field.type
      switch (field.type) {
        case "textResponse":
          return {
            id: field.id,
            type: "textResponse" as const,
            label: field.label,
            saveAs: field.saveAs,
            isRequired: field.isRequired,
            columnWidth: field.columnWidth,
            description: field?.description,
            isHideLabel: field.isHideLabel,
            placeholder: field?.placeholder,
          };
        case "paragraph":
          return {
            id: field.id,
            type: "paragraph" as const,
            label: field.label,
            saveAs: field.saveAs,
            multiline: field.multiline,
            isRequired: field.isRequired,
            columnWidth: field.columnWidth,
            description: field?.description,
            isHideLabel: field.isHideLabel,
            placeholder: field?.placeholder,
          };
        case "multipleChoice":
          return {
            id: field.id,
            type: "multipleChoice" as const,
            label: field.label,
            options: field.options.map((option) => ({
              value: option.value,
              isDefaultSelected: option.isDefaultSelected,
            })),
            isRequired: field.isRequired,
            columnWidth: field.columnWidth,
            description: field?.description,
            errorMessage: field?.errorMessage,
          };
        case "checkbox":
          return {
            id: field.id,
            type: "checkbox" as const,
            label: field.label,
            options: field.options.map((option) => ({
              value: option.value,
              isDefaultSelected: option.isDefaultSelected,
            })),
            isRequired: field.isRequired,
            columnWidth: field.columnWidth,
            description: field?.description,
            errorMessage: field?.errorMessage,
          };
        case "dropdown":
          return {
            id: field.id,
            type: "dropdown" as const,
            label: field.label,
            options: field.options.map((option) => ({
              value: option.value,
            })),
            isRequired: field.isRequired,
            columnWidth: field.columnWidth,
            description: field?.description,
          };
        case "termsAndConditions":
          return {
            id: field.id,
            type: "termsAndConditions" as const,
            label: field.label,
            isRequired: field.isRequired,
            columnWidth: field.columnWidth,
            errorMessage: field?.errorMessage,
            isCheckedByDefault: field.isCheckedByDefault,
          };
        case "fileUpload":
          return {
            id: field.id,
            type: "fileUpload" as const,
            label: field.label,
            isRequired: field.isRequired,
            columnWidth: field.columnWidth,
            description: field?.description,
            isHideLabel: field.isHideLabel,
            isAllowMultiple: field.isAllowMultiple,
          };
        default:
          // Fallback to textResponse for unknown field types
          return {
            id: (field as any).id,
            type: "textResponse" as const,
            label: (field as any).label,
            saveAs: (field as any).saveAs as TextResponseSaveAsType,
            isRequired: (field as any).isRequired,
            columnWidth: (field as any).columnWidth,
            description: (field as any)?.description,
            isHideLabel: (field as any).isHideLabel,
            placeholder: (field as any)?.placeholder,
          } as FormFieldConfig;
      }
    });

  return result;
};

export type SaveAsType =
  | "FIRST_NAME"
  | "LAST_NAME"
  | "EMAIL"
  | "PHONE"
  | "PASSWORD"
  | "COMPANY"
  | "ADDRESS"
  | "CITY"
  | "POSTAL_CODE"
  | "NOTES";

export type TextResponseSaveAsType = SaveAsType;

export type ParagraphSaveAsType = "ADDRESS" | "COMPANY" | "NOTES";

export type ColumnWidthType = "33" | "50" | "100";

export type InputType = "text" | "email" | "tel" | "number" | "password";

export type FormFieldType =
  | "textResponse"
  | "paragraph"
  | "multipleChoice"
  | "checkbox"
  | "termsAndConditions"
  | "dropdown"
  | "fileUpload";

export interface BaseFormFieldProps {
  id: string;
  type?: FormFieldType;
  label: string;
  isRequired: boolean;
  columnWidth: ColumnWidthType;
  placeholder?: string;
  description?: string;
  isHideLabel?: boolean;
  errorMessage?: string;
}

export interface TextResponseProps extends BaseFormFieldProps {
  saveAs?: TextResponseSaveAsType;
  value?: string;
  onChange?: (value: string) => void;
}

export interface ParagraphProps extends BaseFormFieldProps {
  value?: string;
  onChange?: (value: string) => void;
  multiline?: number;
  saveAs?: ParagraphSaveAsType;
}

export interface MultipleChoiceProps extends BaseFormFieldProps {
  options: Array<{
    value: string;
    label: string;
  }>;
  selectedValue?: string;
  onChange?: (value: string) => void;
}

export interface CheckboxProps extends BaseFormFieldProps {
  options: Array<{
    value: string;
    label: string;
  }>;
  checked?: string[];
  onChange?: (checked: string[]) => void;
}

export interface DropdownProps extends BaseFormFieldProps {
  saveAs?: string;
  options: Array<{
    value: string;
    label?: string;
  }>;
  selectedValue?: string;
  onChange?: (value: string) => void;
}

export interface TermsAndConditionsProps extends BaseFormFieldProps {
  checked?: boolean;
  isCheckedByDefault?: boolean;
  onChange?: (checked: boolean) => void;
}

export interface FileUploadProps extends BaseFormFieldProps {
  files?: File[];
  onChange?: (files: File[]) => void;
  isAllowMultiple?: boolean;
  accept?: string;
}

export const mapSaveAsValueToDisplayName = (
  saveAsValue: SaveAsType,
): string => {
  switch (saveAsValue) {
    case "FIRST_NAME":
      return "First name";
    case "LAST_NAME":
      return "Last name";
    case "EMAIL":
      return "Email";
    case "PHONE":
      return "Phone number";
    case "PASSWORD":
      return "Password";
    case "COMPANY":
      return "Company";
    case "ADDRESS":
      return "Address";
    case "CITY":
      return "City";
    case "POSTAL_CODE":
      return "Postal code";
    case "NOTES":
      return "Notes";
    default:
      return saveAsValue;
  }
};

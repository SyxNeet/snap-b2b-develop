// Shared types for the Registration Form React app

export type FontWeight = "regular" | "medium" | "bold";

export interface AppearanceSettings {
  formWidth?: string;
  fontSize?: string;
  fontWeight?: "regular" | "medium" | "bold"; // 450, 550, 650
  headingColor?: string;
  labelColor?: string;
  inputFieldColor?: string;
  primaryButtonColor?: string;
  secondaryButtonColor?: string;
  backgroundType?: "solid" | "gradient";
  backgroundColor1?: string;
  backgroundColor2?: string;
}

export interface AssetUrls {
  errorIcon?: string;
  eyeIcon?: string;
  eyeOffIcon?: string;
  arrowDownIcon?: string;
  submissionSuccessIcon?: string;
}

export type QuestionType =
  | "textResponse"
  | "paragraph"
  | "multipleChoice"
  | "checkbox"
  | "dropdown"
  | "termAndCondition"
  | "fileUpload";

export interface QuestionOption {
  value: string;
  label?: string;
  highlight?: boolean;
}

export interface QuestionConfig {
  label?: string;
  description?: string;
  required?: boolean;
  placeholder?: string;
  minLength?: number;
  maxLength?: number;
  multiline?: number;
  validate?: "email" | "password" | "number" | "dateTime" | string;
  saveAs?: "email" | "password" | "number" | "dateTime" | string;
  dropType?: "country" | "state" | string;
  options?: QuestionOption[];
  columnWidth?: "33" | "50" | "100" | string;
  checkedByDefault?: boolean;
  // For file upload
  allowMultipleFiles?: boolean;
  accept?: string;
  hideLabel?: boolean;
}

export interface Question {
  id: number;
  type: QuestionType;
  step?: number;
  config?: QuestionConfig;
}

export type ConditionOperator = "contain" | "is" | "isNot" | "notContain";

export interface RuleCondition {
  questionId: number;
  operator: ConditionOperator;
  value: string;
}

export interface VisibilityRule {
  targetQuestionId: number;
  action: "show" | "hide";
  logic: "all" | "any";
  conditions: RuleCondition[];
}

export interface FormSetting {
  id: number;
  title?: string;
  subTitle?: string;
  ctaButton?: string;
  previosButton?: string;
  nextButton?: string;
  submitMessage?: string;
  updatedAt?: string | number;
  template?: "multi-step" | string;
  status?: boolean;
  questions?: Array<Question | undefined>;
  rules?: VisibilityRule[];
  appearanceSettings?: AppearanceSettings;
}

export type FieldValue = string | string[] | boolean;
export type FieldsValueMap = Partial<Record<number | "country", FieldValue>>;
export type FieldsErrorMap = Record<number, string>;

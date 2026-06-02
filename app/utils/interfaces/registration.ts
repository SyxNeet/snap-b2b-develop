export type QuestionType =
  | "textResponse"
  | "paragraph"
  | "multipleChoice"
  | "checkbox"
  | "dropdown"
  | "termAndCondition"
  | "fileUpload";

export type TemplateType = "basic" | "multi-step";

export interface QuestionMeta {
  id: number;
  label: string;
  required: boolean;
  type: string;
  saveAs: string;
  options: any[];
  dropType?: string;
}

export type ColumnMapping = {
  header: string;
  normalizedHeader: string;
  question: QuestionMeta;
}[];

export interface Control {
  type: QuestionType;
  icon: React.FunctionComponent<React.SVGProps<SVGSVGElement>>;
  title: string;
}
export interface Question {
  id: number;
  type: QuestionType;
  config: any;
  step?: number;
}

export interface Rule {
  id: number;
  logic: "all" | "any";
  conditions: {
    questionId: number;
    operator: "contain" | "notContain" | "is" | "notIs";
    value: any;
  }[];
  action: "show" | "hide";
  targetQuestionId: number;
}

export interface AppearanceSettings {
  formWidth: string;
  fontSize: string;
  fontWeight: "regular" | "medium" | "bold"; // 450, 550, 650
  headingColor: string;
  labelColor: string;
  inputFieldColor: string;
  primaryButtonColor: string;
  secondaryButtonColor: string;
  backgroundType: "solid" | "gradient";
  backgroundColor1: string;
  backgroundColor2: string;
}

export interface Form {
  id: number;
  status: boolean;
  title: string;
  subTitle?: string;
  formName: string;
  ctaButton: string;
  previosButton?: string;
  nextButton?: string;
  handle: string;
  approval: "auto" | "manual";
  exemptTax: "yes" | "no";
  submitMessage: string;
  template?: TemplateType;
  rules: Rule[];
  questions: Question[];
  customerTag: string;
  autoTag: boolean;
  pageId: string;
  appearanceSettings?: AppearanceSettings;
}

export interface QuestionAnswer {
  id: number;
  value: any;
  urls?: string[];
}

export interface B2bCustomer {
  id: number;
  email: string;
  status: string;
  answers: QuestionAnswer[];
  form: Form;
}

// Import-related interfaces
export interface ImportCustomersModalProps {
  open: boolean;
  onClose: () => void;
  forms: Form[];
  onRefresh?: () => void;
  subscriptionPlan?: string;
}

export interface ImportBatchResult {
  success: number;
  failed: number;
  errors: Array<{
    email: string;
    reason: string;
    row?: number;
  }>;
  savedCustomers?: any[]; // B2bCustomer objects that were successfully saved
}

export interface ImportCustomerPayload {
  email: string;
  answers: QuestionAnswer[];
  rowNumber?: number; // Optional row number for tracking
}

export interface CountryZone {
  name: string;
  code: string;
}

export interface Country {
  name: string;
  code: string;
  zones: CountryZone[];
  labels?: Record<string, string>;
  formatting?: Record<string, string>;
}

export interface EditableFieldProps {
  question: {
    id: number;
    type: string;
    config: any;
  };
  answer: QuestionAnswer;
  onUpdate: (questionId: number, newValue: any, newUrls?: string[]) => void;
  countryValue?: string;
  errors?: Record<number, string>;
  customerStatus?: string;
}

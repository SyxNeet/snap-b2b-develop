# Registration Form — Theme Extension

> Source: `theme-extensions/registrationForm/`  
> React app nhúng vào Shopify storefront để render form đăng ký B2B.

---

## 1. Cấu trúc thư mục

```
theme-extensions/registrationForm/src/
├── index.tsx                          # Entry point — mount React app vào DOM
├── types.ts                           # TypeScript interfaces dùng chung
├── global.d.ts                        # Window global type augmentation
├── components/
│   ├── RegistrationForm.tsx           # Component chính (~1100 dòng)
│   ├── FormField.tsx                  # Router — render đúng input theo type
│   ├── SuccessMessage.tsx             # Màn hình sau khi submit thành công
│   ├── ErrorMessage.tsx               # Banner lỗi submit
│   └── inputs/
│       ├── TextInput.tsx              # Input text/email/password/number/date
│       ├── ParagraphInput.tsx         # Textarea
│       ├── DropdownInput.tsx          # Select — custom/country/state
│       ├── MultipleChoiceInput.tsx    # Radio buttons
│       ├── CheckboxInput.tsx          # Checkboxes (multi-select)
│       ├── TermAndConditionInput.tsx  # Checkbox điều khoản (hỗ trợ HTML label)
│       └── FileUpload.tsx             # Upload file (drag & drop, chunked)
├── constants/
│   └── index.ts                       # Dữ liệu countries/states (~195KB)
├── icons/
│   ├── AttachmentIcon.tsx
│   └── CloseIcon.tsx
└── styles/
    ├── helper.css                     # Utility classes (d-flex, w-100, etc.)
    └── registration-form.css          # Component styles (sb2b__* prefix)
```

---

## 2. Global Window Data

Component đọc dữ liệu từ `window` — được inject bởi Shopify Liquid template.

```typescript
// global.d.ts
interface Window {
  // Form config đọc từ Page metafield (namespace: snap-b2b, key: config)
  snapB2bRegistrationFormData?: {
    currentForm?: FormSetting;   // Config form hiện tại
    allFormIds?: number[];        // Tất cả form IDs của shop
  };

  // Dữ liệu toàn cục (i18n, copyright)
  sb2bGlData?: {
    translationData?: Record<string, any>;  // Translation data theo form + ngôn ngữ
    currentLanguage?: string;               // Ngôn ngữ hiện tại từ Liquid
    isPrimaryLanguage?: boolean;
    enableCopyright?: boolean;
  };

  // URLs các icon/image trong extension assets
  sb2bAssetUrls?: {
    errorIcon?: string;
    eyeIcon?: string;
    eyeOffIcon?: string;
    arrowDownIcon?: string;
    submissionSuccessIcon?: string;
  };

  // Shopify global object
  Shopify?: {
    locale?: string;   // Dùng để tự detect ngôn ngữ
    shop?: string;
  };
}
```

---

## 3. TypeScript Types

```typescript
// types.ts

export interface FormSetting {
  id: number;
  title?: string;
  subTitle?: string;
  ctaButton?: string;
  previosButton?: string;    // Typo cố ý — khớp với DB field
  nextButton?: string;
  submitMessage?: string;
  updatedAt?: string | number;
  template?: "multi-step" | string;
  status?: boolean;
  questions?: Array<Question | undefined>;
  rules?: VisibilityRule[];
  appearanceSettings?: AppearanceSettings;
}

export interface Question {
  id: number;
  type: QuestionType;
  step?: number;           // Bước trong multi-step form (bắt đầu từ 1)
  config?: QuestionConfig;
}

export type QuestionType =
  | "textResponse"
  | "paragraph"
  | "multipleChoice"
  | "checkbox"
  | "dropdown"
  | "termAndCondition"
  | "fileUpload";

export interface QuestionConfig {
  label?: string;
  description?: string;
  required?: boolean;
  placeholder?: string;
  minLength?: number;
  maxLength?: number;
  multiline?: number;          // Số dòng cho textarea
  validate?: "email" | "password" | "number" | "dateTime" | string;
  saveAs?: string;             // Map vào Shopify customer field
  dropType?: "country" | "state" | string;
  options?: QuestionOption[];  // Cho dropdown/checkbox/multipleChoice
  columnWidth?: "33" | "50" | "100" | string;
  checkedByDefault?: boolean;  // Cho termAndCondition
  allowMultipleFiles?: boolean;
  accept?: string;             // MIME type filter cho fileUpload
  hideLabel?: boolean;
}

export interface QuestionOption {
  value: string;
  label?: string;
  highlight?: boolean;   // Option được chọn mặc định
}

export interface VisibilityRule {
  targetQuestionId: number;
  action: "show" | "hide";
  logic: "all" | "any";
  conditions: RuleCondition[];
}

export interface RuleCondition {
  questionId: number;
  operator: "contain" | "is" | "isNot" | "notContain";
  value: string;
}

export interface AppearanceSettings {
  formWidth?: string;
  fontSize?: string;
  fontWeight?: "regular" | "medium" | "bold";  // map: 450 / 550 / 650
  headingColor?: string;
  labelColor?: string;
  inputFieldColor?: string;
  primaryButtonColor?: string;
  secondaryButtonColor?: string;
  backgroundType?: "solid" | "gradient";
  backgroundColor1?: string;
  backgroundColor2?: string;
}

export type FieldsValueMap = Partial<Record<number | "country", string | string[] | boolean>>;
export type FieldsErrorMap = Record<number, string>;
```

---

## 4. Entry Point (`index.tsx`)

```
DOM ready?
├── Tìm #sb2b-page-content (App Embed block trên Shopify Page)
│   └── handleAppEmbed()
│       - Lấy #snap-b2b-registration-form
│       - append vào #sb2b-page-content
│       - createRoot + render <RegistrationForm />
│
└── Không có #sb2b-page-content (standalone embed block)
    └── initializeRegistrationForm()
        - Tìm #snap-b2b-registration-form
        - createRoot + render <RegistrationForm />

Điều kiện render: container tồn tại VÀ window.snapB2bRegistrationFormData có dữ liệu
```

---

## 5. `RegistrationForm.tsx` — Component chính

### 5.1 State

| State | Type | Mô tả |
|-------|------|-------|
| `fieldsValue` | `FieldsValueMap` | Giá trị tất cả field theo questionId |
| `fieldsError` | `FieldsErrorMap` | Lỗi validation theo questionId |
| `formResponseMessage` | `string` | Message hiển thị sau submit |
| `isSubmitting` | `boolean` | Đang submit (disable button, show spinner) |
| `isSubmitSuccess` | `boolean` | Submit thành công → show SuccessMessage |
| `currentStep` | `number` | Bước hiện tại (0-indexed) cho multi-step |
| `uploadStatus` | `string` | Text trạng thái upload file |

### 5.2 i18n — Language Detection

```
getCurrentLanguage():
1. Đọc window.sb2bGlData.translationData
2. Tìm translation key: `{formId}_registration_form`
3. Lấy availableLangs từ formTranslations.language[]

Ưu tiên match (theo thứ tự):
  a. window.Shopify.locale — exact match (vd: "zh-CN")
  b. window.Shopify.locale — base language (vd: "zh")
  c. window.sb2bGlData.currentLanguage — từ Liquid
  d. Fallback: "Default" (không translate)
```

**Translation key structure trong `translationData`:**
```json
{
  "{formId}_registration_form": {
    "language": ["vi", "fr"],
    "translations": {
      "vi": {
        "formTexts": {
          "title": "...",
          "subTitle": "...",
          "ctaButton": "...",
          "previosButton": "...",
          "nextButton": "...",
          "submitMessage": "...",
          "errorMessagePassword": "...",
          "errorMessageRequired": "...",
          "maxSizePerFileErrorMessage": "...",
          "totalSizeErrorMessage": "...",
          "clickToUploadMessage": "..."
        },
        "questions": [
          {
            "id": 123456,
            "config": {
              "label": "...",
              "description": "...",
              "placeholder": "...",
              "errorMessage": "...",
              "options": ["...", "..."]
            }
          }
        ]
      }
    }
  }
}
```

### 5.3 Multi-step Logic

```
getQuestionsByStep() → Record<stepNumber, Question[]>
  - Group questions theo question.step (1-indexed)
  - Questions không có step → gộp vào step 1

getCurrentQuestions():
  - basic:      toàn bộ formSetting.questions
  - multi-step: questions của currentStep+1

handleNextStep():
  1. validateForm(fieldsValue) — chỉ validate questions của step hiện tại
  2. Nếu có lỗi → setFieldsError, dừng
  3. Nếu hợp lệ → currentStep++ , clear errors

handlePreviousStep():
  - currentStep-- (không validate)
```

### 5.4 Visibility Rules (Conditional Logic)

```typescript
isQuestionVisible(questionId):
  - Lọc rules có targetQuestionId === questionId
  - Với mỗi rule:
    - logic "all": TẤT CẢ conditions phải true
    - logic "any": BẤT KỲ condition nào true

  evaluateCondition(fieldValue, operator, value):
    - "contain":    string includes value
    - "is":         === value (hoặc array includes value)
    - "isNot":      != value
    - "notContain": string không includes value

  - action "show": visible = conditionResult
  - action "hide": visible = !conditionResult
```

### 5.5 Validation

```typescript
validateForm(values):
  - Lấy questions cần validate (toàn bộ hoặc chỉ step hiện tại)
  - Với mỗi question visible:
    - saveAs === "password" + length < 8 → error "Password must be at least 8 characters"
    - required + value rỗng → error "This field is required"
  - Tất cả error messages đều qua getTranslatedText()
```

### 5.6 File Upload Flow

```
handleFileUploads(formData):
  - Tìm tất cả field có value là File[] trong formData
  - Với mỗi field có files:

    uploadFiles(files):
      Với mỗi file:
        1. Chia thành chunks 500KB
        2. Upload song song tối đa 5 chunks cùng lúc (queue-based)
        3. Retry 3 lần mỗi chunk nếu lỗi (delay 1s giữa retry)
        4. POST /apps/snap-b2b/netterms/upload-chunk
           body: { chunk, fileName, fileId, chunkIndex, totalChunks }
        5. POST /apps/snap-b2b/netterms/assemble-chunks
           body: { fileName, fileId, totalChunks }
           response: { alt, url }

      fileId = "{fileName}-{timestamp}-{randomStr}"

    Return: { id, fileIds[], urls[] }[] — ghép vào questions trước khi submit
```

**Giới hạn file:**
- Max 1 file: 20MB
- Max tổng: 50MB
- Định dạng hỗ trợ: jpg, jpeg, png, gif, webp, svg, mp4, mov, pdf, doc, docx, xls, xlsx, ppt, pptx, txt, csv, json, zip, rar

### 5.7 Submit Flow

```
handleSubmitForm(e):
  1. e.preventDefault()
  2. validateForm() → nếu có lỗi, dừng
  3. setIsSubmitting(true)
  4. handleFileUploads() — upload files, thay thế File[] bằng URLs
  5. Tạo payload:
     {
       form: { id, updatedAt },
       questions: [{ id, value, urls? }, ...]
     }
  6. POST /apps/snap-b2b/register  (App Proxy URL)
     headers: { Content-Type: application/json }

  Response success:
    - shop === "skylos-foods.myshopify.com" → redirect "/"  (hardcoded exception)
    - Còn lại → setIsSubmitSuccess(true), scroll to top, show SuccessMessage

  Response error:
    - ec === 700 (email đã tồn tại) → setFieldsError trên email field
    - Còn lại → setFormResponseMessage (show ErrorMessage banner)

  finally: setIsSubmitting(false)
```

### 5.8 Render Logic

```
Render conditions:
├── !formSetting || questions.length === 0 → return null
├── isSubmitSuccess === true → <SuccessMessage />
└── Default → Form UI:

Form UI:
  <div.sb2b__form--body>
    <div.sb2b__form--container>  ← maxWidth từ appearanceSettings.formWidth
      Background: solid color hoặc linear-gradient(135deg, color1, color2)

      Header:
        - title (styled với headingColor, fontSize)
        - subTitle (nếu có)

      <form onSubmit={handleSubmitForm}>
        currentQuestions.map(question =>
          <FormField
            question, value, error,
            isVisible={isQuestionVisible(question.id)},
            countryValue (cho state dropdown),
            appearanceSettings, currentLanguage, formId
          />
        )

        {renderNavigation()}
          - basic:      1 nút Submit
          - multi-step: Previous + Next, Submit ở bước cuối

        {enableCopyright && <a>© WizzCommerce</a>}
      </form>

      {formResponseMessage && !isSubmitSuccess && <ErrorMessage />}
    </div>
  </div>
```

---

## 6. `FormField.tsx` — Router Component

Route `question.type` → input component:

| type | Component | Value type |
|------|-----------|-----------|
| `textResponse` | `TextInput` | `string` |
| `paragraph` | `ParagraphInput` | `string` |
| `dropdown` | `DropdownInput` | `string` |
| `multipleChoice` | `MultipleChoiceInput` | `string` (single) |
| `checkbox` | `CheckboxInput` | `string[]` (multi) |
| `termAndCondition` | `TermAndConditionInput` | `boolean` |
| `fileUpload` | `FileUpload` | `File[]` |

**Column width class mapping:**
```
columnWidth "33" → sb2b__col-33
columnWidth "50" → sb2b__col-50
columnWidth "100" (default) → sb2b__col-100
```

**fontWeight mapping (`getFontWeightValue`):**
```
"regular" → "450"
"medium"  → "550"
"bold"    → "650"
```

---

## 7. Input Components

### TextInput
- Detect `inputType` từ `config.validate` hoặc `config.saveAs`:
  - `"email"` → `type="email"`
  - `"password"` → `type="password"` + toggle show/hide (eye icon)
  - `"number"` → `type="number"`
  - `"dateTime"` → `type="date"`
  - Mặc định → `type="text"`
- Password field: show/hide toggle với eye/eye-off icon từ `assetUrls`
- Error icon hiển thị bên trong input (không hiện cho password/date/number)

### ParagraphInput
- `<textarea>` với `rows={config.multiline || 4}`
- Error icon inline khi value rỗng

### DropdownInput
- `dropType === "country"` → load từ `constants/index.ts` (~195KB countries data)
- `dropType === "state"` → load zones theo `countryValue` (ẩn nếu country chưa chọn hoặc không có zones)
- Mặc định → dùng `config.options[]`
- Arrow-down icon từ `assetUrls`
- Hỗ trợ dịch options theo index

### MultipleChoiceInput
- Radio buttons — chọn 1 trong nhiều
- Highlight option = giá trị mặc định ban đầu (`initialValues`)

### CheckboxInput
- Checkboxes — chọn nhiều
- `value: string[]` — toggle add/remove
- Highlight options = các option được chọn mặc định

### TermAndConditionInput
- Single checkbox
- Label render bằng `dangerouslySetInnerHTML` — hỗ trợ HTML (link điều khoản)
- `config.checkedByDefault` → giá trị init
- `value: boolean`

### FileUpload
- Drag & drop hoặc click để chọn
- `allowMultipleFiles` trong config (nhưng `multiple={true}` hardcoded — luôn cho chọn nhiều)
- Hiện danh sách files đã chọn, có nút xóa từng file
- Validate: file type, duplicate, max size/file (20MB), total size (50MB)
- Upload thật diễn ra ở `RegistrationForm.handleFileUploads()` khi submit

---

## 8. i18n Pattern (dùng trong tất cả input components)

Mỗi input component có hàm `getTranslatedField()` riêng (pattern giống nhau):

```typescript
getTranslatedField(questionId, fieldType, currentLanguage?, formId?):
  1. Nếu currentLanguage === "Default" → return ""
  2. Đọc window.sb2bGlData.translationData
  3. Tìm key: `{formId}_registration_form`
  4. Tìm translation cho currentLanguage
  5. Tìm question theo questionId trong translations.questions[]
  6. Return config[fieldType] nếu có, ngược lại return ""

// Dùng kiểu:
label = getTranslatedField(id, 'label', ...) || config?.label
```

**Các `fieldType` được dịch theo component:**
- Text/Paragraph: `label`, `description`, `placeholder`, `errorMessage`
- Dropdown/Checkbox/MultipleChoice: + `options` (array)
- FileUpload: + `maxSizePerFileErrorMessage`, `totalSizeErrorMessage`, `clickToUploadMessage`

---

## 9. CSS Class Conventions

Tất cả class dùng prefix `sb2b__`:

| Class | Mô tả |
|-------|-------|
| `sb2b__form--body` | Wrapper ngoài cùng (full-width, flex center) |
| `sb2b__form--container` | Container form (maxWidth, background) |
| `sb2b__form--header` | Header: title + subTitle |
| `sb2b__registration-form` | Thẻ `<form>` |
| `sb2b__registration-form-fields` | Wrapper các field |
| `sb2b__block--form-field` | Wrapper từng field (kèm col class) |
| `sb2b__col-33/50/100` | Column width |
| `sb2b__block-input` | Wrapper nội dung input |
| `sb2b__label` | Label text |
| `sb2b__label-required` | Dấu `*` |
| `sb2b__input-text-field` | `<input>` text |
| `sb2b__input-textarea` | `<textarea>` |
| `sb2b__block-input-select` | `<select>` |
| `sb2b__input-radio` | Radio/checkbox input |
| `sb2b__input-error` | Error message text |
| `sb2b__error-icon` | Error icon image |
| `sb2b__btn--navigation` | Navigation button |
| `sb2b__btn-previous/next/submit` | Specific button types |
| `sb2b__form--submission-success` | Success state container |
| `sb2b__form--submission-error` | Error banner |
| `sb2b__copyright` | Copyright link |
| `sb2b__spinner` | Loading spinner SVG |
| `sb2b__file-upload-*` | File upload components |

**Helper classes** (từ `helper.css`):
```
d-flex, f-direction-col, f-nowrap, jc-center, jc-end
alt-center, w-100, h-100, p-relative, t-align-center
c-pointer, object-cover, object-center, d-block
float-clear-both
```

---

## 10. Gotchas & Edge Cases

| Vấn đề | Chi tiết |
|--------|---------|
| **Hardcoded shop redirect** | `skylos-foods.myshopify.com` redirect về `/` sau submit thay vì show success message |
| **`previosButton` typo** | Sai chính tả cố ý — phải khớp với DB field và translation key |
| **`multiple={true}` hardcoded** | FileUpload luôn cho chọn nhiều file dù `allowMultipleFiles` false |
| **State dropdown ẩn** | Tự ẩn nếu country chưa chọn hoặc country không có provinces/states |
| **Country field reset state** | Khi country thay đổi, state field tự reset về `zones[0].code` |
| **Form ID warning** | Nếu `formSetting.id` không có trong `allFormIds` → warn nhưng vẫn render |
| **Upload chunked** | File lớn chia 500KB/chunk, upload song song 5 chunks, retry 3 lần |
| **Term & Condition HTML** | Label render `dangerouslySetInnerHTML` — hỗ trợ `<a>` links trong label text |
| **Password default value** | Nếu user không điền password field, server dùng `"abc@123"` làm default |

# Registration Form - Full Context Documentation

## 1. Data Models (Prisma)

### RegistrationForm
Database table lưu cấu hình form đăng ký B2B.

| Field | Type | Description |
|-------|------|-------------|
| id | Int (PK, autoincrement) | ID form |
| shop | String | Shopify shop domain |
| status | Boolean (default: true) | Form đang active hay không |
| template | String? | Loại template: `"basic"` hoặc `"multi-step"` |
| title | String (default: "") | Tiêu đề hiển thị trên form |
| subTitle | String? | Phụ đề form |
| formName | String | Tên nội bộ của form |
| ctaButton | String | Text nút submit (VD: "Submit") |
| previosButton | String? | Text nút Previous (multi-step) |
| nextButton | String? | Text nút Next (multi-step) |
| handle | String? | URL handle cho Shopify Page |
| approval | Enum: `auto` / `manual` | Chế độ duyệt customer |
| exemptTax | Enum: `yes` / `no` | Miễn thuế cho customer được duyệt |
| submitMessage | String | Thông báo sau khi submit thành công |
| autoTag | Boolean (default: false) | Tự động gắn tag khi approve |
| customerTag | String? | Tag gắn cho customer trên Shopify |
| questions | Json | Mảng `Question[]` - danh sách câu hỏi |
| rules | Json | Mảng `Rule[]` - conditional logic |
| appearanceSettings | Json? | `AppearanceSettings` - tùy chỉnh giao diện |
| pageId | String? | Shopify Page ID liên kết |
| lastStatus | Boolean? | Lưu trạng thái trước khi deactivate (webhook) |
| createdAt | DateTime | Ngày tạo |
| updatedAt | DateTime | Ngày cập nhật |

### B2bCustomer
Database table lưu thông tin customer đăng ký qua form.

| Field | Type | Description |
|-------|------|-------------|
| id | Int (PK, autoincrement) | ID customer |
| shop | String | Shopify shop domain |
| email | String | Email customer (unique per shop) |
| answers | Json? | Mảng `QuestionAnswer[]` - câu trả lời |
| status | Enum: `pending` / `approved` / `rejected` | Trạng thái đăng ký |
| form | Json | Snapshot toàn bộ form tại thời điểm submit |
| createdAt | DateTime | Ngày tạo |
| updatedAt | DateTime | Ngày cập nhật |

**Unique constraint**: `@@unique([shop, email])` - Mỗi email chỉ đăng ký 1 lần/shop.

### B2bEmail
Template email tự động gửi trong quá trình đăng ký.

| Field | Type | Description |
|-------|------|-------------|
| id | Int (PK) | ID template |
| shop | String | Shop domain |
| type | Enum: `B1` / `B2` / `B3` / `B4` | Loại email (xem bảng dưới) |
| status | Boolean (default: true) | Bật/tắt template |
| subject | String | Tiêu đề email |
| body | String | Nội dung HTML email |
| to | String[] | Danh sách recipients |
| cc | String[] | Danh sách CC |

**Unique constraint**: `@@unique([shop, type])`

**Loại email**:
| Type | Mục đích | Gửi cho | Trigger |
|------|---------|---------|---------|
| B1 | Thông báo merchant có customer mới đăng ký | Merchant (shop owner) | Customer submit form |
| B2 | Xác nhận đã nhận đăng ký | Customer | Customer submit form |
| B3 | Thông báo tài khoản được duyệt | Customer | Admin approve |
| B4 | Thông báo tài khoản bị từ chối | Customer | Admin reject |

### Enums liên quan

```
Approval: auto | manual
ExemptTax: yes | no
RegistrationStatus: pending | approved | rejected
B2bEmailType: B1 | B2 | B3 | B4
```

---

## 2. TypeScript Interfaces

### Question (cấu hình câu hỏi trong form)
```typescript
interface Question {
  id: number;           // Unique ID (generated timestamp-based)
  type: QuestionType;   // Loại câu hỏi
  config: any;          // Cấu hình chi tiết (label, saveAs, required, etc.)
  step?: number;        // Bước (cho multi-step form)
}

type QuestionType =
  | "textResponse"      // Input text
  | "paragraph"         // Textarea
  | "multipleChoice"    // Radio buttons
  | "checkbox"          // Checkboxes
  | "dropdown"          // Select dropdown
  | "termAndCondition"  // Checkbox điều khoản
  | "fileUpload";       // Upload file
```

### Question Config (thuộc tính `config` trong Question)
```typescript
{
  label: string;          // Nhãn hiển thị
  description: string;    // Mô tả bên dưới
  errorMessage: string;   // Custom error message
  required: boolean;      // Bắt buộc
  placeholder: string;    // Placeholder text
  saveAs: string;         // Map field → Shopify customer field
  columnWidth: string;    // "50" hoặc "100" (%)
  hideLabel: boolean;     // Ẩn label
  options: any[];         // Các lựa chọn (dropdown, checkbox, multipleChoice)
  validate?: string;      // Validation type (VD: "email", "number", "none")
  dropType?: string;      // Kiểu dropdown
}
```

**Giá trị `saveAs` quan trọng** - map câu trả lời vào Shopify customer:
| saveAs | Shopify Customer Field |
|--------|----------------------|
| `firstName` | Customer first name |
| `lastName` | Customer last name |
| `email` | Customer email (bắt buộc) |
| `company` | Customer company |
| `address` | Customer address1 |
| `city` | Customer city |
| `postalCode` | Customer zip code |
| `password` | Mật khẩu tạo tài khoản Shopify |
| `phoneNumber` | Ghi vào customer note |
| `note` | Ghi vào customer note |

### Rule (conditional logic)
```typescript
interface Rule {
  id: number;
  logic: "all" | "any";          // Tất cả hay bất kỳ điều kiện
  conditions: {
    questionId: number;           // ID câu hỏi điều kiện
    operator: "contain" | "notContain" | "is" | "notIs";
    value: any;
  }[];
  action: "show" | "hide";       // Hiện/ẩn câu hỏi mục tiêu
  targetQuestionId: number;       // ID câu hỏi bị ảnh hưởng
}
```

### AppearanceSettings (tùy chỉnh giao diện)
```typescript
interface AppearanceSettings {
  formWidth: string;              // VD: "1300"
  fontSize: string;               // VD: "15"
  fontWeight: "regular" | "medium" | "bold";
  headingColor: string;           // HEX color
  labelColor: string;
  inputFieldColor: string;
  primaryButtonColor: string;
  secondaryButtonColor: string;
  backgroundType: "solid" | "gradient";
  backgroundColor1: string;
  backgroundColor2: string;
}
```

### QuestionAnswer (câu trả lời của customer)
```typescript
interface QuestionAnswer {
  id: number;        // Khớp với Question.id
  value: any;        // Giá trị trả lời
  urls?: string[];   // URLs file upload (nếu có)
}
```

### Form (interface đầy đủ)
```typescript
interface Form {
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
  template?: "basic" | "multi-step";
  rules: Rule[];
  questions: Question[];
  customerTag: string;
  autoTag: boolean;
  pageId: string;
  appearanceSettings?: AppearanceSettings;
}
```

---

## 3. End-to-End Flow

### 3.1 Merchant tạo/chỉnh sửa form (Admin)

**Route**: `app.registration.forms_.$id.tsx`
**Endpoint**: `GET /app/registration/forms/:id` (loader) + `POST` (action)

```
┌─────────────────────────────────────────────────────────────────────┐
│ Merchant truy cập Admin → Registration → Forms → Create/Edit       │
└───────────────┬─────────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Loader: getFormById() hoặc tạo form mới với initFormQuestionsBasic │
│ - Load form data + translation data + shop locales                 │
│ - Kiểm tra subscription plan (giới hạn số form active)             │
└───────────────┬─────────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ UI: FormBuilder (LeftSide + RightSide + ConditionalModal)          │
│ - Drag & drop câu hỏi                                             │
│ - Cấu hình từng question (label, type, saveAs, required...)       │
│ - Thiết lập conditional rules                                     │
│ - Tùy chỉnh appearance settings                                   │
│ - Hỗ trợ multi-language translation                               │
└───────────────┬─────────────────────────────────────────────────────┘
                │ Submit
                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Action:                                                             │
│ 1. upsertB2bTemplate() - Tạo/cập nhật Shopify theme template      │
│ 2. checkDuplicatePageHandle() - Kiểm tra trùng handle             │
│ 3. Kiểm tra subscription plan (free plan: max 1 active form)      │
│ 4. upsertPage() - Tạo/cập nhật Shopify Page                      │
│ 5. prisma.registrationForm.create/update - Lưu DB                 │
│ 6. updatePageMetafield() - Ghi config form vào Page metafield     │
│ 7. updateFormsMetafield() - Cập nhật app metafield toàn bộ forms  │
│ 8. updateRegistrationFormIdsMetafield() - Cập nhật IDs cho i18n   │
│ 9. upsertTranslationData() - Lưu translations (nếu có)           │
└─────────────────────────────────────────────────────────────────────┘
```

### 3.2 Customer submit form (Storefront)

**Theme Extension**: `theme-extensions/registrationForm/`
**API Endpoint**: `POST /api/proxy/register` (App Proxy)

```
┌─────────────────────────────────────────────────────────────────────┐
│ Storefront: Customer truy cập trang đăng ký B2B                    │
│ (Shopify Page có template suffix "snap-b2b")                       │
└───────────────┬─────────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Theme Extension (React app):                                        │
│ - index.tsx: initializeRegistrationForm() hoặc handleAppEmbed()    │
│ - Render <RegistrationForm /> vào DOM                              │
│ - Đọc window.snapB2bRegistrationFormData (form config từ metafield)│
│ - Đọc window.sb2bGlData.translationData (i18n data)               │
│ - Hiển thị form với conditional logic + validation + i18n          │
└───────────────┬─────────────────────────────────────────────────────┘
                │ Submit (fetch POST qua App Proxy)
                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ api.proxy.register.ts → action()                                    │
│                                                                     │
│ Request body:                                                       │
│ {                                                                   │
│   form: { id: number, updatedAt: string },                         │
│   questions: QuestionAnswer[]                                      │
│ }                                                                   │
└───────────────┬─────────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Step 1: Xác thực                                                    │
│ - authenticate.public.appProxy(request) → lấy admin, session      │
│ - Validate form tồn tại (bằng id + updatedAt)                     │
└───────────────┬─────────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Step 2: Kiểm tra trùng email                                       │
│ - Tìm email từ answers (question có saveAs === "email")            │
│ - Check prisma.b2bCustomer.findFirst({ shop, email })              │
│ - Nếu trùng → return error code 700                               │
└───────────────┬─────────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Step 3: Tạo B2bCustomer record                                      │
│ - prisma.b2bCustomer.create({                                      │
│     shop, email, form (snapshot), answers, status: "pending"       │
│   })                                                                │
└───────────────┬─────────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Step 4: Side effects (song song)                                    │
│ a. customerRegisterAssignTag(shop)                                 │
│    → Gắn tag trên Systeme.io cho merchant                         │
│ b. triggerShopifyFlow(admin, "user-register-for-b2b", {...})       │
│    → Kích hoạt Shopify Flow automation                             │
└───────────────┬─────────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Step 5: Gửi email                                                   │
│ - Lấy B2bEmail templates (B1, B2, B3) có status = true            │
│ - B1 → Gửi cho MERCHANT (thông báo có đăng ký mới)               │
│ - B2 → Gửi cho CUSTOMER (xác nhận đã nhận đăng ký)               │
│                                                                     │
│ Email flow: sendB2bEmail() → emailQueue.push() → sendEmail()      │
│ - Hỗ trợ Klaviyo nếu merchant có API key                          │
│ - Fallback SMTP: Account 1 → Account 2 nếu quota exceeded         │
│ - Giới hạn email/tháng theo subscription plan                     │
└───────────────┬─────────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Step 6: Auto-approve (nếu form.approval === "auto")                │
│ - upsertShopifyCustomers() (xem chi tiết ở 3.3)                   │
│ - Nếu có lỗi → return error                                       │
└───────────────┬─────────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Return: { success: true, msg: "Created wholesaler successfully" }  │
└─────────────────────────────────────────────────────────────────────┘
```

### 3.3 Admin approve/reject customer (Registration List)

**Route**: `app.registration.registration-list.tsx`

```
┌─────────────────────────────────────────────────────────────────────┐
│ Loader: Lấy tất cả B2bCustomer + Forms + Merchant info             │
│ UI: IndexTableRegistrationList (bảng danh sách customer)           │
└───────────────┬─────────────────────────────────────────────────────┘
                │
        ┌───────┴───────┬───────────────┬───────────────┐
        ▼               ▼               ▼               ▼
┌──────────────┐┌──────────────┐┌──────────────┐┌──────────────────┐
│ action:      ││ action:      ││ action:      ││ action:          │
│ "approve"    ││ "reject"     ││ "delete-on-  ││ "update-customer"│
│              ││              ││  app"/"both"  ││                  │
└──────┬───────┘└──────┬───────┘└──────┬───────┘└────────┬─────────┘
       │               │               │                 │
       ▼               ▼               ▼                 ▼
┌──────────────┐┌──────────────┐┌──────────────┐┌──────────────────┐
│upsertShopify ││rejectB2b     ││removeShopify ││Validate email/   │
│Customers()   ││Customers()   ││CustomerTag() ││phone uniqueness  │
│              ││              ││deleteB2b     ││Sync to Shopify   │
│              ││Gửi B4 email ││Customers()   ││Update DB         │
│              ││              ││              ││                  │
│              ││triggerShopify││Nếu "both":   ││                  │
│              ││Flow("reject")││deleteShopiify││                  │
│              ││              ││Customer()    ││                  │
└──────────────┘└──────────────┘└──────────────┘└──────────────────┘
```

### 3.4 upsertShopifyCustomers() - Chi tiết approve flow

```
┌─────────────────────────────────────────────────────────────────────┐
│ Input: B2bCustomer[] + admin + storefront + emailTemplate          │
└───────────────┬─────────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 1. getShopifyCustomersByEmail() - Tìm customer đã có trên Shopify  │
│    (GraphQL query, batch 125 emails, paginate 250/page)            │
└───────────────┬─────────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 2. Xử lý từng customer (batch 10, parallel trong batch):           │
│                                                                     │
│ a. getFullAnswers() - Merge answers với form questions              │
│ b. Map answers → customerData:                                     │
│    - saveAs = "note"/"phoneNumber" → ghi vào note object          │
│    - saveAs khác → ghi trực tiếp (firstName, lastName, etc.)      │
│                                                                     │
│ c. Nếu CHƯA có Shopify customer:                                  │
│    → createShopifyCustomer(email, password, storefront)            │
│    (Storefront GraphQL: customerCreate mutation)                   │
│    Default password: "abc@123"                                     │
│                                                                     │
│ d. Build note:                                                     │
│    "---------snap-b2b-------"                                      │
│    "Label: value" (cho mỗi note field)                            │
│    "---------snap-b2b-------"                                      │
│                                                                     │
│ e. Merge tags:                                                     │
│    - Customer mới: [form.customerTag]                              │
│    - Customer có sẵn: [...existingTags, form.customerTag] (dedup) │
│                                                                     │
│ f. updateShopifyCustomer() - Admin GraphQL: customerUpdate         │
│    (firstName, lastName, company, address, city, zip, note, tags,  │
│     taxExempt) + preserveMerchantNote logic                        │
│                                                                     │
│ g. prisma.b2bCustomer.update({ status: "approved" })               │
│                                                                     │
│ h. Gửi B3 email cho customer (approved notification)               │
│                                                                     │
│ i. triggerShopifyFlow("approve-customer", { customer_id })         │
└─────────────────────────────────────────────────────────────────────┘
```

### 3.5 Quản lý form list (Manage Forms)

**Route**: `app.registration.forms.tsx`

```
Actions:
├── "update" → updateFormStatus() + updatePageMetafield()
│   → Toggle active/inactive form
│
├── "delete" → deleteTranslationData() + deleteB2BMetafieldTranslate()
│   → prisma.registrationForm.delete()
│   → admin.rest.resources.Page.delete() (xóa Shopify Page)
│   → updateRegistrationFormIdsMetafield()
│
└── Cả hai → updateFormsMetafield() (sync forms vào app metafield)
```

### 3.6 Webhook: Subscription thay đổi

**File**: `app/services/webhook.server.ts`

```
Khi subscription inactive (uninstall/downgrade):
→ deactivateRegistrationForms(shop)
  - Tìm tất cả active forms
  - Lưu lastStatus = current status
  - Set status = false

Khi subscription active lại (reinstall/upgrade):
→ reactivateRegistrationForms(shop)
  - Tìm forms có lastStatus != null
  - Restore status = lastStatus
  - Clear lastStatus = null
```

---

## 4. File Map

### Backend (Server-side)

| File | Vai trò |
|------|---------|
| `app/routes/api.proxy.register.ts` | **API nhận form submit từ storefront** (App Proxy) |
| `app/routes/app.registration.forms.tsx` | Quản lý danh sách forms (CRUD) |
| `app/routes/app.registration.forms_.$id.tsx` | Tạo/chỉnh sửa chi tiết form (FormBuilder) |
| `app/routes/app.registration.registration-list.tsx` | Quản lý danh sách customer đăng ký (approve/reject/delete) |
| `app/routes/api.admin.import-customers.ts` | Import customers từ CSV/Excel |
| `app/services/registration.server.ts` | Service chính: CRUD form, CRUD customer, Shopify sync |
| `app/services/mail.server.ts` | Gửi email (SMTP/Klaviyo) với queue |
| `app/services/systeme.server.ts` | Gắn tag trên Systeme.io |
| `app/services/webhook.server.ts` | Xử lý webhook: deactivate/reactivate forms |
| `app/services/shopify-metafields.server.ts` | Đọc/ghi Shopify app metafields |
| `app/services/b2b-translation.server.ts` | i18n: lưu/đọc translations cho forms |
| `app/utils/interfaces/registration.ts` | TypeScript interfaces |
| `app/utils/helper.ts` | Helper: `getFullAnswers()`, `getCustomerFieldFromAnswer()` |
| `app/utils/constants.ts` | Default email templates (B1-B4), constants |

### Frontend (Admin UI)

| File | Vai trò |
|------|---------|
| `app/components/FormBuilder/LeftSide.tsx` | Panel trái: danh sách câu hỏi, drag & drop |
| `app/components/FormBuilder/RightSide.tsx` | Panel phải: preview form |
| `app/components/FormBuilder/CustomTab.tsx` | Cấu hình từng câu hỏi |
| `app/components/FormBuilder/ConditionalModal.tsx` | Modal thiết lập conditional rules |
| `app/components/FormBuilder/GuidelineFormBuilder.tsx` | Hướng dẫn sử dụng FormBuilder |
| `app/components/RegistrationList/IndexTableRegistrationList.tsx` | Bảng danh sách customer |
| `app/components/RegistrationList/AddCustomerModal.tsx` | Modal thêm customer thủ công |
| `app/components/RegistrationList/ImportCustomersModal.tsx` | Modal import customers |
| `app/components/RegistrationList/ExportCustomersModal.tsx` | Modal export customers |
| `app/components/HidePrice/ShowRegistrationFormButton.tsx` | Button mở form từ Hide Price setting |
| `app/components/admin/setting-registration-form.tsx` | Bảng admin hiển thị cấu hình forms |

### Theme Extension (Storefront)

| File | Vai trò |
|------|---------|
| `theme-extensions/registrationForm/src/index.tsx` | Entry point: mount React app vào DOM |
| `theme-extensions/registrationForm/src/components/RegistrationForm.tsx` | Component form chính (36KB) |
| `theme-extensions/registrationForm/src/components/FormField.tsx` | Render từng field theo type |
| `theme-extensions/registrationForm/src/components/SuccessMessage.tsx` | Thông báo thành công |
| `theme-extensions/registrationForm/src/components/ErrorMessage.tsx` | Thông báo lỗi |
| `theme-extensions/registrationForm/src/components/inputs/` | Input components cho từng QuestionType |

---

## 5. Metafield Storage

| Namespace | Key | Nơi lưu | Nội dung |
|-----------|-----|---------|----------|
| `setting` | `setting-registration-form` | App metafield | JSON toàn bộ forms (cho storefront đọc) |
| `setting` | `registrationFormIds` | App metafield | JSON mảng form IDs (cho i18n) |
| `snap-b2b` | `config` | Page metafield | JSON config form (cho theme extension đọc) |

---

## 6. Shopify Integrations

| Integration | Mục đích |
|-------------|---------|
| **Shopify Page** | Mỗi form tạo 1 Shopify Page (template: `snap-b2b`) |
| **App Proxy** | Storefront gọi API qua `/apps/proxy/register` |
| **Storefront API** | `customerCreate` mutation (tạo Shopify customer account) |
| **Admin API** | `customerUpdate` mutation (cập nhật customer info, tags, tax) |
| **Shopify Flow** | Trigger events: `user-register-for-b2b`, `approve-customer`, `reject-customer` |
| **Theme Extension** | React app nhúng vào storefront để render form |
| **Metafields** | Lưu form config để theme extension đọc |

---

## 7. Email System

```
sendB2bEmail()
    │
    ▼
emailQueue.push()         ← better-queue library
    │
    ├── Check Klaviyo API key → sendEmailByKlaviyo() (nếu có)
    │
    ├── Check email quota (theo subscription plan)
    │
    └── sendEmail() via SMTP
         ├── Account 1 (smtp-pulse.com)
         └── Account 2 (fallback nếu quota exceeded)

Template variables:
  {first_name}, {last_name}, {email},
  {store_name}, {store_email},
  {phone_number}, {company} (chỉ cho shop cụ thể)
```

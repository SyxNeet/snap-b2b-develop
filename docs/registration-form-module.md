# Registration Form Module

Module cho phep merchant tao form dang ky B2B tren storefront. Khach hang dien form, du lieu duoc gui ve backend xu ly, tao tai khoan Shopify va phe duyet tu dong hoac thu cong.

---

## Muc luc

1. [Tong quan kien truc](#1-tong-quan-kien-truc)
2. [Cau truc thu muc](#2-cau-truc-thu-muc)
3. [Build Process](#3-build-process)
4. [Theme Extension - Liquid Integration](#4-theme-extension---liquid-integration)
5. [React Form - Client Side](#5-react-form---client-side)
6. [API Routes - Server Side](#6-api-routes---server-side)
7. [Registration Service - Business Logic](#7-registration-service---business-logic)
8. [Database Schema](#8-database-schema)
9. [Translation Support](#9-translation-support)
10. [Handle (Slug) - Routing toi Form](#10-handle-slug---routing-toi-form)
11. [Admin Management](#11-admin-management)
12. [Complete Data Flow](#12-complete-data-flow)

---

## 1. Tong quan kien truc

```
+------------------+     +-------------------+     +--------------------+
| Storefront       |     | App Proxy API     |     | Backend Services   |
| (Liquid + React) | --> | (Remix Routes)    | --> | (Prisma + Shopify) |
+------------------+     +-------------------+     +--------------------+
       |                        |                         |
  Theme Extension         api.proxy.register        registration.server.ts
  registration-form.liquid api.proxy.netterms.*     upsertShopifyCustomers()
  registration-form-react.js                        Shopify Flow triggers
```

**Luong chinh:**
- Merchant cau hinh form trong Admin app
- Form duoc render tren storefront qua theme extension (Liquid + React)
- Khach hang submit form -> API proxy xu ly -> Tao B2bCustomer record
- Phe duyet tu dong hoac thu cong -> Tao Shopify customer account

---

## 2. Cau truc thu muc

### 2.1 Source code (React app)

```
theme-extensions/registrationForm/
├── package.json                 # Separate npm project (React 18, Vite 4)
├── vite.config.js               # Build: UMD format, output to theme-extension/assets
├── tsconfig.json
├── src/
│   ├── index.tsx                # Entry point: initializeRegistrationForm(), handleAppEmbed()
│   ├── global.d.ts              # Window type definitions
│   ├── types.ts                 # TypeScript interfaces
│   ├── constants/
│   │   └── index.ts             # Danh sach quoc gia (countries data)
│   ├── components/
│   │   ├── RegistrationForm.tsx # Component chinh (~1148 dong)
│   │   ├── FormField.tsx        # Render tung field theo type
│   │   ├── ErrorMessage.tsx
│   │   ├── SuccessMessage.tsx
│   │   └── inputs/
│   │       ├── TextInput.tsx
│   │       ├── DropdownInput.tsx
│   │       ├── ParagraphInput.tsx
│   │       ├── MultipleChoiceInput.tsx
│   │       ├── CheckboxInput.tsx
│   │       ├── TermAndConditionInput.tsx
│   │       └── FileUpload.tsx
│   ├── icons/
│   │   ├── AttachmentIcon.tsx
│   │   └── CloseIcon.tsx
│   └── styles/
│       ├── registration-form.css
│       └── helper.css
└── dist/                        # Build output
    ├── registration-form-react.js    # React bundle (154KB)
    └── registration-form.js          # Vanilla JS wrapper (46KB)
```

### 2.2 Theme Extension (Liquid)

```
extensions/theme-extension/
├── blocks/
│   └── registration-form.liquid      # Block de merchant them vao page
├── snippets/
│   └── registration-form.liquid      # Snippet dung cho page co metafield
└── assets/
    ├── registration-form-react.js    # Build output tu React app
    └── style.css
```

### 2.3 Backend

```
app/
├── routes/
│   ├── api.proxy.register.ts                  # Endpoint nhan form submission
│   ├── api.proxy.netterms.upload-chunk.ts      # Upload file theo chunk
│   ├── api.proxy.netterms.assemble-chunks.ts   # Ghep chunk thanh file hoan chinh
│   ├── app.registration.forms.tsx              # Admin: Danh sach form
│   ├── app.registration.forms.$id.tsx          # Admin: Edit form
│   ├── app.registration.registration-list.tsx  # Admin: Danh sach dang ky
│   └── app.registration.template.tsx           # Admin: Chon template
└── services/
    ├── registration.server.ts                  # Business logic chinh
    └── b2b-translation.server.ts               # Da ngon ngu
```

---

## 3. Build Process

### 3.1 Cau hinh build

**File:** `theme-extensions/registrationForm/vite.config.js`

- **Format:** UMD (Universal Module Definition) - chay duoc tren browser
- **Library name:** `RegistrationFormReact`
- **External:** `react`, `react-dom` (load tu CDN, khong bundle)
- **Output:** `extensions/theme-extension/assets/`

### 3.2 Cac lenh build

```bash
# Build registration form
npm run build:form
# Tuong duong: cd registrationForm && npm run build && cp dist/registration-form-react.js ../extensions/theme-extension/assets/

# Dev mode (watch)
cd theme-extensions/registrationForm && npm run dev
```

### 3.3 Output path resolution

**File:** `theme-extensions/vite-utils.ts`

Ham `getOutputDir()`:
- **Mac dinh:** `../../extensions/theme-extension/assets`
- **Debug mode:** Tim local CDN override trong `cdn.shopify.com/extensions/` (phien ban cao nhat)

---

## 4. Theme Extension - Liquid Integration

### 4.1 Block: `registration-form.liquid`

Merchant them block nay vao bat ky page nao trong theme editor.

**Nhiem vu:**
1. Load React va ReactDOM tu CDN (unpkg)
2. Load `registration-form-react.js` tu theme assets
3. Inject du lieu form vao JavaScript global variables
4. Render container `#snap-b2b-registration-form`

**Cac bien global duoc inject:**

```javascript
// Cau hinh form hien tai
window.snapB2bRegistrationFormData = {
  currentForm: { /* FormSetting object */ },
  allFormIds: [1, 2, 3]
};

// URL cac icon SVG
window.sb2bAssetUrls = {
  errorIcon: "...",
  eyeIcon: "...",
  eyeOffIcon: "...",
  arrowDownIcon: "...",
  submissionSuccessIcon: "..."
};

// Du lieu da ngon ngu
window.sb2bGlData = {
  translationData: { /* formId_registration_form: {...} */ },
  currentLanguage: "en",
  isPrimaryLanguage: true,
  enableCopyright: true
};
```

**Vi tri hien thi (block settings):**
- `default` - Vi tri mac dinh
- `before` - Truoc element CSS selector
- `after` - Sau element CSS selector
- `inside` - Ben trong element CSS selector

### 4.2 Snippet: `registration-form.liquid`

- Kiem tra page metafield: `page.metafields['snap-b2b'].config.type == 'registration'`
- Dung cho truong hop page duoc gan rieng cho registration form
- Logic tuong tu block nhung kiem tra metafield truoc

### 4.3 Nguon du lieu form

Form config duoc luu trong Shopify metafield:
- **Namespace:** `app.metafields.setting`
- **Key:** `registration-forms`
- **Gia tri:** JSON array chua tat ca form configs

Metafield nay duoc dong bo boi ham `updateFormsMetafield()` trong `registration.server.ts`.

---

## 5. React Form - Client Side

### 5.1 Khoi tao (`src/index.tsx`)

```
Document ready?
  ├── Tim #sb2b-page-content (app embed) -> handleAppEmbed()
  │     └── Di chuyen form vao container
  └── Tim #snap-b2b-registration-form (block) -> initializeRegistrationForm()
        └── ReactDOM.createRoot() -> <RegistrationForm />
```

### 5.2 Component chinh (`RegistrationForm.tsx`)

**Cac tinh nang:**

| Tinh nang | Mo ta |
|-----------|-------|
| Multi-step | Form nhieu buoc voi nav Previous/Next/Submit |
| Visibility rules | An/hien field dua tren dieu kien (AND/OR logic) |
| Validation | Required, email, password, min/max length |
| File upload | Chunk upload (500KB/chunk, 5 concurrent) |
| Translation | Da ngon ngu tu window.sb2bGlData |
| Country/State | Dropdown lien dong quoc gia - tinh/thanh pho |

### 5.3 Cac loai cau hoi (Question Types)

| Type | Component | Mo ta |
|------|-----------|-------|
| `textResponse` | TextInput | Input text 1 dong |
| `paragraph` | ParagraphInput | Textarea nhieu dong |
| `multipleChoice` | MultipleChoiceInput | Radio buttons |
| `checkbox` | CheckboxInput | Checkboxes nhieu lua chon |
| `dropdown` | DropdownInput | Select (ho tro country/state) |
| `termAndCondition` | TermAndConditionInput | Checkbox T&C |
| `fileUpload` | FileUpload | Upload file voi chunk |

### 5.4 Cau hinh cau hoi (QuestionConfig)

```typescript
interface QuestionConfig {
  label?: string;
  description?: string;
  required?: boolean;
  placeholder?: string;
  minLength?: number;
  maxLength?: number;
  validate?: "email" | "password" | "number" | "dateTime";
  saveAs?: "email" | "password" | "note" | "phoneNumber";
  dropType?: "country" | "state";       // Cho dropdown
  options?: { value, label, highlight }[];
  columnWidth?: "33" | "50" | "100";    // Grid layout
  allowMultipleFiles?: boolean;
  accept?: string;                       // File types
}
```

### 5.5 Visibility Rules

An/hien field dua tren cau tra loi cua field khac:

```typescript
interface VisibilityRule {
  logic: "all" | "any";          // AND hoac OR
  operator: "contain" | "is" | "isNot" | "notContain";
  targetAction: "show" | "hide";
}
```

### 5.6 File Upload Flow

```
1. Chon file -> Chia thanh chunks (500KB/chunk)
2. Upload tung chunk song song (toi da 5 concurrent)
   POST /apps/snap-b2b/netterms/upload-chunk
   Body: { chunk, fileName, fileId, chunkIndex, totalChunks }
3. Server luu chunk vao /tmp/snap-b2b-chunks/{fileId}/chunk_{index}
4. Sau khi tat ca chunk upload xong:
   POST /apps/snap-b2b/netterms/assemble-chunks
   Body: { fileName, fileId, totalChunks }
5. Server ghep chunks -> Upload len Shopify -> Tra ve file URL
6. File URL duoc dinh kem vao cau tra loi form
```

**Retry logic:** 3 lan thu lai cho moi chunk neu that bai.

---

## 6. API Routes - Server Side

### 6.1 Form Submission: `api.proxy.register.ts`

**Endpoint:** `POST /apps/snap-b2b/register` (qua Shopify App Proxy)

**Request:**
```json
{
  "form": { "id": 1, "updatedAt": "2024-01-01T00:00:00Z" },
  "questions": [
    { "id": 1, "value": "John", "type": "textResponse" },
    { "id": 2, "value": "john@example.com", "type": "textResponse" }
  ]
}
```

**Xu ly tung buoc:**

| Step | Hanh dong | Chi tiet |
|------|-----------|----------|
| 1 | Xac thuc | `authenticate.public.appProxy(request)` |
| 2 | Tim form | Query `registrationForm` theo ID + updatedAt |
| 3 | Kiem tra trung email | Tim trong `b2bCustomer` table, loi 700 neu trung |
| 4 | Tao record | Insert `b2bCustomer` voi email, answers, form metadata |
| 5 | Gan tag | `customerRegisterAssignTag(shop)` |
| 6 | Shopify Flow | Trigger `user-register-for-b2b` |
| 7 | Gui email | Template B1, B2 (xac nhan dang ky) |
| 8a | Auto-approve | Neu `form.approval === 'auto'` -> `upsertShopifyCustomers()` |
| 8b | Manual | Cho admin phe duyet trong dashboard |

**Response:**
```json
{ "status": "success" }
// hoac
{ "status": "error", "code": 700, "message": "Email already exists" }
```

### 6.2 File Upload: `api.proxy.netterms.upload-chunk.ts`

**Endpoint:** `POST /apps/snap-b2b/netterms/upload-chunk`

Nhan file chunk va luu vao `/tmp/snap-b2b-chunks/{fileId}/chunk_{index}`.

### 6.3 File Assembly: `api.proxy.netterms.assemble-chunks.ts`

**Endpoint:** `POST /apps/snap-b2b/netterms/assemble-chunks`

Ghep cac chunk thanh file hoan chinh, upload len Shopify, tra ve URL.

---

## 7. Registration Service - Business Logic

**File:** `app/services/registration.server.ts`

### 7.1 Quan ly Form (CRUD)

| Ham | Mo ta |
|-----|-------|
| `upsertForm(data, shop)` | Tao/cap nhat form |
| `getAllForms(shop, status?)` | Lay tat ca form |
| `getFormById(shop, id)` | Lay form theo ID |
| `updateFormStatus(shop, id, status)` | Bat/tat form |
| `updateFormsMetafield(shop, admin)` | Dong bo form len Shopify metafield |

### 7.2 Quan ly dang ky (B2bCustomer)

| Ham | Mo ta |
|-----|-------|
| `getAllB2bCustomers(shop)` | Lay danh sach dang ky |
| `getB2bCustomersById(shop, ids)` | Lay theo ID |
| `rejectB2bCustomers(shop, ids)` | Tu choi dang ky |
| `deleteB2bCustomers(shop, ids)` | Xoa dang ky |

### 7.3 Phe duyet va tao Shopify Customer

**Ham:** `upsertShopifyCustomers()` (~450 dong)

Day la ham quan trong nhat, xu ly toan bo logic phe duyet:

```
1. Lay danh sach B2bCustomer can phe duyet
2. Batch xu ly dong thoi (concurrent processing)
3. Voi moi customer:
   a. Tim/tao Shopify customer theo email
   b. Map form answers -> Shopify customer fields:
      - firstName, lastName (tu field co saveAs tuong ung)
      - company, city, postalCode, address1
      - note (merge voi existing notes, section [snap-b2b])
      - phone (tu field co saveAs === 'phoneNumber')
      - password (tu field co saveAs === 'password')
   c. Gan customer tag (tu form.customerTag)
   d. Gui email template B3 (thong bao phe duyet)
   e. Trigger Shopify Flow: 'approve-customer'
   f. Cap nhat B2bCustomer.status = 'approved'
```

**Note merging logic:**
- Tim section `[snap-b2b]` trong existing Shopify customer notes
- Neu co -> Cap nhat noi dung section
- Neu chua co -> Them section moi vao cuoi

### 7.4 Shopify Flow Triggers

| Trigger Handle | Khi nao | Payload |
|----------------|---------|---------|
| `user-register-for-b2b` | Sau khi submit form | `{ user_email }` |
| `approve-customer` | Sau khi phe duyet | Customer data |

### 7.5 Email Templates

| Template | Khi nao | Nguoi nhan |
|----------|---------|------------|
| B1 | Sau submit form | Khach hang |
| B2 | Sau submit form | Khach hang |
| B3 | Sau phe duyet (auto hoac manual) | Khach hang |

---

## 8. Database Schema

### 8.1 RegistrationForm

```prisma
model RegistrationForm {
  id                 Int       @id @default(autoincrement())
  shop               String
  status             Boolean   @default(true)     // Bat/tat form
  template           String?                      // "multi-step" hoac basic
  title              String
  subTitle           String?
  formName           String
  ctaButton          String                       // Text nut submit
  previosButton      String?                      // Text nut Previous (multi-step)
  nextButton         String?                      // Text nut Next (multi-step)
  handle             String?
  approval           Approval                     // "auto" | "manual"
  exemptTax          ExemptTax                    // "yes" | "no"
  submitMessage      String                       // Thong bao sau submit
  autoTag            Boolean   @default(false)
  customerTag        String?                      // Tag gan cho customer khi approve
  questions          Json                         // Question[] array
  rules              Json                         // VisibilityRule[] array
  appearanceSettings Json?                        // Tuy chinh giao dien
  pageId             String?                      // Shopify page ID
  lastStatus         Boolean?
  createdAt          DateTime  @default(now())
  updatedAt          DateTime  @updatedAt
}
```

### 8.2 B2bCustomer

```prisma
model B2bCustomer {
  id        Int                @id @default(autoincrement())
  shop      String
  email     String
  answers   Json?              // QuestionAnswer[] - cau tra loi form
  status    RegistrationStatus // "pending" | "approved" | "rejected"
  form      Json               // Form metadata tai thoi diem submit
  createdAt DateTime           @default(now())
  updatedAt DateTime           @updatedAt

  @@unique([shop, email])      // Moi email chi dang ky 1 lan / shop
}
```

### 8.3 Enums

```prisma
enum Approval { auto manual }
enum ExemptTax { yes no }
enum RegistrationStatus { pending approved rejected }
```

---

## 9. Translation Support

**Service:** `app/services/b2b-translation.server.ts`

### 9.1 Cau truc du lieu dich

```json
{
  "formTexts": {
    "title": "Dang ky tai khoan B2B",
    "subTitle": "Dien thong tin de dang ky",
    "ctaButton": "Gui dang ky",
    "submitMessage": "Dang ky thanh cong!"
  },
  "questions": [
    {
      "id": 1,
      "config": {
        "label": "Ho va ten",
        "description": "Nhap ho ten day du",
        "errorMessage": "Vui long nhap ho ten"
      }
    }
  ]
}
```

### 9.2 Thu tu uu tien ngon ngu (client-side)

1. `window.Shopify.locale` (exact match, vd: "zh-CN")
2. `window.Shopify.locale` base language (vd: "zh" tu "zh-CN")
3. `window.sb2bGlData.currentLanguage`
4. Fallback: "Default"

### 9.3 Luu tru

- **Model:** `TranslationData`
- **Key format:** `{shop}_{formId}_{resourceType}` (resourceType = "registration_form")
- **Fallback:** Legacy table `B2BTranslation`

---

## 10. Handle (Slug) - Routing toi Form

### 10.1 Tong quan

`handle` la slug cua Shopify Page, tao thanh URL truy cap form tren storefront:

```
https://{shop-domain}/pages/{handle}
VD: https://mystore.myshopify.com/pages/b2b-registration
```

Moi form tuong ung voi 1 Shopify Page. Khi merchant tao/sua form, he thong tao/cap nhat Page va gan metafield chua form config len Page do. Khi customer truy cap URL, Liquid doc metafield tu Page va render React form.

### 10.2 Flow chi tiet

```
┌─────────────────────────────────────────────────────────────┐
│ STEP 1: Merchant nhap handle trong Admin                    │
│                                                             │
│  SettingTab.tsx (app/components/FormBuilder/SettingTab.tsx)  │
│  ┌────────────────────────────────────┐                     │
│  │ URL handle:  [ b2b-registration ]  │  ← merchant nhap   │
│  │ Registration form URL:             │                     │
│  │ https://shop.com/pages/b2b-registration  [Copy]          │
│  └────────────────────────────────────┘                     │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│ STEP 2: Client-side validation                              │
│                                                             │
│  forms_.$id.tsx:1557-1577                                   │
│  ├── Khong duoc de trong (notEmpty)                         │
│  └── Phai la URL hop le khi ghep voi domain                 │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│ STEP 3: Server-side validation - Kiem tra trung handle      │
│                                                             │
│  checkDuplicatePageHandle() (app/services/theme.server.ts)  │
│  ├── Query tat ca Shopify Pages qua REST API                │
│  ├── So sanh handle voi cac page hien co                    │
│  ├── Loai tru page hien tai (neu dang edit)                 │
│  └── Trung → tra ve error code 701                          │
│       → UI hien: "Registration Form URL has already been    │
│         taken"                                              │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│ STEP 4: Tao/Cap nhat Shopify Page                           │
│                                                             │
│  upsertPage() (app/services/registration.server.ts:54-81)   │
│  ├── Dung Shopify REST API: admin.rest.resources.Page       │
│  ├── handle: "{gia-tri-merchant-nhap}"                      │
│  ├── title: "SnapB2B - {formName}"                          │
│  ├── body_html: '<div id="sb2b-page-content"></div>'        │
│  ├── template_suffix: "snap-b2b"                            │
│  └── Tra ve pageId → luu vao DB RegistrationForm.pageId     │
│                                                             │
│  Neu TAO MOI (id === "new"):                                │
│    → Tao Page moi + tao RegistrationForm record             │
│  Neu EDIT (id co san):                                      │
│    → Chi goi upsertPage() khi handle thay doi               │
│      (updateHandle: settings.handle !== form.handle)        │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│ STEP 5: Gan metafield cho Page                              │
│                                                             │
│  updatePageMetafield()                                      │
│  (app/services/registration.server.ts:703-734)              │
│  ├── Mutation: metafieldsSet                                │
│  ├── ownerId: "gid://shopify/Page/{pageId}"                 │
│  ├── namespace: "snap-b2b"                                  │
│  ├── key: "config"                                          │
│  └── value: { type: "registration", form: {...form data} }  │
│                                                             │
│  Dong thoi cap nhat:                                        │
│  ├── updateFormsMetafield() → app metafield chua tat ca     │
│  │   forms (cho theme extension block)                      │
│  └── updateRegistrationFormIdsMetafield() → danh sach       │
│      form IDs (setting.registrationFormIds)                  │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│ STEP 6: Customer truy cap URL tren storefront               │
│                                                             │
│  URL: https://{shop}/pages/{handle}                         │
│                                                             │
│  registration-form.liquid (snippet)                         │
│  ├── Doc page.metafields['snap-b2b'].config                 │
│  ├── Kiem tra config.type == 'registration'                  │
│  ├── Inject form config vao window.snapB2bRegistrationForm  │
│  │   Data.currentForm                                       │
│  ├── Load React CDN + registration-form-react.js            │
│  └── Render container #snap-b2b-registration-form           │
│           │                                                 │
│           ▼                                                 │
│  React: initializeRegistrationForm()                        │
│  └── Mount <RegistrationForm /> → hien thi form             │
└─────────────────────────────────────────────────────────────┘
```

### 10.3 Cac file lien quan

| File | Vai tro |
|------|---------|
| `app/components/FormBuilder/SettingTab.tsx:129-170` | UI nhap handle + hien thi URL + nut copy |
| `app/routes/app.registration.forms_.$id.tsx:1557-1577` | Client-side validation (notEmpty, URL hop le) |
| `app/routes/app.registration.forms_.$id.tsx:527-535` | Goi checkDuplicatePageHandle truoc khi save |
| `app/routes/app.registration.forms_.$id.tsx:573-583` | Tao Page moi (form moi) |
| `app/routes/app.registration.forms_.$id.tsx:621-630` | Cap nhat Page (edit form, chi khi handle doi) |
| `app/services/theme.server.ts:73-103` | checkDuplicatePageHandle() - kiem tra trung |
| `app/services/registration.server.ts:54-81` | upsertPage() - tao/cap nhat Shopify Page |
| `app/services/registration.server.ts:703-734` | updatePageMetafield() - ghi form config len Page |
| `app/routes/app.registration.forms.tsx:411-414` | Hien thi link URL trong danh sach form |
| `extensions/theme-extension/snippets/registration-form.liquid` | Doc metafield Page va render form |

### 10.4 Moi quan he giua handle, Page va Form

```
RegistrationForm (DB)          Shopify Page (REST API)
┌──────────────────┐           ┌──────────────────────────┐
│ id: 1            │           │ id: 12345 (pageId)       │
│ handle: "b2b-reg"│──────────>│ handle: "b2b-reg"        │
│ pageId: "12345"  │           │ title: "SnapB2B - ..."   │
│ questions: [...]  │           │ body_html: <div>...</div>│
│ rules: [...]      │           │ template_suffix: snap-b2b│
│ status: true      │           │                          │
└──────────────────┘           │ metafield snap-b2b.config│
                               │ ├── type: "registration" │
                               │ └── form: { ...form }    │
                               └──────────────────────────┘
                                          │
                                          ▼
                               Storefront URL:
                               /pages/b2b-reg
                               → Liquid doc metafield
                               → Render React form
```

- **handle** duoc luu ca trong DB (`RegistrationForm.handle`) va tren Shopify Page
- **pageId** la cau noi giua DB record va Shopify Page
- Khi merchant doi handle, he thong cap nhat ca Shopify Page lan metafield

### 10.5 Truong hop dac biet: SYSTEM_DEFAULT_FORM_HANDLE

**Dinh nghia:** `app/utils/constants.ts:52`
```typescript
export const SYSTEM_DEFAULT_FORM_HANDLE = "system-default-import-form";
```

**Muc dich:** Form mac dinh duoc tao tu dong boi `getOrCreateDefaultImportForm()` khi import customers (khong phai merchant tao thu cong).

**Dac diem:**
- Handle co dinh: `"system-default-import-form"`
- `status: false` (tat mac dinh, khong hien tren storefront)
- Template: `"basic"` voi cac questions mac dinh (`DEFAULT_IMPORT_QUESTIONS`)
- URL: `https://{shop}/pages/system-default-import-form`
- Dung de luu thong tin form khi import customers tu file (CSV/Excel)
- Neu form da ton tai va co `pageId` hop le → chi cap nhat settings (approval, tag) neu khac
- Neu form chua co hoac `pageId === "0"` → tao Shopify Page moi

**Flow tao:**
```
getOrCreateDefaultImportForm(shop, admin, session, options)
  ├── Tim form co handle === "system-default-import-form"
  ├── Neu co + pageId hop le → cap nhat options neu khac → return
  ├── Neu chua co:
  │   ├── upsertPage(handle: "system-default-import-form", ...)
  │   ├── prisma.registrationForm.create(...)
  │   ├── updatePageMetafield(pageId, { type: "registration", form })
  │   ├── updateFormsMetafield(shop, admin)
  │   └── updateRegistrationFormIdsMetafield(shop, admin.graphql)
  └── Return form
```

### 10.6 Luu y

1. **Handle la duy nhat tren toan shop:** Kiem tra trung duoc thuc hien tren tat ca Shopify Pages (khong chi form), nen handle form khong duoc trung voi bat ky page nao khac cua shop.
2. **template_suffix:** Page su dung template `snap-b2b` (hoac `b2b-registration` cho default form). Theme can co template tuong ung de snippet `registration-form.liquid` duoc render.
3. **Chi cap nhat Page khi handle thay doi:** Tranh goi API khong can thiet. Kiem tra `updateHandle: settings.handle !== form.handle`.
4. **Preview mode:** Snippet ho tro preview trong admin qua path chua `snap-b2b-preview` + encoded data (thoi gian het han).
5. **Hai cach render form tren storefront:**
   - **Block:** Merchant them block `registration-form.liquid` vao bat ky page nao qua theme editor (doc form tu app metafield)
   - **Snippet/Page:** Customer truy cap truc tiep URL `/pages/{handle}` (doc form tu page metafield)

---

## 11. Admin Management

### 10.1 Cac trang quan ly

| Route | Chuc nang |
|-------|-----------|
| `app.registration.template` | Chon template (basic / multi-step) |
| `app.registration.forms` | Danh sach form da tao |
| `app.registration.forms.$id` | Chinh sua form (questions, rules, appearance) |
| `app.registration.registration-list` | Danh sach khach hang da dang ky |

### 10.2 Workflow quan ly

```
Merchant:
  1. Tao form moi (chon template basic hoac multi-step)
  2. Cau hinh: title, questions, visibility rules, appearance
  3. Chon approval mode: auto hoac manual
  4. Gan customer tag (optional)
  5. Publish form (status = true)
  6. Them block "Registration Form" vao page trong theme editor

Khi co dang ky moi:
  - Auto: Khach hang duoc tao tai khoan Shopify tu dong
  - Manual: Admin vao registration-list de approve/reject
```

---

## 12. Complete Data Flow

```
STEP 1: SETUP (Merchant)
  Admin app -> Nhap handle (slug) + cau hinh form
  -> Tao Shopify Page voi handle do (upsertPage)
  -> Tao RegistrationForm record (DB, luu pageId)
  -> Gan metafield snap-b2b.config len Page (form config)
  -> updateFormsMetafield() dong bo len app metafield

STEP 2: RENDER (Storefront)
  Customer truy cap https://{shop}/pages/{handle}
  -> Liquid doc page.metafields['snap-b2b'].config
  -> Kiem tra type == 'registration'
  -> Inject window.snapB2bRegistrationFormData
  -> Load React + registration-form-react.js tu CDN/assets
  -> initializeRegistrationForm() mount React component
  (Hoac: Merchant them block registration-form.liquid vao page qua theme editor)

STEP 3: FILL FORM (Customer)
  React RegistrationForm component render cac fields
  -> Visibility rules an/hien field
  -> Multi-step navigation (neu dung template multi-step)
  -> Client-side validation

STEP 4: FILE UPLOAD (neu co)
  FileUpload component chia file thanh chunk 500KB
  -> POST /apps/snap-b2b/netterms/upload-chunk (5 concurrent)
  -> POST /apps/snap-b2b/netterms/assemble-chunks
  -> Shopify file upload -> Tra ve URL

STEP 5: SUBMIT
  POST /apps/snap-b2b/register
  -> Xac thuc qua App Proxy
  -> Kiem tra form ton tai (ID + updatedAt)
  -> Kiem tra trung email (error 700)
  -> Tao B2bCustomer record (status = 'pending')

STEP 6: POST-SUBMIT ACTIONS
  -> Gan tag (customerRegisterAssignTag)
  -> Trigger Shopify Flow: 'user-register-for-b2b'
  -> Gui email B1, B2

STEP 7a: AUTO APPROVAL
  -> upsertShopifyCustomers()
  -> Tao/cap nhat Shopify customer
  -> Map answers -> customer fields
  -> Gan customer tag
  -> Gui email B3
  -> Trigger Shopify Flow: 'approve-customer'
  -> B2bCustomer.status = 'approved'

STEP 7b: MANUAL APPROVAL
  -> Admin review trong registration-list
  -> Approve -> Chay upsertShopifyCustomers() (giong 7a)
  -> Reject -> B2bCustomer.status = 'rejected'

STEP 8: RESPONSE
  -> Hien thi submitMessage tren form
  -> Khach hang co the dang nhap (neu approved)
```

---

## Luu y quan trong

1. **Separate npm project:** `registrationForm/` co `package.json` rieng, can `npm install` rieng truoc khi build.
2. **React external:** React va ReactDOM duoc load tu CDN (unpkg), khong bundle chung -> giam kich thuoc file.
3. **File upload dung chung endpoint:** Cac endpoint `netterms/upload-chunk` va `netterms/assemble-chunks` duoc dung chung cho ca registration form va net terms module.
4. **Metafield sync:** Moi khi thay doi form, can goi `updateFormsMetafield()` de dong bo len Shopify. Neu khong, storefront se hien thi du lieu cu.
5. **Email constraint:** Moi email chi duoc dang ky 1 lan tren moi shop (unique constraint `[shop, email]`).

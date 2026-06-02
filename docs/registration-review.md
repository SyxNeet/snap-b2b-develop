# B2B Registration Management — Implementation Plan

> Plan triển khai chức năng Registration Form tương tự `snap-b2b-develop` trên source code base hiện tại (`wi-b2b-app`).
>
> Reference: [plan/registration-management.md](registration-management.md) (plan cũ từ source `snap-b2b-develop`), [srs/US-01\_ Form management.pdf](../srs/US-01_%20Form%20management.pdf), [srs/US-02\_ Registration Managerment.pdf](../srs/US-02_%20%20Registration%20Managerment.pdf), [srs/US-03\_ Email Management .pdf](../srs/US-03_%20%20Email%20Management%20.pdf).

---

## 0. Decisions chốt

- Hướng: theo `plan_full` từ [registration-management.md](registration-management.md) (multi-form + multi-step + conditional rules + translations + handle riêng) **+** bổ sung yêu cầu SRS mà plan thiếu:
  - Field types thêm: Text line / Email / Phone / URL / Date time
  - Tách `status` (Active/Inactive) khỏi `published`
  - Status transition matrix (BR-004/005 US-02)
  - Email immutable sau create (BR-006 US-02)
  - Phone unique trong shop (BR-007 US-02)
  - Rich text editor đầy đủ toolbar cho email body (UI-007 US-03)
  - Send test email (UI-003 US-03)
- **DB**: PostgreSQL từ đầu (production-ready). SQLite chỉ giữ cho dev nếu cần.
- **UI**: Polaris web components (`<s-page>`, `<s-button>`...).
- **Variable syntax email**: `{{ variable_name }}` (theo SRS US-03 BR-005).
- **Extras** (import/export, chunked upload, Klaviyo, webhook subs, Shopify Flow): thiết kế interface + extension point ngay từ P0–P6, **defer implementation** sang P7. Không hard-wire vào core flow.
- **Audit trail domain-level**: tạm defer. Phase này chỉ giữ `createdAt/updatedAt` và `MailLog` cho email delivery/debug, chưa làm bảng audit đầy đủ cho form/customer lifecycle.
- **Status transition decision**: không cho phép đổi customer từ `APPROVED` về `REJECTED`. `REJECTED` vẫn có thể approve lại nếu merchant muốn phục hồi.

---

## 1. Mapping SRS ↔ Plan cũ (đã review)

Bám SRS làm acceptance criteria, plan cũ làm reference cho implementation detail.

| Topic                                      | Plan cũ                                      | SRS                                       | Kế thừa                                                                                                  |
| ------------------------------------------ | -------------------------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Form list (multi-form)                     | Có                                           | US-01 mô tả 1 form                        | Plan                                                                                                     |
| Multi-step template                        | Có                                           | Không                                     | Plan (cover scale)                                                                                       |
| Conditional rules                          | Có                                           | Không                                     | Plan (cover scale)                                                                                       |
| Translations                               | Có                                           | Không                                     | Plan (cover scale)                                                                                       |
| Field types                                | text/paragraph/dropdown/MC/checkbox/T&C/file | + Text line, Email, Phone, URL, Date time | Hợp nhất                                                                                                 |
| Handle URL                                 | Field handle riêng                           | Auto từ form name                         | Plan + cho phép edit                                                                                     |
| Active vs Published                        | Coi như 1                                    | Tách 2 khái niệm                          | **SRS**                                                                                                  |
| Approval auto/manual                       | Có                                           | Có                                        | OK                                                                                                       |
| Status transitions                         | Tự do                                        | SRS có conflict giữa BR và scenario       | **Decision**: APPROVED không đổi về REJECTED; PENDING → APPROVED/REJECTED; REJECTED → APPROVED           |
| Email immutable                            | Không nói rõ                                 | BR-006 bắt buộc                           | **SRS enforce**                                                                                          |
| Phone unique                               | Không có                                     | BR-007 bắt buộc                           | **SRS enforce**                                                                                          |
| Delete App-only vs App+Shopify             | Có                                           | Có                                        | OK                                                                                                       |
| Import / Export                            | Có                                           | Không                                     | Defer P7                                                                                                 |
| Email codes B1-B4                          | B1-B4                                        | Event Type (4 templates cố định)          | Map B1=MERCHANT_NEW_REGISTRATION, B2=CUSTOMER_FORM_SUBMITTED, B3=CUSTOMER_APPROVED, B4=CUSTOMER_REJECTED |
| Variable syntax                            | `{first_name}`                               | `{{ variable_name }}`                     | **SRS**                                                                                                  |
| Rich text editor                           | Không nói                                    | Bắt buộc toolbar đầy đủ                   | **SRS bổ sung**                                                                                          |
| Send test email                            | Không có                                     | UI-003 bắt buộc                           | **SRS bổ sung**                                                                                          |
| Auto-approve sync (tags/tax/note/password) | Có chi tiết                                  | SRS không định nghĩa                      | Plan                                                                                                     |
| SMTP / Klaviyo / queue                     | Có                                           | Không cover                               | Merchant SMTP config làm P5; Klaviyo adapter + queue thật defer P7                                       |
| Shopify Flow trigger                       | Có 3 trigger                                 | Không cover                               | Defer P7                                                                                                 |
| Webhook subs lifecycle                     | Có                                           | Không cover                               | Defer P7                                                                                                 |

---

## 2. Architecture overview

```mermaid
flowchart TB
  subgraph admin [Admin App]
    routesAdmin[Routes app.registration.*]
    components[Components FormBuilder / RegistrationList / Email Settings]
  end
  subgraph proxy [App Proxy]
    routesProxy[Routes api.proxy.*]
  end
  subgraph services [Service Layer]
    formSvc[registration.server]
    emailSvc[registration emails/email.server]
    settingsEmailSvc[settings email service]
    metafieldSvc[metafield.server]
    pageSvc[shopify-page.server]
    translationSvc[translation.server]
    varSvc[variables.server]
    flowSvc[flow.server - stub]
    uploadSvc[upload.server - interface]
    webhookSvc[webhook.server - stub]
  end
  subgraph adapters [Mail Adapters]
    smtp[SMTPAdapter using MerchantEmailSetting]
    klaviyo[KlaviyoAdapter - stub]
  end
  subgraph db [PostgreSQL]
    forms[RegistrationForm]
    customers[B2bCustomer]
    emailSettings[MerchantEmailSetting]
    templates[B2bEmailTemplate]
    translations[FormTranslation]
    logs[MailLog]
    imports[ImportBatch - schema ready]
  end
  subgraph ext [Extensions]
    theme[theme-extension Liquid]
    react[theme-extensions registrationForm React]
    flowExt[flow extension - defer]
  end

  routesAdmin --> components
  routesAdmin --> services
  routesProxy --> services
  services --> db
  settingsEmailSvc --> emailSettings
  emailSvc --> emailSettings
  emailSvc --> adapters
  theme --> react
  routesProxy -. App Proxy submit .- react
```

### Nguyên tắc scale (để defer extras không phải refactor)

- **Adapter pattern** cho mail providers (`MailAdapter` interface) → thêm Klaviyo / Resend / SendGrid sau bằng cách thêm class mới.
- **Strategy pattern** cho file upload (`UploadStrategy` interface) → chunked impl sau, default inline cho file nhỏ (<1MB).
- **Event emitter** nội bộ cho lifecycle events (`form.submitted`, `customer.approved`, `customer.rejected`) → Shopify Flow trigger / webhook listener chỉ là subscriber, không hard-wire vào core flow.
- **Job queue interface** (`JobQueue`) với in-process impl ban đầu → swap sang BullMQ + Redis khi cần.

---

## 3. Phase roadmap

```mermaid
flowchart LR
  P0[P0 Bootstrap infra] --> P1[P1 Model layer]
  P1 --> P2[P2 Form Builder admin]
  P2 --> P3[P3 Storefront React + App Proxy submit]
  P3 --> P4[P4 Registration List admin]
  P4 --> P5[P5 SMTP Settings + Email Management]
  P5 --> P6[P6 Translations]
  P6 --> P7[P7 Extras impl - defer]
```

- **P0 → P6**: làm trong scope này.
- **P7**: chỉ stub/interface, không impl. Khi cần bật → đã có extension point sẵn.

---

## 4. P0 — Bootstrap infra

Trước khi đụng model.

- Cập nhật [prisma/schema.prisma](../prisma/schema.prisma): `provider = "postgresql"`, `url = env("DATABASE_URL")`.
- Thêm `.env.example` với:
  - `DATABASE_URL`
  - `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET`, `SCOPES`
  - `EMAIL_ENCRYPTION_SECRET` — key server-side dùng encrypt/decrypt SMTP password của từng merchant
- Cập nhật [shopify.app.toml](../shopify.app.toml):
  - Hiện scope: `write_products`
  - Mới: `write_products,read_customers,write_customers,read_orders,write_orders,read_content,write_content,read_themes,write_themes,read_files,write_files,read_translations,write_translations,read_locales`
  - Thêm `[app_proxy]` block: `url = "https://<host>/api/proxy"`, `subpath = "wi-b2b"`, `prefix = "apps"` để storefront public URL `/apps/wi-b2b/*` được Shopify forward vào backend route `/api/proxy/*`.
  - Thêm `[[webhooks.subscriptions]]` cho `app/subscriptions/update` + GDPR (`customers/data_request`, `customers/redact`, `shop/redact`)
- Cài deps:
  - `nodemailer` + `@types/nodemailer` — SMTP
  - `quill` — rich text editor cho email body (chốt reuse hướng app cũ để triển khai P5 nhanh; không dùng song song Tiptap)
  - `papaparse` + `@types/papaparse` — CSV cho import/export (defer dùng P7)
  - `zod` — validation
  - `dayjs` — date handling
- Update [app/shopify.server.ts](../app/shopify.server.ts) `afterAuth` hook:
  1. `prisma.merchant.upsert({ where: { shop }, create: { shop, ... }, update: { isInstalled: true, reinstalledAt: new Date() } })`
  2. Fetch shop info từ Admin GraphQL `query { shop { name, email, ownerEmail, timezoneAbbreviation, countryCode } }` → cache vào `Merchant`
  3. Generate `storefrontAccessToken` qua Admin GraphQL `storefrontAccessTokenCreate` (chỉ khi `merchant.storefrontAccessToken == null`) → save
  4. Gọi `ensureDefaultTemplates(shop)` (P5) seed 4 email templates
- Run `prisma migrate dev --name init_b2b_schema`.

---

## 5. P1 — Model layer (Prisma)

File: [prisma/schema.prisma](../prisma/schema.prisma)

### 5.1 Enums

```prisma
/// Trang thai cua RegistrationForm. Chi ACTIVE moi accessible tren storefront (SRS US-01 BR-001).
enum FormStatus { ACTIVE INACTIVE }

/// Loai template form. BASIC = 1 step, MULTI_STEP = wizard nhieu step.
enum FormTemplate { BASIC MULTI_STEP }

/// Che do duyet sau khi customer submit. AUTO = upsert Shopify customer ngay; MANUAL = merchant review trong Registration List.
enum ApprovalMode { AUTO MANUAL }

/// Trang thai 1 submission (B2bCustomer). Transition theo SRS US-02 BR-004/005.
enum SubmissionStatus { PENDING APPROVED REJECTED }

/// 4 loai email template cua B2B registration lifecycle (SRS US-03).
enum EmailTemplateType {
  MERCHANT_NEW_REGISTRATION  // B1: notify merchant khi customer submit
  CUSTOMER_FORM_SUBMITTED    // B2: ack tu dong gui customer
  CUSTOMER_APPROVED          // B3: gui customer khi duoc approve
  CUSTOMER_REJECTED          // B4: gui customer khi bi reject
}

/// Trang thai 1 email trong MailLog.
enum MailStatus { QUEUED SENT FAILED }

/// Trang thai 1 ImportBatch.
enum ImportStatus { PROCESSING COMPLETED FAILED }

/// Plan billing cua merchant. Schema-ready, enforce defer.
enum SubscriptionPlan { FREE BASIC PRO ENTERPRISE }
```

### 5.2 Model: `Merchant`

Shop-level config + cache. **Persist qua install/uninstall** — không xoá row khi uninstall, chỉ set `isInstalled = false` để reinstall phục hồi config.

```prisma
/// Cau hinh + cache shop-level. 1 row / shop. Persist qua install / uninstall de reinstall phuc hoi config.
model Merchant {
  id                    String           @id @default(cuid())
  shop                  String           @unique  // myshopify.com domain, natural key cho moi bang khac
  name                  String?                   // cache shop name -> variable {{ store_name }}
  email                 String?                   // shop email -> variable {{ store_email }} + B1 default recipient
  shopOwner             String?                   // ten owner, dung cho support context
  country               String?                   // ISO code, format dia chi customer
  timezone              String?                   // IANA tz, hien thi createdAt cua submission dung gio shop
  isInstalled           Boolean          @default(true)  // false khi uninstall webhook fire, true khi reinstall
  installedAt           DateTime         @default(now())
  uninstalledAt         DateTime?
  reinstalledAt         DateTime?
  subscriptionPlan      SubscriptionPlan @default(FREE)  // limit forms/emails theo tier; enforce defer
  shopifyPlan           String?                   // shopify pricing tier (basic/shopify/advanced/plus) tu Admin API
  storefrontAccessToken String?                   // BAT BUOC cho upsertShopifyCustomer goi Storefront customerCreate
  klaviyoApiKey         String?                   // P7: neu set, pickAdapter() uu tien KlaviyoAdapter thay SMTP
  crispEmails           String[]                  // admin email phu, CC vao B1 ngoai merchant.email
  emailCount            Int              @default(0)        // so email da gui thang nay, reset boi cron
  emailCountResetDate   DateTime         @default(now())    // moc reset gan nhat
  otherSettings         Json?                     // catch-all extension point, them flag khong can migration
  createdAt             DateTime         @default(now())
  updatedAt             DateTime         @updatedAt
  @@index([isInstalled])
}
```

Mục đích từng field:

| Field                                                          | Dùng để                                                                                                       |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `shop`                                                         | Foreign key reference từ mọi bảng khác                                                                        |
| `name`, `email`, `shopOwner`, `country`, `timezone`            | Cache shop info → tránh gọi Admin API mỗi request. Map sang variables `{{ store_name }}`, `{{ store_email }}` |
| `isInstalled`, `installedAt`, `uninstalledAt`, `reinstalledAt` | Audit lifecycle, dùng cho webhook subs deactivate/reactivate (P7)                                             |
| `subscriptionPlan`, `shopifyPlan`                              | Plan limit check (form count limit, email quota); schema sẵn, enforce defer                                   |
| `storefrontAccessToken`                                        | **Bắt buộc** cho `upsertShopifyCustomer()` gọi Storefront API `customerCreate`. Generate 1 lần khi install.   |
| `klaviyoApiKey`                                                | P7 — khi set, `pickAdapter()` ưu tiên `KlaviyoAdapter` thay vì SMTP                                           |
| `crispEmails`                                                  | Danh sách email admin phụ, CC vào B1 ngoài `merchant.email`                                                   |
| `emailCount`, `emailCountResetDate`                            | Quota check trước khi gửi B2/B3/B4 (theo plan tier)                                                           |
| `otherSettings` (Json)                                         | Catch-all extension point — scale thêm flag không cần migration                                               |

### 5.3 Model: `RegistrationForm`

Map US-01 + plan section 4.

```prisma
/// 1 form dang ky B2B do merchant tao. Moi form gan voi 1 Shopify Page (handle). Cau hinh fields/rules/appearance/approval/i18n.
model RegistrationForm {
  id                  String       @id @default(cuid())
  shop                String                       // FK logic ve Merchant.shop
  formName            String                       // ten noi bo cho merchant phan biet
  title               String?                      // tieu de hien thi storefront
  subTitle            String?
  status              FormStatus   @default(INACTIVE)  // ACTIVE/INACTIVE (SRS BR-001)
  published           Boolean      @default(false)     // Shopify Page da tao va visible chua (SRS phan biet voi status)
  lastStatus          FormStatus?                  // luu status truoc khi webhook subs deactivate, dung khi reactivate
  template            FormTemplate @default(BASIC)
  ctaButton           String       @default("Submit")
  previousButton      String       @default("Previous")  // fix typo "previosButton" cua plan cu
  nextButton          String       @default("Next")
  submitMessage       String?                      // message sau submit thanh cong
  handle              String                       // Shopify Page handle, URL /pages/{handle}
  pageId              String?                      // Shopify Page GID, ownerId cua page metafield
  approval            ApprovalMode @default(MANUAL)
  exemptTax           Boolean      @default(false) // auto set taxExempt khi approve
  autoTag             Boolean      @default(false) // toggle co apply customerTags hay khong
  customerTags        String[]                     // tags merge vao Shopify customer khi approve
  questions           Json                         // Question[] - cau truc trong app/utils/interfaces/registration.ts
  rules               Json                         // Rule[] - conditional logic show/hide field
  appearanceSettings  Json                         // theme: font, color, layout, header/footer align
  schemaVersion       Int          @default(1)     // version cua JSON contract (questions/rules/appearance), dung de migrate lazy khi schema evolve
  createdAt           DateTime     @default(now())
  updatedAt           DateTime     @updatedAt      // dung de verify form freshness khi submit
  submissions         B2bCustomer[]
  translations        FormTranslation[]
  @@unique([shop, handle])                         // handle phai unique trong shop (SRS BR-004)
  @@index([shop, status])
  @@index([shop, published])
}
```

Lưu ý:

- Tách `status` (Active/Inactive) khỏi `published` (Shopify Page exists & visible) theo SRS US-01 BR-001.
- `lastStatus` giữ cho webhook subscription deactivate/reactivate (P7).
- Fix typo: `previosButton` → `previousButton`.

### 5.4 Model: `B2bCustomer`

Map US-02 + plan section 4.

```prisma
/// 1 submission cua customer = 1 ban dang ky B2B. Tao boi storefront submit hoac merchant add/import manual.
model B2bCustomer {
  id                String           @id @default(cuid())
  shop              String
  email             String                          // BAT BUOC, immutable sau khi tao (SRS BR-006)
  phone             String?                         // unique trong shop neu collect (SRS BR-007)
  firstName         String?                         // map tu answer co saveAs="firstName"
  lastName          String?
  company           String?                         // map tu field "Name" trong company information hoac saveAs="company"
  address           String?
  country           String?
  taxId             String?
  businessType      String?
  message           String?
  status            SubmissionStatus @default(PENDING)
  answers           Json                            // QuestionAnswer[] - raw submitted values
  formSnapshot      Json                            // snapshot form tai thoi diem submit, gom questions/rules + approval config
  schemaVersion     Int              @default(1)    // version cua answers + formSnapshot contract, migrate lazy
  shopifyCustomerId String?                         // GID, set sau khi upsert sang Shopify (approve)
  appliedTags       String[]                         // tags app da apply thanh cong khi approve; dung de go an toan delete-on-app
  formId            String?
  form              RegistrationForm? @relation(fields: [formId], references: [id], onDelete: SetNull)
  importBatchId     String?                         // null neu submit qua form, set neu import CSV
  importBatch       ImportBatch?      @relation(fields: [importBatchId], references: [id], onDelete: SetNull)
  createdAt         DateTime         @default(now())
  updatedAt         DateTime         @updatedAt
  @@unique([shop, email])                           // 1 email chi co 1 submission / shop
  @@unique([shop, phone])
  @@index([shop, status])                           // filter list theo status
  @@index([shop, createdAt])                        // sort list theo thoi gian
  @@index([formId])                                 // count submissions per form
}
```

Constraints theo SRS US-02 BR-006/007:

- Email + phone unique trong shop.
- Email immutable: enforce ở service `updateCustomer()` (strip field `email` khỏi payload, throw nếu client cố sửa).
- `formSnapshot` không được overwrite khi edit customer. Nó là lịch sử form tại thời điểm submit/manual add/import.
- `appliedTags` chỉ set sau khi Shopify update tags thành công; delete-on-app dùng field này thay vì suy luận lại từ form hiện tại.

### 5.5 Model: `B2bEmailTemplate`

Map US-03 + plan section 4.

```prisma
/// 4 templates fixed per shop (1 per EmailTemplateType). Seed khi shop install/upgrade. Merchant chi edit subject/body/active; KHONG tao moi.
model B2bEmailTemplate {
  id        String            @id @default(cuid())
  shop      String
  type      EmailTemplateType                       // 1 trong 4 loai B1/B2/B3/B4
  toEmails  String[]                                // chi dung cho MERCHANT_NEW_REGISTRATION (B1); customer templates ignore
  ccEmails  String[]                                // chi dung cho B1
  subject   String                                  // ho tro variable {{ var }} (SRS BR-003 required)
  bodyHtml  String                                  // rich text HTML, ho tro variable + toolbar (SRS UI-007)
  active    Boolean           @default(true)        // BR-001: chi Active moi duoc gui
  schemaVersion Int           @default(1)           // version cua bodyHtml + variable contract, migrate lazy khi them variable moi
  createdAt DateTime          @default(now())
  updatedAt DateTime          @updatedAt
  @@unique([shop, type])                            // moi shop chi 1 template per type
  @@index([shop, active])
}
```

- 4 templates fixed per shop, seed khi merchant install/upgrade.
- `toEmails` + `ccEmails` chỉ dùng cho `MERCHANT_NEW_REGISTRATION`. Customer templates ignore.

### 5.6 Model: `MerchantEmailSetting`

Merchant tự cấu hình SMTP theo tài liệu hướng dẫn. Config là shop-level, tách riêng khỏi `Merchant` để không làm model Merchant phình ra và để dễ xoay sang provider khác sau này.

```prisma
/// SMTP config cua merchant. 1 row / shop. Password luu encrypted, khong luu plaintext.
model MerchantEmailSetting {
  id              String   @id @default(cuid())
  shop            String   @unique
  senderEmail     String   // From email hien thi voi customer/merchant
  senderName      String   // From name, default co the la {{ store_name }}
  replyToEmail    String   // Reply-To
  smtpUsername    String   // Username/email address cua SMTP provider
  smtpPasswordEnc String   // encrypted password/app password
  smtpHost        String
  smtpPort        Int
  smtpEncryption  String   @default("TLS") // NONE | SSL | TLS
  secure          Boolean  @default(true)
  lastTestedAt    DateTime?
  lastTestStatus  String?
  lastTestError   String?
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  @@index([shop])
}
```

Rules:

- Không dùng SMTP global env cho mail merchant-facing. Mỗi merchant tự cấu hình SMTP.
- `smtpPasswordEnc` phải encrypt/decrypt server-side bằng `EMAIL_ENCRYPTION_SECRET`.
- UI không bao giờ trả password thật về client. Khi đã lưu, chỉ trả flag `hasPassword: true`.
- Nếu merchant chưa cấu hình SMTP, email workflow phải skip có kiểm soát và ghi log/warning, không làm fail submit/approve/reject.

### 5.7 Model: `FormTranslation`

```prisma
/// Ban dich form sang 1 ngon ngu. 1 form -> N FormTranslation, moi locale 1 row. Sync sang Shopify Metafield Translation.
model FormTranslation {
  id     String @id @default(cuid())
  formId String
  locale String                                     // BCP-47 code: "en", "fr", "vi", "ja-JP"...
  data   Json                                       // { "title": "...", "questions.1.label": "..." }
  form   RegistrationForm @relation(fields: [formId], references: [id], onDelete: Cascade)
  @@unique([formId, locale])
}
```

### 5.8 Model: `MailLog`

Audit log moi email gui di. 1 row / lan goi `sendB2bEmail()`. Phuc vu debug, GDPR export, analytics, quota tracking, retry/replay.

```prisma
/// Audit log moi email da/dang/co attempt gui. Insert khi enqueue, update khi adapter return.
model MailLog {
  id           String            @id @default(cuid())
  shop         String
  templateType EmailTemplateType                    // loai email da gui
  recipient    String                               // email nguoi nhan (resolve sau khi pick To)
  subject      String                               // subject sau khi resolve variables, de debug noi dung that
  status       MailStatus                           // QUEUED -> SENT/FAILED
  provider     String                               // "smtp" | "klaviyo" | provider name khac
  error        String?                              // message loi neu FAILED, dung debug
  customerId   String?                              // FK logic ve B2bCustomer.id; null cho test email
  createdAt    DateTime          @default(now())    // index theo createdAt de retention policy xoa log cu
  @@index([shop, createdAt])                        // query "tat ca email shop nay 30 ngay gan day"
  @@index([customerId])                             // query "tat ca email gui customer X" cho GDPR
}
```

### 5.9 Model: `ImportBatch` (defer impl)

Track 1 lan merchant import CSV customers. Schema ready de P7 chi can implement worker + UI, KHONG phai migrate production DB.

```prisma
/// 1 batch import customers tu CSV. Track progress (success/failure count) cho background job + error report.
model ImportBatch {
  id            String       @id @default(cuid())
  shop          String
  fileName      String                              // ten file goc merchant upload, hien thi history
  status        ImportStatus                        // PROCESSING -> COMPLETED/FAILED
  total         Int                                 // tong so row trong CSV
  successCount  Int          @default(0)            // update incremental khi worker xu ly
  failureCount  Int          @default(0)
  errors        Json?                               // [{ row: N, field: "phone", error: "duplicate" }, ...]
  customers     B2bCustomer[]                       // back-relation: tat ca customer thuoc batch
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt
  @@index([shop, createdAt])                        // list import history
}
```

### 5.10 TypeScript contracts

**Single source of truth**: Zod schemas trong `app/utils/schemas/registration.ts` là canonical (Section 5.11). File `app/utils/interfaces/registration.ts` chỉ **re-export** types + constants từ schemas, KHÔNG re-define để tránh drift.

File: `app/utils/interfaces/registration.ts`

```ts
// Re-export types inferred từ Zod schemas (single source of truth)
export type {
  DisplayQuestionType,
  InputQuestionType,
  QuestionType,
  TextLineQuestion,
  InputQuestion,
  Question,
  ConditionOperator,
  Rule,
  QuestionAnswer,
} from "../schemas/registration";

// Re-export type guards + validators
export {
  isInputQuestionType,
  isInputQuestion,
  validatePublishableForm,
  validateRulesAgainstQuestions,
  validateAnswersAgainstForm,
  validateUniqueQuestionIds,
} from "../schemas/registration";

// Const arrays (derive từ Zod enum .options để khỏi maintain 2 chỗ)
import {
  InputQuestionTypeSchema,
  DisplayQuestionTypeSchema,
} from "../schemas/registration";
export const INPUT_QUESTION_TYPES = InputQuestionTypeSchema.options;
export const DISPLAY_QUESTION_TYPES = DisplayQuestionTypeSchema.options;
```

Lưu ý:

- `textLine` là display element theo SRS: render title/alignment, không có `label`, không `required`, không `saveAs`, không validate, không submit answer.
- `textLine` có thể là target của conditional rule để show/hide đoạn text, nhưng không được dùng làm source condition vì không có answer value.
- Fix typo `previosButton` → `previousButton`. Operator dùng `isNot` thống nhất (theo storefront plan cũ).
- KHÔNG re-define types ở file này — chỉ re-export từ schemas. Bug `notIs` vs `isNot` plan cũ là do duplicate type definitions; design này loại bỏ vĩnh viễn.

### 5.11 Zod schema gateway (defensive validation cho JSON fields)

File: `app/utils/schemas/registration.ts`

**Mục đích**: JSON fields (`questions`, `rules`, `appearanceSettings`, `answers`, `formSnapshot`) không có DB-level constraint. Mọi I/O JSON phải đi qua Zod để enforce type contract — chống bug type drift (`notIs` vs `isNot`), inject arbitrary data từ storefront, typo silent fail.

```ts
import { z } from "zod";

// Enum schemas - single source of truth cho danh sách types
export const InputQuestionTypeSchema = z.enum([
  "textResponse",
  "paragraph",
  "email",
  "phone",
  "url",
  "multipleChoice",
  "checkbox",
  "dropdown",
  "termAndCondition",
  "fileUpload",
  "dateTime",
]);

export const DisplayQuestionTypeSchema = z.enum(["textLine"]);

export const QuestionTypeSchema = z.enum([
  ...DisplayQuestionTypeSchema.options,
  ...InputQuestionTypeSchema.options,
] as const);

const ColumnWidthSchema = z.union([
  z.literal(33),
  z.literal(50),
  z.literal(100),
]);

export const TextLineQuestionSchema = z.object({
  id: z.number().int(),
  type: z.literal("textLine"),
  step: z.number().int().positive().optional(),
  config: z
    .object({
      title: z.string().min(1),
      alignment: z.enum(["left", "center", "right"]).optional(),
      columnWidth: ColumnWidthSchema.optional(),
    })
    .passthrough(), // forward-compat: cho phep them field cho display element ve sau
});

export const InputQuestionConfigSchema = z
  .object({
    label: z.string().min(1),
    description: z.string().optional(),
    placeholder: z.string().optional(),
    required: z.boolean().optional(),
    saveAs: z.string().optional(),
    columnWidth: ColumnWidthSchema.optional(),
    options: z
      .array(
        z.object({
          value: z.string(),
          isDefault: z.boolean().optional(),
          position: z.number().int(),
        }),
      )
      .optional(),
    maxLines: z.number().int().positive().optional(),
    allowMultiple: z.boolean().optional(),
    buttonText: z.string().optional(),
    dateFormat: z.string().optional(),
    timeFormat: z.string().optional(),
    showDate: z.boolean().optional(),
    showTime: z.boolean().optional(),
    richText: z.string().optional(),
  })
  .passthrough(); // cho phep extra keys forward-compat

export const InputQuestionSchema = z
  .object({
    id: z.number().int(),
    type: InputQuestionTypeSchema,
    step: z.number().int().positive().optional(),
    config: InputQuestionConfigSchema,
  })
  .superRefine((question, ctx) => {
    // Choice-based fields must contain at least one option (SRS BR-006).
    if (
      ["multipleChoice", "checkbox", "dropdown"].includes(question.type) &&
      (!question.config.options || question.config.options.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["config", "options"],
        message: "Choice-based elements must contain at least one option",
      });
    }
  });

export const QuestionSchema = z.discriminatedUnion("type", [
  TextLineQuestionSchema,
  InputQuestionSchema,
]);

export const ConditionOperatorSchema = z.enum([
  "contain",
  "notContain",
  "is",
  "isNot",
]);

export const RuleSchema = z.object({
  id: z.number().int(),
  logic: z.enum(["all", "any"]),
  conditions: z.array(
    z.object({
      questionId: z.number().int(),
      operator: ConditionOperatorSchema,
      value: z.unknown(),
    }),
  ),
  action: z.enum(["show", "hide"]),
  targetQuestionId: z.number().int(),
});

export const QuestionAnswerSchema = z.object({
  id: z.number().int(),
  value: z.unknown(),
  urls: z.array(z.string().url()).optional(),
});

export const QuestionsArraySchema = z.array(QuestionSchema);
export const RulesArraySchema = z.array(RuleSchema);
export const AnswersArraySchema = z.array(QuestionAnswerSchema);

// Inferred types - single source of truth (interfaces/registration.ts re-export)
export type DisplayQuestionType = z.infer<typeof DisplayQuestionTypeSchema>;
export type InputQuestionType = z.infer<typeof InputQuestionTypeSchema>;
export type QuestionType = z.infer<typeof QuestionTypeSchema>;
export type TextLineQuestion = z.infer<typeof TextLineQuestionSchema>;
export type InputQuestion = z.infer<typeof InputQuestionSchema>;
export type Question = z.infer<typeof QuestionSchema>;
export type ConditionOperator = z.infer<typeof ConditionOperatorSchema>;
export type Rule = z.infer<typeof RuleSchema>;
export type QuestionAnswer = z.infer<typeof QuestionAnswerSchema>;

// Type guards (Set lookup O(1), nhanh hon safeParse 100x cho hot path)
const INPUT_TYPES_SET = new Set<InputQuestionType>(
  InputQuestionTypeSchema.options,
);

export const isInputQuestionType = (type: string): type is InputQuestionType =>
  INPUT_TYPES_SET.has(type as InputQuestionType);

export const isInputQuestion = (
  question: Question,
): question is InputQuestion => isInputQuestionType(question.type);

// Per-question-type answer value schemas
const AnswerValueSchemaByType: Record<InputQuestionType, z.ZodTypeAny> = {
  textResponse: z.string().max(500),
  paragraph: z.string().max(5000),
  email: z.string().email(),
  phone: z.string().regex(/^[+\d\s()-]{6,20}$/, "Invalid phone format"),
  url: z.string().url(),
  multipleChoice: z.string(), // must be 1 option value (check sau)
  dropdown: z.string(), // must be 1 option value (check sau)
  checkbox: z.array(z.string()), // each must be option value (check sau)
  termAndCondition: z.boolean(),
  fileUpload: z.array(z.string().url()), // P3 inline upload tra ve URLs
  dateTime: z.string().datetime(),
};

// Validators
export function validateUniqueQuestionIds(
  questions: z.infer<typeof QuestionsArraySchema>,
) {
  const seen = new Set<number>();
  for (const q of questions) {
    if (seen.has(q.id)) {
      throw new Error(`Duplicate question id: ${q.id}`);
    }
    seen.add(q.id);
  }
}

export function validatePublishableForm(
  questions: z.infer<typeof QuestionsArraySchema>,
) {
  // SRS BR-002: at least 1 input field truoc khi publish (textLine khong tinh)
  if (!questions.some((q) => isInputQuestionType(q.type))) {
    throw new Error(
      "Form must contain at least one input field before publishing",
    );
  }
}

export function validateRulesAgainstQuestions(
  questions: z.infer<typeof QuestionsArraySchema>,
  rules: z.infer<typeof RulesArraySchema>,
) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  for (const rule of rules) {
    if (!byId.has(rule.targetQuestionId)) {
      throw new Error(
        `Rule targetQuestionId ${rule.targetQuestionId} not found`,
      );
    }
    for (const condition of rule.conditions) {
      const source = byId.get(condition.questionId);
      if (!source) {
        throw new Error(
          `Rule condition questionId ${condition.questionId} not found`,
        );
      }
      if (!isInputQuestionType(source.type)) {
        throw new Error(
          "textLine/display elements cannot be used as condition source",
        );
      }
    }
  }
}

// Check 1 answer co value hop le voi question type
function validateAnswerValueByQuestionType(
  question: InputQuestion,
  answer: z.infer<typeof QuestionAnswerSchema>,
) {
  // 1. Shape check via Zod schema per type
  AnswerValueSchemaByType[question.type].parse(answer.value);

  // 2. Choice validation - value phai nam trong options
  if (question.type === "multipleChoice" || question.type === "dropdown") {
    const validOptions = (question.config.options ?? []).map((o) => o.value);
    if (!validOptions.includes(answer.value as string)) {
      throw new Error(
        `Invalid option for question ${question.id}: ${answer.value}`,
      );
    }
  }
  if (question.type === "checkbox") {
    const validOptions = new Set(
      (question.config.options ?? []).map((o) => o.value),
    );
    for (const v of answer.value as string[]) {
      if (!validOptions.has(v)) {
        throw new Error(
          `Invalid checkbox option for question ${question.id}: ${v}`,
        );
      }
    }
  }
}

// Helper: check value co rong khong (cho required validation)
function isAnswerEmpty(value: unknown): boolean {
  if (value == null || value === "") return true;
  if (Array.isArray(value) && value.length === 0) return true;
  return false;
}

// Helper: resolve question visibility tu conditional rules (don gian, expand sau)
// Storefront va backend dung cung helper de visibility judgment khop nhau
export function isQuestionVisible(
  questionId: number,
  questions: z.infer<typeof QuestionsArraySchema>,
  rules: z.infer<typeof RulesArraySchema>,
  answers: z.infer<typeof AnswersArraySchema>,
): boolean {
  const answersById = new Map(answers.map((a) => [a.id, a.value]));
  const applicableRules = rules.filter(
    (r) => r.targetQuestionId === questionId,
  );
  if (applicableRules.length === 0) return true; // default visible

  for (const rule of applicableRules) {
    const checker = rule.logic === "all" ? "every" : "some";
    const conditionMet = rule.conditions[checker]((c) => {
      const value = answersById.get(c.questionId);
      switch (c.operator) {
        case "is":
          return value === c.value;
        case "isNot":
          return value !== c.value;
        case "contain":
          return String(value ?? "").includes(String(c.value));
        case "notContain":
          return !String(value ?? "").includes(String(c.value));
      }
    });
    const result = rule.action === "show" ? conditionMet : !conditionMet;
    if (!result) return false; // any rule says hide -> hidden
  }
  return true;
}

export function validateAnswersAgainstForm(
  questions: z.infer<typeof QuestionsArraySchema>,
  rules: z.infer<typeof RulesArraySchema>,
  answers: z.infer<typeof AnswersArraySchema>,
) {
  const answersById = new Map(answers.map((a) => [a.id, a]));
  const inputQuestions = questions.filter(isInputQuestion);
  const inputById = new Map(inputQuestions.map((q) => [q.id, q]));

  // 1. Check moi required input field VISIBLE deu co answer (skip required check
  //    cho question bi conditional rule an di)
  for (const q of inputQuestions) {
    if (!q.config.required) continue;
    const visible = isQuestionVisible(q.id, questions, rules, answers);
    if (!visible) continue;
    const answer = answersById.get(q.id);
    if (!answer || isAnswerEmpty(answer.value)) {
      throw new Error(`Required answer missing for question ${q.id}`);
    }
  }

  // 2. Check moi answer tro toi input question hop le + value shape OK
  for (const answer of answers) {
    const question = inputById.get(answer.id);
    if (!question) {
      throw new Error(
        `Answer references non-input or unknown question ${answer.id}`,
      );
    }
    validateAnswerValueByQuestionType(question, answer);
  }
}
```

### Gateway usage pattern

**Write (admin save form)**:

```ts
// app/services/registration.server.ts
import {
  QuestionsArraySchema,
  RulesArraySchema,
  validateUniqueQuestionIds,
  validateRulesAgainstQuestions,
  validatePublishableForm,
} from "~/utils/schemas/registration";

export async function updateForm(shop: string, id: string, input: unknown) {
  const parsed = z
    .object({
      formName: z.string(),
      questions: QuestionsArraySchema,
      rules: RulesArraySchema,
      published: z.boolean().optional(),
      // ...
    })
    .parse(input); // throw ZodError neu invalid -> route handler tra 400

  validateUniqueQuestionIds(parsed.questions); // chong duplicate id breaks rules + answers
  validateRulesAgainstQuestions(parsed.questions, parsed.rules);

  if (parsed.published) {
    validatePublishableForm(parsed.questions); // SRS BR-002: textLine khong tinh la input
  }

  const existing = await prisma.registrationForm.findFirst({
    where: { id, shop },
  });
  if (!existing) throw new Error("Form not found");

  return prisma.registrationForm.update({
    where: { id },
    data: parsed,
  });
}
```

**Read (storefront submit, admin load form)**:

```ts
export async function getFormById(shop: string, id: string) {
  const row = await prisma.registrationForm.findFirst({ where: { id, shop } });
  if (!row) return null;

  // Validate JSON khi doc tu DB -> catch corrupt data, log alert
  const questions = QuestionsArraySchema.parse(row.questions);
  const rules = RulesArraySchema.parse(row.rules);

  return { ...row, questions, rules };
}
```

**Submit (App Proxy)**:

```ts
// app/routes/api.proxy.register.ts
import { validateAnswersAgainstForm } from "~/utils/schemas/registration";

const submitSchema = z.object({
  form: z.object({ id: z.string(), updatedAt: z.string().datetime() }),
  questions: AnswersArraySchema,
});
const body = submitSchema.parse(await request.json()); // hard fail neu storefront gui rac

const form = await getFormById(shop, body.form.id);
// Validator chay 3 check:
// 1. Required VISIBLE input field deu co answer (skip neu conditional rule an di)
// 2. Answer khong tro toi textLine/display element hoac question khong ton tai
// 3. Value moi answer match shape + format theo question type (email/phone/url/dateTime/choice)
validateAnswersAgainstForm(form.questions, form.rules, body.questions);
```

### Migration helpers (cho `schemaVersion`)

File: `app/utils/schemas/migrations.ts`

```ts
import type { RegistrationForm } from "@prisma/client";

const CURRENT_FORM_SCHEMA_VERSION = 1;

export function migrateForm(form: RegistrationForm): RegistrationForm {
  let v = form.schemaVersion;
  let data = form;
  if (v === 1) {
    /* no-op, current */
  }
  // Khi co v2:
  // if (v === 1) { data = migrateFormV1ToV2(data); v = 2; }
  // if (v === 2) { data = migrateFormV2ToV3(data); v = 3; }
  return { ...data, schemaVersion: v };
}
```

Pattern: read-time lazy migration. Khi save, write với `schemaVersion = CURRENT_FORM_SCHEMA_VERSION`.

### Quy ước

- **Mọi service function** load JSON từ DB → gọi `migrateForm()` → gọi `.parse()`.
- **Mọi service function** ghi JSON → gọi `.parse()` để verify shape trước khi `prisma.update()`.
- **Route handlers** parse `request.json()` qua schema trước khi forward vào service.
- **Storefront React** parse `window.wiB2bRegistrationFormData` qua shared storefront types/schema helpers.

### GIN index trên jsonb (defer)

Không thêm ở P1. Khi P7 build analytics hoặc merchant complain query trên `answers` chậm, thêm:

```sql
CREATE INDEX CONCURRENTLY registrationform_questions_gin ON "RegistrationForm" USING gin (questions);
CREATE INDEX CONCURRENTLY b2bcustomer_answers_gin ON "B2bCustomer" USING gin (answers);
```

`CONCURRENTLY` để không lock table trên production.

---

## 6. P2 — Form Builder admin

### Routes (file-based, `flatRoutes()`)

- `app/routes/app.registration._index.tsx` — landing trang Registration trong Admin
- `app/routes/app.registration.template.tsx` — chọn template basic / multi-step
- `app/routes/app.registration.forms.tsx` — list forms, toggle active/inactive, delete
- `app/routes/app.registration.forms_.$id.tsx` — create / edit form chi tiết

### Services tạo mới

- `app/features/registration/forms/registration-form.server.ts`:
  - `getAllForms(shop)`
  - `getFormById(shop, id)`
  - `createForm(shop, input)`
  - `updateForm(shop, id, input, { updateHandle })`
  - `deleteForm(shop, id)`
  - `toggleFormStatus(shop, id, status)`
  - `publishForm(shop, id)` / `unpublishForm(shop, id)`
- `app/services/shopify-page.server.ts`:
  - `upsertPage(admin, { handle, title, body })`
  - `deletePage(admin, pageId)`
  - `checkDuplicatePageHandle(admin, handle, excludePageId?)`
  - `updatePageMetafield(admin, pageGid, { type, form })`
- `app/services/metafield.server.ts`:
  - `upsertAppMetafield(admin, { namespace, key, type, value })`
  - **Chỉ ghi 1 key duy nhất** `setting.registration-forms` (fix lỗi 2 key trong plan cũ)

### Components

- `app/features/registration/forms/components/LeftSide.tsx` — palette + drag fields
- `app/features/registration/forms/components/RightSide.tsx` — preview
- `app/features/registration/forms/components/SettingTab.tsx` — handle / approval / tag / tax
- `app/features/registration/forms/components/CustomTab.tsx` — question config
- `app/features/registration/forms/components/AppearanceTab.tsx`
- `app/features/registration/forms/components/ConditionalModal.tsx`
- `app/features/registration/components/RegistrationFormBuilderCard.tsx`
- `app/features/registration/components/RegistrationManagementCard.tsx`

### Save form flow (US-01 acceptance)

1. Authenticate admin.
2. Parse `{ data, translations, updateHandle, pageId }`.
3. `checkDuplicatePageHandle()` → nếu duplicate trả `success: false, ec: 701`.
4. Validate ≥1 input trước publish (SRS BR-002): dùng `isInputQuestionType()`, không tính `textLine`.
5. Nếu `id === "new"`:
   - Tạo `RegistrationForm`, enqueue `FORM_STOREFRONT_SYNC`.
   - Worker upsert Shopify Page bằng `upsertPage({ handle, title, body })`, không dùng template suffix thủ công trong P3/P4 hiện tại.
   - Tạo `prisma.registrationForm.create()`.
6. Nếu edit:
   - Update DB.
   - Nếu có thay đổi ảnh hưởng storefront, enqueue `FORM_STOREFRONT_SYNC`.
7. Nếu có translations: P6 xử lý.
8. Update parallel:
   - Worker `updatePageMetafield(admin, pageId, { type: "registration", form })`
   - Worker `upsertRegistrationFormsMetafield()` vào app metafield `setting.registration-forms`
9. Return `{ success: true }` hoặc `{ success: false, ec, error }`.

### Acceptance check (SRS US-01)

- UI-002 toggle status, UI-004 approval, UI-005 tags, UI-006 tax, UI-009 copy URL, UI-010 element actions, UI-011 drag drop, UI-015/016 input config + required, UI-017–020 choice options + default, UI-021/022 T&C rich text + link, UI-023 file upload config, UI-024 datetime config.
- BR-002 require ≥1 input trước publish.
- `textLine` là display element: được drag/drop, edit, duplicate, move, delete như element khác; chỉ render title/alignment và không tính là input.
- BR-004 unique URL trong store.
- EC-004 unsaved exit warning.

---

## 7. P3 — Storefront React + App Proxy submit

### Extensions

- `extensions/wi-b2b-registration/snippets/registration-form.liquid` — render via Shopify Page (đọc `page.metafields['wi-b2b'].config`, fallback legacy `snap-b2b`)
- `extensions/wi-b2b-registration/blocks/registration-form.liquid` — render via theme editor (đọc `app.metafields.setting['registration-forms']`)
- `theme-extensions/registrationForm/vite.config.js` — Vite UMD build
- `theme-extensions/registrationForm/src/index.tsx` — mount React vào DOM
- `theme-extensions/registrationForm/src/components/RegistrationForm.tsx`
- `theme-extensions/registrationForm/src/components/FormField.tsx` + `inputs/` (TextInput, ParagraphInput, DropdownInput, MultipleChoiceInput, CheckboxInput, TermAndConditionInput, FileUpload, DateTimeInput)
- `theme-extensions/registrationForm/src/types.ts`
- `theme-extensions/registrationForm/src/styles/registration-form.css`

Build output: `extensions/wi-b2b-registration/assets/registration-form-react.js`.

Storefront set:

```js
window.wiB2bRegistrationFormData = {
  currentForm: form,
  submitUrl: "/apps/wi-b2b/register",
};
```

Container: `<div id="wi-b2b-registration-form"></div>`.

### App Proxy routes

- `app/routes/api.proxy.register.ts`:
  - `authenticate.public.appProxy(request)`
  - Verify form `id + updatedAt` (form freshness)
  - Check duplicate email → return `{ success: false, ec: 700, msg: ... }`
  - Check duplicate phone (US-02 BR-007) → return `{ success: false, ec: 702, msg: ... }`
  - Create `B2bCustomer` (status PENDING)
    - `formId = form.id`
    - `answers = submitted QuestionAnswer[]`
    - Denormalize profile fields từ answers: `email`, `phone`, `firstName`, `lastName`, `company`, `address`, `country`, `taxId`, `businessType`, `message`
    - `formSnapshot` phải lưu contract tối thiểu:
      - `id`, `updatedAt`, `title`, `subTitle`
      - `questions`, `rules`, `appearanceSettings`
      - `autoTag`, `customerTags`, `exemptTax`
  - Emit event `customer.submitted` → triggers email B1/B2 + Flow stub
  - Nếu `form.approval === "AUTO"` → gọi `upsertShopifyCustomer()` luôn (P4 service)
  - Return `{ success: true, msg: "Created wholesaler successfully" }`
- `app/routes/api.proxy.upload-chunk.ts` — **stub**, trả `501 Not Implemented` (P7 impl)
- `app/routes/api.proxy.assemble-chunks.ts` — **stub**, trả `501 Not Implemented` (P7 impl)

### File upload field

- Hiển thị UI nhưng P3 chỉ accept file < 1MB qua single upload (base64 encode trong payload submit).
- `UploadStrategy` interface đã có sẵn để P7 swap sang chunked.

```ts
// app/services/upload/types.ts
export interface UploadStrategy {
  upload(file: File, ctx: UploadContext): Promise<{ url: string }>;
}
// app/services/upload/inline.ts — impl P3 (base64, <1MB)
// app/services/upload/chunked.ts — impl P7
```

### Submit payload contract

```json
{
  "form": {
    "id": "ckxxxxx",
    "updatedAt": "2026-01-01T00:00:00.000Z"
  },
  "questions": [{ "id": 123, "value": "john@example.com" }]
}
```

**Render vs submit phân biệt rõ**:

- **RENDER**: storefront React render **TẤT CẢ** questions theo thứ tự (cả `textLine` + input). `textLine` hiển thị title/alignment, không có input control.
- **VISIBILITY**: conditional rules áp dụng cho cả input + display elements. `textLine` có thể là target để show/hide nguyên block intro.
- **SUBMIT**: storefront filter `questions.filter(isInputQuestion)` trước khi build payload — chỉ gửi answers của input fields, KHÔNG gửi entry cho `textLine`.
- **BACKEND DEFENSE**: dù storefront filter đúng, backend `validateAnswersAgainstForm()` vẫn reject answer trỏ tới `textLine` / question không tồn tại (defense in depth).
- **SNAPSHOT**: mọi flow tạo customer (storefront submit, merchant add manual, import P7) đều phải ghi cùng `formSnapshot` contract. Không phụ thuộc relation `form` còn tồn tại sau này.

### Storefront type sharing strategy

Để **không drift type** giữa backend Zod schemas và storefront React, dùng **path alias** import từ shared file:

```ts
// theme-extensions/registrationForm/vite.config.js
export default defineConfig({
  resolve: {
    alias: {
      "@app-schemas": resolve(
        __dirname,
        "../../app/utils/schemas/registration",
      ),
    },
  },
});
```

```ts
// theme-extensions/registrationForm/src/components/RegistrationForm.tsx
import {
  isInputQuestion,
  isQuestionVisible,
  type Question,
  type QuestionAnswer,
} from "@app-schemas";
```

Lý do chọn alias thay vì duplicate file:

- 1 source of truth — đổi Zod schema 1 chỗ, cả backend + storefront thấy
- Bug `notIs` vs `isNot` plan cũ không bao giờ tái diễn
- Vite tree-shake Zod khỏi storefront bundle nếu chỉ import types (`import type`)
- File `theme-extensions/registrationForm/src/types.ts` chỉ giữ **storefront-only types** (UI state, asset URLs), KHÔNG re-define question shapes

Tradeoff: storefront bundle có thể include 1 phần Zod runtime nếu import validators (`isQuestionVisible`). Cost ~5KB gzipped — acceptable cho UX safety.

### Response codes

| `success` | `ec` | Ý nghĩa                            |
| --------- | ---- | ---------------------------------- |
| `true`    | —    | OK                                 |
| `false`   | 700  | Duplicate email                    |
| `false`   | 701  | Duplicate page handle (admin only) |
| `false`   | 702  | Duplicate phone                    |
| `false`   | 800  | Form not found / stale             |
| `false`   | 900  | Generic error                      |

---

## 8. P4 — Registration List admin

Route: `app/routes/app.registration._index/route.tsx`

### Actions

| Action                    | Behavior                                                                                                                   |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `approve` (single / bulk) | PENDING/REJECTED → APPROVED, gọi `upsertShopifyCustomer()`, gửi B3                                                         |
| `reject` (single / bulk)  | PENDING → REJECTED, gửi B4, emit event. Không cho APPROVED → REJECTED                                                      |
| `delete-on-app`           | Nếu customer APPROVED thì gỡ app-managed tags trước, sau đó xoá `B2bCustomer` khỏi DB; giữ Shopify customer (US-02 BR-008) |
| `delete-on-both`          | Xoá `B2bCustomer` + xoá Shopify customer                                                                                   |
| `update-customer`         | Update fields (NOT email), validate phone unique; nếu APPROVED thì sync Shopify customer, không overwrite `formSnapshot`   |
| `add-customer`            | Manual create theo form config (US-02 UI-004)                                                                              |

### Status transition guard (SRS US-02 BR-004/005 + product decision)

```ts
const allowed: Record<SubmissionStatus, SubmissionStatus[]> = {
  PENDING: ["APPROVED", "REJECTED"],
  APPROVED: [],
  REJECTED: ["APPROVED"],
};
```

Validate ở `registration.server.ts:changeStatus()` trước khi update DB. Throw nếu transition invalid.

Lưu ý: SRS có conflict giữa BR-004 và scenario SCN-004. Phase này chốt theo product decision: customer đã `APPROVED` không được reject ngược về `REJECTED`.

### Approval config helper

Không đọc trực tiếp tags từ live form relation trong approve/delete, vì schema mới dùng `formSnapshot` + relation `form`.

```ts
function getApprovalConfig(customer) {
  // 1. Prefer live relation form nếu còn tồn tại và business muốn dùng config hiện tại.
  // 2. Fallback formSnapshot nếu form đã bị xóa hoặc record cũ chỉ còn snapshot.
  // Contract:
  // {
  //   autoTag: boolean,
  //   customerTags: string[],
  //   exemptTax?: boolean
  // }
}
```

Rules:

- Chỉ merge tags khi `autoTag === true`.
- `customerTags` là `string[]`, trim + dedupe.
- `exemptTax` là boolean, không dùng `"yes" | "no"` như app cũ.
- Khi tạo `B2bCustomer`, snapshot phải lưu `autoTag`, `customerTags`, `exemptTax` để approve/delete không phụ thuộc form live.

### Service: `approveRegistrationCustomers()` / `upsertShopifyCustomer()`

Trong `app/features/registration/customers/registration-customer.server.ts`:

0. Nhận `admin` + `unauthenticated.storefront(shop)` từ route action.
1. Load customers theo `{ shop, id in ids, status in [PENDING, REJECTED] }`, include relation `form`.
2. `findShopifyCustomerByEmail()` → tìm existing Shopify customer.
3. Nếu chưa có Shopify customer: tạo bằng Storefront API `customerCreate`. Password lấy từ submitted password hoặc default `"abc@123"`.
   - **TODO security**: rotate default password / require change first login.
4. Map answer/profile theo `config.saveAs` → Shopify customer fields:
   - `saveAs === "email" | "firstName" | "lastName" | "company" | ...` → `customerData[saveAs]`
   - `saveAs === "phoneNumber"` → `customerData.phone` + vào note section
   - `saveAs === "note"` → note section
5. Build note section:
   ```text
   ---------wi-b2b-------
   Label: value
   ---------wi-b2b-------
   ```
6. Resolve approval config bằng `getApprovalConfig(customer)`.
7. Nếu `autoTag === true`, merge `customerTags` với existing Shopify tags, dedupe.
8. Set `taxExempt` theo `approvalConfig.exemptTax` nếu có.
9. Update Shopify customer qua Admin API.
10. Update DB:
    - `status = APPROVED`
    - `shopifyCustomerId`
    - `appliedTags = tags actually added by this app` (subset từ approval config, không gồm merchant tags có sẵn)
11. Emit event `customer.approved` → gửi B3 + trigger Shopify Flow (P7 stub).
12. Return array errors/partial result.

### Update approved customer

`update-customer` không được overwrite `answers` hoặc `formSnapshot`.

Flow:

1. Validate input, email immutable.
2. Validate phone unique trong shop.
3. Load existing customer.
4. Nếu `status !== APPROVED`: update DB profile fields only.
5. Nếu `status === APPROVED`:
   - Resolve Shopify customer bằng `shopifyCustomerId`, fallback email.
   - Build updated Shopify payload: `firstName`, `lastName`, note section từ profile fields.
   - Update Shopify customer trước.
   - Nếu Shopify update success, update DB profile fields.
   - Nếu Shopify update fail, return error và giữ DB không đổi để tránh drift.

### Delete app-only and tags

`delete-on-app` cần gỡ tag app-managed cho approved customer trước khi xoá DB.

Preferred:

- Dùng `B2bCustomer.appliedTags` nếu có.
- Nếu record cũ chưa có `appliedTags`, fallback `getApprovalConfig(customer).customerTags` khi `autoTag === true`.
- Remove tags khỏi Shopify customer bằng Admin API.
- Sau đó xoá DB row.

Không chỉ dùng tags từ live form relation, vì merchant có thể đã đổi form tags sau approve.

### Components

- `app/features/registration/customers/components/RegistrationCustomersPage.tsx` — table, filter, search, sort, bulk
- `app/features/registration/customers/components/AddCustomerModal.tsx`
- `app/features/registration/customers/components/CustomerDetailModal.tsx`
- Delete confirm UI — option App-only / App+Shopify
- Import customers UI — **disabled với tooltip "Coming soon"** (P7)
- Export customers UI — **disabled** (P7)

### Acceptance check (SRS US-02)

- UI-001/002 list + search + sort.
- UI-003 bulk + individual approve/reject.
- UI-004 add customer manual.
- UI-005 edit (except email — BR-006).
- UI-006 delete App-only vs App+Shopify (BR-008).
- EC-001/002 duplicate phone / email.
- EC-004 unsaved exit warning.
- EC-005/006 invalid format.

---

## 9. P5 — SMTP Settings + Email Management

P5 đổi scope theo UI mới: **SMTP settings trước, email templates/workflow sau**. Mỗi merchant tự cấu hình SMTP theo tài liệu hướng dẫn; app không dùng SMTP global để gửi lifecycle emails.

### P5.1 Settings UI — Email provider configuration

Routes theo folder convention hiện tại:

- `app/routes/app.settings/route.tsx` — settings overview / email provider summary
- `app/routes/app.settings/loader/index.ts`
- `app/routes/app.settings/action/index.ts`
- `app/routes/app.settings.email-provider/route.tsx` — màn cấu hình SMTP detail
- `app/routes/app.settings.email-provider/loader/index.ts`
- `app/routes/app.settings.email-provider/action/index.ts`

Components:

- `app/features/settings/email/components/EmailProviderSummaryCard.tsx`
- `app/features/settings/email/components/EmailProviderForm.tsx`
- `app/features/settings/email/components/SendTestEmailCard.tsx`

UI states:

- Chưa có config:
  - Card `Email provider configuration`
  - Fields placeholder: sender email/name/reply-to
  - CTA `Configure SMTP`
- Đã có config:
  - Hiển thị sender email/name/reply-to đang lưu
  - CTA `Save`
- Detail page:
  - Sender's email
  - Sender's name
  - Reply-to email
  - SMTP username/email address
  - SMTP password
  - Host
  - Encode: `None | SSL | TLS`
  - Port
  - Secure toggle
  - Send test email panel

### P5.2 Settings service

Files:

- `app/features/settings/email/email-settings.server.ts`
- `app/features/settings/email/email-settings-loader.server.ts`
- `app/features/settings/email/email-settings-actions.server.ts`
- `app/features/settings/email/email-crypto.server.ts`

Responsibilities:

- `getMerchantEmailSetting(shop)` returns safe config; never returns decrypted password.
- `upsertMerchantEmailSetting(shop, input)` validates and encrypts password.
- `sendSmtpTestEmail(shop, to)` loads setting, decrypts password, sends a test email.
- `encryptSecret()` / `decryptSecret()` use `EMAIL_ENCRYPTION_SECRET`.
- Update `lastTestedAt`, `lastTestStatus`, `lastTestError`.

Validation:

- Sender email, reply-to, username, test recipient must be valid email.
- Host required.
- Port must be integer 1-65535.
- `smtpEncryption` must be `NONE | SSL | TLS`.
- Password required on first save. On later save, blank password means keep current encrypted password.
- Nodemailer mapping:
  - `SSL`: `secure: true`, common port `465`.
  - `TLS`: `secure: false`, `requireTLS: true`, common port `587`.
  - `NONE`: `secure: false`, no `requireTLS`.
  - UI `Secure` toggle must not conflict with `smtpEncryption`; derive `secure` from `smtpEncryption` in service, or keep `secure` read-only once encode is selected.

### P5.3 SMTP adapter

Service: `app/features/registration/emails/email.server.ts`

```ts
export interface MailMessage {
  to: string[];
  cc?: string[];
  subject: string;
  bodyHtml: string;
  shop: string;
  templateType: EmailTemplateType;
  customerId?: string;
}
export interface MailResult {
  success: boolean;
  provider: string;
  error?: string;
}

export interface MailAdapter {
  name: string;
  send(msg: MailMessage): Promise<MailResult>;
}

export class SMTPAdapter implements MailAdapter {
  name = "smtp";
  constructor(private setting: MerchantEmailSetting) {}
  async send(msg: MailMessage): Promise<MailResult> {
    /* nodemailer using merchant SMTP setting */
  }
}

export class KlaviyoAdapter implements MailAdapter {
  name = "klaviyo";
  async send(_msg: MailMessage): Promise<MailResult> {
    throw new Error("Klaviyo adapter not implemented (P7)");
  }
}

async function pickAdapter(shop: string): Promise<MailAdapter | null> {
  const setting = await getMerchantEmailSettingForSend(shop);
  if (!setting) return null;
  return new SMTPAdapter(setting);
}

export async function sendB2bEmail(input: {
  shop: string;
  templateType: EmailTemplateType;
  vars: Record<string, string>;
  to?: string[];
  customerId?: string;
}): Promise<MailResult> {
  // 0. Load template (must be active per BR-001)
  // 1. Load merchant + MerchantEmailSetting
  // 2. If SMTP not configured, skip with provider="none" and log warning; do not fail registration action
  // 3. Resolve variables in subject + bodyHtml (merchant.name → {{ store_name }}, etc.)
  // 4. Determine recipients:
  //    - MERCHANT_NEW_REGISTRATION: to = template.toEmails or [merchant.email]; cc = template.ccEmails + merchant.crispEmails
  //    - Others: to = [customer.email]
  // 5. Push to MailLog as QUEUED
  // 6. Call adapter.send()
  // 7. Update MailLog SENT/FAILED, increment merchant.emailCount only on SENT
}

export async function ensureDefaultTemplates(shop: string) {
  /* seed 4 templates */
}
```

Variables resolve từ `merchant`:

- `{{ store_name }}` ← `merchant.name`
- `{{ store_email }}` ← `merchant.email`
- `{{ store_url }}` ← `https://${shop}`

### P5.4 Variable resolver

File: `app/features/registration/emails/variables.server.ts`

```ts
const REGEX = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;
export function resolveVariables(
  template: string,
  vars: Record<string, string>,
): string {
  return template.replace(REGEX, (_, key) => vars[key] ?? `{{ ${key} }}`);
}
```

### P5.5 Email templates

| Variable                 | Available in  |
| ------------------------ | ------------- |
| `{{ first_name }}`       | all           |
| `{{ last_name }}`        | all           |
| `{{ email }}`            | all           |
| `{{ phone }}`            | all           |
| `{{ company }}`          | all           |
| `{{ store_name }}`       | all           |
| `{{ store_email }}`      | all           |
| `{{ store_url }}`        | all           |
| `{{ login_url }}`        | B3 (approved) |
| `{{ approval_url }}`     | B1 (merchant) |
| `{{ rejection_reason }}` | B4 (rejected) |

Routes:

- `app/routes/app.registration.emails/route.tsx` — list 4 templates
- `app/routes/app.registration.emails/loader/index.ts`
- `app/routes/app.registration.emails/action/index.ts`
- `app/routes/app.registration.emails_.$id/route.tsx` — editor
- `app/routes/app.registration.emails_.$id/loader/index.ts`
- `app/routes/app.registration.emails_.$id/action/index.ts`

Components:

- `app/features/registration/emails/components/EmailTemplateList.tsx`
- `app/features/registration/emails/components/EmailEditor.tsx` — Quill rich text editor
- `app/features/registration/emails/components/Toolbar.tsx` — Quill toolbar: H1-H5, bold, italic, underline, strike, color, highlight, list, indent, align, link, clear formatting
- `app/features/registration/emails/components/VariableList.tsx` — variable list + copy button
- `app/features/registration/emails/components/RecipientInput.tsx` — chỉ render cho `MERCHANT_NEW_REGISTRATION`
- `app/features/registration/emails/components/SendTestModal.tsx`

Seed templates:

- B1 `MERCHANT_NEW_REGISTRATION`: notify merchant khi có đăng ký mới.
- B2 `CUSTOMER_FORM_SUBMITTED`: notify customer submit thành công/pending.
- B3 `CUSTOMER_APPROVED`: notify customer được approve.
- B4 `CUSTOMER_REJECTED`: notify customer bị reject.

Khi shop install / upgrade, gọi `ensureDefaultTemplates(shop)` ở `afterAuth` hook trong [app/shopify.server.ts](../app/shopify.server.ts).

### P5.6 Send test email

Có 2 loại test:

1. SMTP settings test từ `app.settings.email-provider`.
2. Template test từ `app.registration.emails_.$id`.

Template test endpoint/action nhận `{ to: string }`:

- Validate format email (SRS BR-004).
- Resolve variables với dummy data.
- Gửi qua SMTP setting của merchant.
- Nếu SMTP chưa configured, trả validation error `Email provider is not configured`.

### P5.7 Hook vào registration workflow

Events:

- Storefront submit:
  - B1 gửi merchant.
  - B2 gửi customer.
- Manual add customer:
  - MVP: không gửi B1/B2 mặc định, vì merchant tự tạo record. Có thể thêm option sau.
- Approve:
  - B3 gửi customer sau khi Shopify customer update thành công.
- Reject:
  - B4 gửi customer sau khi DB status chuyển `REJECTED`.

Failure policy:

- Email failure không rollback submit/approve/reject trong MVP.
- Ghi `MailLog` status `FAILED` với error.
- UI action có thể trả warning nhẹ sau, nhưng không block lifecycle action.
- Backlog/bulk approve: nếu Shopify approve thành công nhưng B3 email fail, customer vẫn giữ `APPROVED`; merchant xem được `MailLog FAILED` và retry/replay sẽ làm ở P7.
- `emailCount` vẫn increment khi SMTP riêng gửi thành công để phục vụ analytics/quota sau này. P5 chưa enforce quota hard.
- P5 chỉ dùng merchant SMTP. P7 mới thêm `KlaviyoAdapter`; khi bật P7, adapter priority là Klaviyo nếu `klaviyoApiKey` hợp lệ, fallback SMTP nếu không.
- Variable syntax luôn là `{{ store_name }}`. Placeholder legacy `{store_name}` không được dùng trong template mới; nếu import template cũ thì migrate sang `{{ store_name }}`.

### P5.8 Acceptance check (Settings + SRS US-03)

Settings:

- Chưa có SMTP config thì Settings hiển thị CTA `Configure SMTP`.
- Đã có SMTP config thì Settings hiển thị saved sender email/name/reply-to.
- Save SMTP config encrypts password.
- Loader không trả password plaintext.
- Blank password on edit keeps existing password.
- Send test email disabled/error nếu SMTP chưa configured.
- Send test email success updates `lastTestedAt/lastTestStatus`.

Email Management:

- BR-001: chỉ Active mới gửi → check ở `sendB2bEmail()` trước queue.
- BR-003: subject required → zod validate.
- BR-005: variable syntax `{{ }}` → resolver enforce.
- UI-002 toggle active/inactive.
- UI-003 send test email.
- UI-004 edit To/CC (merchant only).
- UI-006 copy variables.
- UI-007 rich text toolbar đầy đủ.
- UI-008 edit body rich text.
- EC-001/002/003 empty subject/body block save, unsaved exit confirm.

---

## 10. P6 — Translations

### Service: `app/services/translation.server.ts`

```ts
upsertTranslationData(formId: string, locale: string, data: Record<string, string>)
getTranslations(formId: string): Promise<FormTranslation[]>
deleteTranslationData(formId: string)
```

- Sync sang Shopify metafield translation qua `upsertB2BMetafieldTranslate(admin.graphql, formId, "registration_form", JSON.stringify(data))`.
- Update `registrationFormIds` app metafield qua `updateRegistrationFormIdsMetafieldV2(shop, admin.graphql)`.
- Translation keys cho input fields dùng `questions.{id}.label/description/placeholder/errorMessage`; riêng `textLine` dùng `questions.{id}.title` vì không có `label`.

### Storefront

React đọc:

- `window.sb2bGlData.translationData` key format `{formId}_registration_form`.
- Locale detection:
  1. `window.Shopify.locale` exact match.
  2. Base language từ `window.Shopify.locale` (e.g. `en-US` → `en`).
  3. `window.sb2bGlData.currentLanguage`.
  4. Fallback `"Default"`.

### Texts có thể translate

- Form texts: `title`, `subTitle`, `ctaButton`, `previousButton`, `nextButton`, `submitMessage`, error messages.
- Question config: `label`, `description`, `placeholder`, `errorMessage`, options.

---

## 11. P7 — Extras (defer impl, scaffold sẵn)

| Extra                          | Extension point đã sẵn ở P0–P6                                                                  | Việc còn lại P7                                                                                                                          |
| ------------------------------ | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Import customers CSV           | `ImportBatch` model, `ImportCustomersModal` disabled, route stub                                | Parse CSV (papaparse), background worker, validate per row                                                                               |
| Export customers CSV           | `ExportCustomersModal` disabled, route stub                                                     | Stream CSV response                                                                                                                      |
| Chunked file upload            | `UploadStrategy` interface, 2 route stubs (`upload-chunk`, `assemble-chunks`), `inline.ts` impl | Impl `chunked.ts` + Shopify Files API call + tmp cleanup                                                                                 |
| Klaviyo integration            | `MailAdapter` interface, `KlaviyoAdapter` class stub, shop config field                         | Impl API call, list/event mapping, quota check                                                                                           |
| Webhook subscription lifecycle | `lastStatus` field, `webhook.server.ts` stub                                                    | Handler `app/subscriptions/update`, deactivate/reactivate logic                                                                          |
| Shopify Flow triggers          | `flow.server.ts` `triggerShopifyFlow()` no-op stub, event emitter                               | Khai báo 3 triggers (`user-register-for-b2b`, `approve-customer`, `reject-customer`) trong `extensions/flow/`, impl GraphQL trigger call |
| Job queue / mail queue         | `JobQueue` interface, in-process impl                                                           | Swap BullMQ + Redis adapter                                                                                                              |
| GIN index trên jsonb           | Cấu trúc JSON đã ổn định qua Zod gateway, query Postgres `@>` / `@?` dùng được luôn (chậm)      | Thêm GIN index `CONCURRENTLY` khi cần analytics hoặc khi P7 dashboard query trên `answers` / `questions` chậm. 1 dòng SQL, no downtime.  |

**Quy ước**: không refactor service signature ở P7 — chỉ thêm class implement interface đã có hoặc swap adapter qua DI.

---

## 12. Gotchas từ plan cũ — đã fix trong design

| Gotcha plan cũ                                                      | Cách fix                                                                                                                                      |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 2 metafield key `registration-forms` vs `setting-registration-form` | Chỉ dùng 1 key `setting.registration-forms` ở mọi nơi                                                                                         |
| Typo `previosButton`                                                | Đổi `previousButton`, schema mới chưa có user → safe                                                                                          |
| `bodyHtml` thiếu `>` đóng khi tạo Shopify Page                      | Dùng template constant kiểm tra                                                                                                               |
| Hardcode `multiple={true}` FileUpload                               | Đọc từ `question.config.allowMultiple`                                                                                                        |
| Default password `"abc@123"`                                        | Giữ để compatible plan cũ, gắn TODO security review (rotate / require change first login)                                                     |
| `notIs` vs `isNot` lệch admin/storefront                            | Thống nhất `isNot` ở cả admin + storefront + enforce qua **Zod `ConditionOperatorSchema`** (section 5.10) — silent fail không còn xảy ra      |
| Type drift trong JSON fields (vd schema evolve theo thời gian)      | **Zod gateway** parse mọi I/O JSON + **`schemaVersion` field** + lazy migrate khi read (section 5.10)                                         |
| `textLine` bị xử lý như input field                                 | Tách `DisplayQuestionType` vs `InputQuestionType`; `textLine` không required/saveAs/answer, không tính vào BR-002, không làm condition source |
| Hardcode redirect `skylos-foods.myshopify.com`                      | Bỏ, không port hardcode shop-specific                                                                                                         |
| Form freshness (id + updatedAt)                                     | Giữ logic plan cũ                                                                                                                             |

---

## 13. Migration strategy

- Schema mới hoàn toàn (chỉ có model `Session` cũ). **Không cần data migration** từ source cũ.
- Generate 1 migration init: `prisma migrate dev --name init_b2b_schema`.
- `afterAuth` hook trong [app/shopify.server.ts](../app/shopify.server.ts) chạy 4 steps khi shop install/reinstall:
  1. Upsert `Merchant` row (set `isInstalled = true`, `reinstalledAt = now()` nếu tồn tại)
  2. Fetch shop info từ Admin GraphQL → cache vào `Merchant.{name, email, shopOwner, country, timezone}`
  3. Generate `storefrontAccessToken` nếu chưa có
  4. Seed 4 `B2bEmailTemplate` mặc định
- Webhook `app/uninstalled`: set `merchant.isInstalled = false`, `uninstalledAt = now()` (KHÔNG xoá row, giữ config cho reinstall). `Session` rows vẫn xoá như cũ.

---

## 14. Acceptance verification checklist

Sau khi xong từng phase, verify từng UI/EC ID:

| Phase   | SRS coverage                                                                                    |
| ------- | ----------------------------------------------------------------------------------------------- |
| P2 done | US-01 UI-001 → UI-026, EC-001 → EC-004                                                          |
| P3 done | Storefront flow: submit, validation, conditional rules, multi-step navigation, file upload <1MB |
| P4 done | US-02 UI-001 → UI-006, EC-001 → EC-006                                                          |
| P5 done | SMTP Settings + US-03 UI-001 → UI-008, EC-001 → EC-003                                          |
| P6 done | Multi-locale render storefront                                                                  |

---

## 15. Files sẽ tạo (tổng quan)

- [prisma/schema.prisma](../prisma/schema.prisma) (cập nhật) + 1 migration mới
- [app/shopify.server.ts](../app/shopify.server.ts) (cập nhật `afterAuth` upsert Merchant + cache shop info + generate storefrontAccessToken + seed email templates)
- `app/services/*.ts` + feature services: merchant, registration, shopify-page, metafield, settings email, SMTP adapter, email templates, variables, translation, upload/types + inline, flow stub, webhook stub, job-queue
- `app/utils/schemas/registration.ts` (Zod gateway cho JSON fields)
- `app/utils/schemas/migrations.ts` (lazy migration helpers cho schemaVersion)
- `app/features/registration/{forms,customers,emails,components}/*.tsx` + `app/features/settings/email/*.tsx`
- `app/routes/app.registration.*.tsx` (~6 files)
- `app/routes/api.proxy.*.ts` (3 files: register + 2 stub)
- `app/utils/interfaces/registration.ts`
- `extensions/wi-b2b-registration/{snippets,blocks,assets}/*` (~3 files)
- `theme-extensions/registrationForm/{src,vite.config.js}` (~12 files)
- [shopify.app.toml](../shopify.app.toml) (cập nhật scopes + app_proxy + webhooks)
- `.env.example` (mới)

---

## 16. Open questions / risks

| #   | Item                                                                                     | Cần quyết định khi nào                                                                                        |
| --- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1   | Default password `"abc@123"` có giữ không hay generate random + force reset?             | Trước P4                                                                                                      |
| 2   | Email template seed bằng tiếng Anh hay đa ngữ?                                           | Trước P5                                                                                                      |
| 3   | Custom shop domain cho App Proxy URL khi deploy                                          | Trước P3                                                                                                      |
| 4   | Subscription/plan billing có cần enforce ở phase này không? Plan cũ check limit per plan | Schema `Merchant.subscriptionPlan` đã sẵn → defer enforce vẫn OK. Quyết định trước P2 (save form check limit) |
| 5   | GDPR webhook handler có cần impl ngay không?                                             | Trước App Store submit (defer ngoài phạm vi này)                                                              |

# Registration Form Final Flow

Tai lieu nay hop nhat 3 file:

- `docs/registration-form-module.md`
- `docs/registration-form-context.md`
- `docs/registration-form-theme-extension.md`

Noi dung da duoc doi chieu lai voi code hien tai trong `app/`, `prisma/`, `extensions/theme-extension/` va `theme-extensions/registrationForm/`.

---

## 1. Ket luan review 3 file docs cu

Flow tong the trong 3 file la dung: merchant tao form trong Admin, he thong tao/cap nhat Shopify Page va metafield, storefront Liquid inject config vao React app, customer submit qua App Proxy, backend luu `B2bCustomer`, gui email, trigger Shopify Flow va tao/cap nhat Shopify customer khi auto/manual approve.

Can chinh mot so diem de khop code:

| Diem can chinh | Trang thai dung theo code |
|---|---|
| Route editor | File thuc te la `app/routes/app.registration.forms_.$id.tsx`, khong phai `app.registration.forms.$id.tsx` |
| App metafield cho block | Block Liquid doc `app.metafields.setting['registration-forms']`; route save editor dang ghi key `registration-forms` |
| `updateFormsMetafield()` | Service nay ghi key `setting-registration-form`, nen hien tai ton tai 2 key lien quan. Day la diem can chu y khi debug stale data |
| Submit response | API tra `{ success, msg, ec, error }`, khong phai `{ status: "success" }` |
| Duplicate email | Code loi duplicate email dung `ec: 700` |
| Duplicate handle | Code loi duplicate page handle dung `ec: 701` |
| Email B1/B2 | `B1` gui cho merchant/shop email, `B2` gui cho customer |
| Snippet i18n | `snippets/registration-form.liquid` khong inject `sb2bGlData` truc tiep trong file nay; i18n co the den tu global theme/app data khac |
| File upload assemble | Endpoint `assemble-chunks` cung authenticate App Proxy truoc khi upload len Shopify |

---

## 2. Module overview

Registration Form module cho phep merchant tao form dang ky B2B tren Shopify storefront. Moi form co cau hinh rieng ve fields, conditional rules, giao dien, approval mode, tag, tax exemption, translations va Shopify Page handle.

Flow cap cao:

```text
Admin app
  -> tao/sua RegistrationForm
  -> tao/cap nhat Shopify Page
  -> ghi Page metafield snap-b2b.config
  -> sync app metafields

Storefront
  -> Liquid doc metafield
  -> inject window.snapB2bRegistrationFormData
  -> React render form
  -> customer submit /apps/snap-b2b/register

Backend
  -> validate App Proxy
  -> tao B2bCustomer
  -> gui email B1/B2
  -> auto approve hoac cho manual approve
  -> upsert Shopify customer, tag, tax, note
```

---

## 3. Core files

### Backend routes

| File | Vai tro |
|---|---|
| `app/routes/app.registration._index.tsx` | Trang landing Registration trong Admin |
| `app/routes/app.registration.template.tsx` | Chon template form |
| `app/routes/app.registration.forms.tsx` | Danh sach forms, toggle active, delete form |
| `app/routes/app.registration.forms_.$id.tsx` | Tao/sua form chi tiet |
| `app/routes/app.registration.registration-list.tsx` | Quan ly submissions, approve/reject/delete/update customer |
| `app/routes/api.proxy.register.ts` | App Proxy endpoint nhan form submission |
| `app/routes/api.proxy.netterms.upload-chunk.ts` | Upload file chunk |
| `app/routes/api.proxy.netterms.assemble-chunks.ts` | Ghep chunks va upload file len Shopify |

### Services

| File | Vai tro |
|---|---|
| `app/services/registration.server.ts` | Business logic chinh: form CRUD, customer CRUD, Shopify sync, import |
| `app/services/b2b-translation.server.ts` | Translation data va metafield translation |
| `app/services/mail.server.ts` | Email queue, SMTP/Klaviyo, B1-B4 templates |
| `app/services/theme.server.ts` | Theme template va duplicate page handle |
| `app/services/shopify-metafields.server.ts` | Upsert Shopify app metafields |
| `app/services/webhook.server.ts` | Deactivate/reactivate forms theo subscription lifecycle |

### Admin components

| File | Vai tro |
|---|---|
| `app/components/RegistrationManagement/RegistrationFormBuilderCard.tsx` | CTA tao/manage form |
| `app/components/RegistrationManagement/RegistrationManagementCard.tsx` | CTA vao registration list |
| `app/components/FormBuilder/LeftSide.tsx` | Panel control/drag fields |
| `app/components/FormBuilder/RightSide.tsx` | Preview/cau hinh form |
| `app/components/FormBuilder/CustomTab.tsx` | Cau hinh question |
| `app/components/FormBuilder/SettingTab.tsx` | Settings chung: handle, approval, tag |
| `app/components/FormBuilder/AppearanceTab.tsx` | Giao dien form |
| `app/components/FormBuilder/ConditionalModal.tsx` | Conditional rules |
| `app/components/RegistrationList/IndexTableRegistrationList.tsx` | Bang danh sach submissions |
| `app/components/RegistrationList/AddCustomerModal.tsx` | Them customer thu cong |
| `app/components/RegistrationList/ImportCustomersModal.tsx` | Import customers |
| `app/components/RegistrationList/ExportCustomersModal.tsx` | Export customers |
| `app/components/admin/setting-registration-form.tsx` | Admin/debug viewer cho settings forms |

### Storefront theme extension

| File | Vai tro |
|---|---|
| `extensions/theme-extension/snippets/registration-form.liquid` | Render form tren Shopify Page co page metafield |
| `extensions/theme-extension/blocks/registration-form.liquid` | Block merchant them trong theme editor |
| `extensions/theme-extension/assets/registration-form-react.js` | Bundle React app build ra theme asset |
| `theme-extensions/registrationForm/src/index.tsx` | Mount React app vao DOM |
| `theme-extensions/registrationForm/src/components/RegistrationForm.tsx` | Component storefront form chinh |
| `theme-extensions/registrationForm/src/components/FormField.tsx` | Router field type sang input component |
| `theme-extensions/registrationForm/src/components/inputs/` | Text, dropdown, checkbox, upload, T&C inputs |
| `theme-extensions/registrationForm/src/types.ts` | Storefront TypeScript types |
| `theme-extensions/registrationForm/src/styles/registration-form.css` | CSS storefront form |

---

## 4. Data models

### `RegistrationForm`

Defined in `prisma/schema.prisma`.

| Field | Y nghia |
|---|---|
| `id` | Primary key |
| `shop` | Shopify shop domain |
| `status` | Active/inactive |
| `template` | `basic` hoac `multi-step` |
| `title`, `subTitle` | Noi dung hien thi |
| `formName` | Ten noi bo/admin |
| `ctaButton`, `previosButton`, `nextButton` | Button labels |
| `handle` | Shopify Page handle, URL `/pages/{handle}` |
| `approval` | `auto` hoac `manual` |
| `exemptTax` | `yes` hoac `no` |
| `submitMessage` | Message sau submit thanh cong |
| `autoTag`, `customerTag` | Tag customer khi approve |
| `questions` | JSON `Question[]` |
| `rules` | JSON `Rule[]` conditional logic |
| `appearanceSettings` | JSON giao dien |
| `pageId` | Shopify Page ID |
| `lastStatus` | Trang thai truoc khi webhook deactivate |

### `B2bCustomer`

Luu submission cua customer.

| Field | Y nghia |
|---|---|
| `shop` | Shopify shop domain |
| `email` | Email customer, unique theo shop |
| `answers` | JSON `QuestionAnswer[]` |
| `status` | `pending`, `approved`, `rejected` |
| `form` | Snapshot form tai thoi diem submit |

Constraint quan trong:

```prisma
@@unique([shop, email])
```

### `B2bEmail`

Luu email templates.

| Type | Nguoi nhan theo code | Trigger |
|---|---|---|
| `B1` | Merchant/shop email hoac `emailTemplate.to` | Sau customer submit |
| `B2` | Customer email | Sau customer submit |
| `B3` | Customer email | Sau approve/auto-approve |
| `B4` | Customer email | Sau reject |

---

## 5. TypeScript data contracts

Admin-side types nam trong `app/utils/interfaces/registration.ts`.

```ts
export type QuestionType =
  | "textResponse"
  | "paragraph"
  | "multipleChoice"
  | "checkbox"
  | "dropdown"
  | "termAndCondition"
  | "fileUpload";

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

export interface QuestionAnswer {
  id: number;
  value: any;
  urls?: string[];
}
```

Storefront-side types nam trong `theme-extensions/registrationForm/src/types.ts`. Luu y operator trong storefront la:

```ts
export type ConditionOperator = "contain" | "is" | "isNot" | "notContain";
```

Viec docs cu co luc ghi `notIs` va co luc ghi `isNot` phan anh mismatch type giua app interface va storefront implementation. Storefront evaluation hien tai dung `isNot`.

---

## 6. Metafields va storage

| Namespace | Key | Owner | Muc dich |
|---|---|---|---|
| `snap-b2b` | `config` | Shopify Page | Config form cua page hien tai: `{ type: "registration", form }` |
| `setting` | `registration-forms` | App installation | JSON tat ca forms cho block Liquid doc |
| `setting` | `setting-registration-form` | App installation | JSON tat ca forms do `updateFormsMetafield()` ghi |
| `setting` | `registrationFormIds` | App installation | Danh sach form IDs cho i18n/global data |

Diem can chu y: code hien tai co 2 app metafield keys cho danh sach forms:

- `app.registration.forms_.$id.tsx` khi save form ghi `registration-forms`.
- `registration.server.ts:updateFormsMetafield()` ghi `setting-registration-form`.
- `extensions/theme-extension/blocks/registration-form.liquid` doc `registration-forms`.

Viec nay co the gay stale data neu mot flow chi update `setting-registration-form` ma block storefront lai doc `registration-forms`.

---

## 7. Build va embed storefront

### Build React app

`theme-extensions/registrationForm/vite.config.js` build UMD bundle:

- Entry: `src/index.tsx`
- Library name: `RegistrationFormReact`
- Output file: `registration-form-react.js`
- External: `react`, `react-dom`
- Output dir lay tu `theme-extensions/vite-utils.ts`, mac dinh tro ve `extensions/theme-extension/assets`

### Liquid snippet render qua Shopify Page

`extensions/theme-extension/snippets/registration-form.liquid`:

1. Doc `page.metafields['snap-b2b'].config.value`.
2. Chi render neu `pageConfig.type == 'registration'`.
3. Ho tro preview path co `snap-b2b-preview`.
4. Load React, ReactDOM va `registration-form-react.js`.
5. Set:

```js
window.snapB2bRegistrationFormData = {
  currentForm: form,
  allFormIds: app.metafields.setting.registrationFormIds.value
};

window.sb2bAssetUrls = {
  errorIcon,
  eyeIcon,
  eyeOffIcon,
  arrowDownIcon,
  submissionSuccessIcon
};
```

6. Render container:

```html
<div id="snap-b2b-registration-form"></div>
```

### Liquid block render qua theme editor

`extensions/theme-extension/blocks/registration-form.liquid`:

1. Doc all forms tu `app.metafields.setting['registration-forms'].value`.
2. Neu merchant nhap `form_id`, chon form theo ID.
3. Neu khong co `form_id`, chon form dau tien.
4. Set `snapB2bRegistrationFormData`.
5. Ho tro position: `default`, `before`, `after`, `inside`.

---

## 8. Admin create/edit form flow

Route: `app/routes/app.registration.forms_.$id.tsx`.

### Loader

Loader lay:

- Form theo ID qua `getFormById()`, hoac khoi tao form moi.
- Shop domain.
- Subscription/plan context.
- Translation data.
- Store public languages.
- Default questions cho `basic` hoac `multi-step`.

### UI builder

Admin cau hinh:

- Template: basic/multi-step.
- Questions: type, label, description, required, saveAs, options, column width.
- Conditional rules.
- Appearance settings.
- Approval: `auto` hoac `manual`.
- Tax exempt.
- Customer tag.
- Page handle.
- Translations.

### Action save form

Khi submit:

1. Authenticate admin.
2. Parse `{ data, translations, updateHandle, pageId }`.
3. Goi `upsertB2bTemplate(admin, session)` de dam bao theme template.
4. Goi `checkDuplicatePageHandle()`:
   - Neu duplicate, tra `success: false`, `ec: 701`.
5. Neu `id === "new"`:
   - Check subscription limit voi freeV0.
   - Tao Shopify Page bang `upsertPage()`:

```ts
templateSuffix: "snap-b2b"
bodyHtml: '<div id="sb2b-page-content"></div'
title: "SnapB2B - " + formName
handle
```

   - Tao `prisma.registrationForm.create()`.
6. Neu edit form:
   - Check subscription limit neu form active.
   - Update DB bang `prisma.registrationForm.update()`.
   - Neu `updateHandle`, update Shopify Page bang `upsertPage()`.
7. Neu co translations:
   - `upsertTranslationData(..., "registration_form")`.
   - `upsertB2BMetafieldTranslate(...)`.
   - `updateRegistrationFormIdsMetafieldV2(...)`.
8. Update song song:
   - `updatePageMetafield(admin, "gid://shopify/Page/" + pageId, { type: "registration", form })`.
   - `updateRegistrationFormIdsMetafield(session.shop, admin.graphql)`.
   - `upsertAppMetafields({ namespace: "setting", key: "registration-forms", type: "json", value: JSON.stringify(forms) })`.
9. Return `{ success: true }` hoac `{ success: false, error }`.

---

## 9. Manage forms flow

Route: `app/routes/app.registration.forms.tsx`.

### Loader

Lay:

- `forms` bang `getAllForms(shop)`.
- `totalActiveForms`.
- Active subscription.
- Merchant data.

### Action `update`

1. `updateFormStatus(session.shop, id, status)`.
2. `updatePageMetafield()` cho Shopify Page cua form.
3. Set message `Form activated/deactivated`.
4. Goi `updateFormsMetafield(session.shop, admin)`.

### Action `delete`

1. Tim form theo `{ id, shop }`.
2. Xoa translation data bang `deleteTranslationData()`.
3. Xoa metafield translation bang `deleteB2BMetafieldTranslate()`.
4. Xoa DB record `prisma.registrationForm.delete()`.
5. Xoa Shopify Page bang REST `Page.delete`.
6. `updateRegistrationFormIdsMetafield()`.
7. Goi `updateFormsMetafield(session.shop, admin)`.

Luu y: action update/delete dung `updateFormsMetafield()`, tuc ghi key `setting-registration-form`; block Liquid hien doc `registration-forms`.

---

## 10. Storefront React app flow

Entry: `theme-extensions/registrationForm/src/index.tsx`.

Mount logic:

```text
DOM ready
  -> neu co #sb2b-main-content va #snap-b2b-registration-form
     -> handleAppEmbed(): append form vao #sb2b-main-content, render React
  -> nguoc lai
     -> initializeRegistrationForm(): render vao #snap-b2b-registration-form
```

Component chinh: `RegistrationForm.tsx`.

State chinh:

| State | Y nghia |
|---|---|
| `fieldsValue` | Gia tri fields theo question ID |
| `fieldsError` | Loi validation theo question ID |
| `formResponseMessage` | Message loi/thong bao |
| `isSubmitting` | Dang submit |
| `isSubmitSuccess` | Da submit thanh cong |
| `currentStep` | Step hien tai cua multi-step |
| `uploadStatus` | Trang thai upload |

### Initial values

Khi form co questions:

- Text/paragraph mac dinh `""`.
- Multiple choice/dropdown lay option co `highlight`.
- Checkbox lay cac options co `highlight`.
- Terms lay `checkedByDefault`.

### Multi-step

- `getQuestionsByStep()` group questions theo `question.step`, default step 1.
- Basic form validate/render tat ca questions.
- Multi-step chi render va validate questions cua step hien tai.
- `Next` validate step hien tai truoc khi sang step sau.
- `Previous` lui step, khong validate.
- `Submit` chi hien o step cuoi.

### Conditional visibility

`isQuestionVisible(questionId)`:

- Lay rules co `targetQuestionId`.
- `logic: "all"` yeu cau tat ca conditions dung.
- `logic: "any"` yeu cau it nhat mot condition dung.
- Operators storefront:
  - `contain`
  - `notContain`
  - `is`
  - `isNot`
- `action: "show"` thi visible = condition result.
- `action: "hide"` thi visible = !condition result.

### Validation

Validation chi ap dung cho visible questions:

- Password neu co value va length < 8 thi error.
- Required field rong thi error.
- Error text co di qua `getTranslatedText()`.

### Field rendering

`FormField.tsx` map question type:

| Type | Component | Value |
|---|---|---|
| `textResponse` | `TextInput` | `string` |
| `paragraph` | `ParagraphInput` | `string` |
| `dropdown` | `DropdownInput` | `string` |
| `multipleChoice` | `MultipleChoiceInput` | `string` |
| `checkbox` | `CheckboxInput` | `string[]` |
| `termAndCondition` | `TermAndConditionInput` | `boolean` |
| `fileUpload` | `FileUpload` | `File[]` |

---

## 11. File upload flow

Storefront code nam trong `RegistrationForm.tsx` va `inputs/FileUpload.tsx`.

Client limits:

- Max per file: 20MB.
- Max total: 50MB.
- Chunk size: 500KB.
- Max concurrent chunks: 5.
- Retry moi chunk: 3 lan.
- `FileUpload` hien tai hardcode `multiple={true}`.

Flow:

```text
Customer chon file
  -> FileUpload validate file type, duplicate, size
  -> Luu File[] vao fieldsValue

Submit form
  -> handleFileUploads()
  -> uploadFiles()
  -> chia file thanh chunks 500KB
  -> POST /apps/snap-b2b/netterms/upload-chunk
  -> POST /apps/snap-b2b/netterms/assemble-chunks
  -> server ghep file, upload len Shopify
  -> response tra file URL
  -> payload submit gan { id, value, urls }
```

`upload-chunk`:

- Authenticate App Proxy.
- Doc `FormData`: `chunk`, `fileName`, `fileId`, `chunkIndex`, `totalChunks`.
- Luu chunk vao `/tmp/snap-b2b-chunks/{fileId}/chunk_{index}`.

`assemble-chunks`:

- Doc JSON: `fileName`, `fileId`, `totalChunks`.
- Ghep chunks thanh file tam.
- Authenticate App Proxy de lay `admin`.
- Goi `uploadFileToShopify()`.
- Xoa thu muc chunks.
- Tra result cua Shopify upload.

---

## 12. Customer submit flow

Storefront submit trong `RegistrationForm.tsx:handleSubmitForm`.

Payload:

```json
{
  "form": {
    "id": 1,
    "updatedAt": "2026-01-01T00:00:00.000Z"
  },
  "questions": [
    {
      "id": 123,
      "value": "john@example.com"
    }
  ]
}
```

Endpoint:

```text
POST /apps/snap-b2b/register
```

Server route: `app/routes/api.proxy.register.ts`.

Server flow:

1. `authenticate.public.appProxy(request)`.
2. Parse `form.id`, `form.updatedAt`, `questions`.
3. Tim `RegistrationForm` theo `id` va `updatedAt`.
4. Tim email question trong form: `q.config.saveAs === "email"`.
5. Lay email tu submitted answers.
6. Check duplicate:

```ts
prisma.b2bCustomer.findFirst({ where: { shop, email } })
```

7. Neu duplicate, return:

```json
{
  "success": false,
  "ec": 700,
  "msg": "There is an existing submission with this email"
}
```

8. Tao `B2bCustomer`:

```ts
{
  shop,
  email,
  form,
  answers: questions
}
```

Default status la `pending` theo Prisma.

9. Side effects:
   - `customerRegisterAssignTag(shop)`.
   - `triggerShopifyFlow(admin, "user-register-for-b2b", { "User email": customer.email })`.
10. Load B1/B2/B3 email templates active, tru B4.
11. Gui B1 neu co.
12. Gui B2 neu co.
13. Neu `form.approval === "auto"`:
   - Lay storefront client.
   - Goi `upsertShopifyCustomers()` voi customer vua tao va B3 template.
   - Neu co errors, return `success: false`.
14. Return:

```json
{
  "success": true,
  "msg": "Created wholesaler successfully"
}
```

Client response handling:

- Neu success va shop la `skylos-foods.myshopify.com`, redirect `/`.
- Neu success, set success message va scroll top.
- Neu `ec === 700`, set error vao email field.
- Neu error khac, show `ErrorMessage`.

---

## 13. Approve, reject, update customer flow

Route: `app/routes/app.registration.registration-list.tsx`.

### Loader

Lay:

- `customers` bang `getAllB2bCustomers(shop)`.
- `forms` bang `getAllForms(shop)`.
- `merchant.subscriptionPlan`.

### Approve

Action `approve`:

1. Lay customers theo IDs bang `getB2bCustomersById()`.
2. Bo qua customers da `approved`.
3. Goi `upsertShopifyCustomers()`.
4. Neu errors, return `{ success: false, error }`.
5. Neu ok, return `{ success: true }`.

### Reject

Action `reject`:

1. Lay pending customers.
2. Goi `rejectB2bCustomers(shop, ids)`.
3. Gui B4 email neu active.
4. Trigger `reject-customer` flow voi `"Customer email"`.

### Delete

Action `delete-on-app`:

- Neu customer da approved, remove Shopify customer tag.
- Xoa `B2bCustomer`.

Action `delete-on-both`:

- Xoa trong app va xoa/cleanup Shopify customer theo logic route.

### Update customer

Action `update-customer`:

1. Lay existing `B2bCustomer`.
2. Tim latest form theo snapshot form ID.
3. Neu latest form khong con, fallback snapshot trong `existingCustomer.form`.
4. Validate email/phone uniqueness.
5. Build note section.
6. Update Shopify customer neu approved.
7. Update DB answers/email/status theo request.

---

## 14. `upsertShopifyCustomers()` approve flow

File: `app/services/registration.server.ts`.

Input:

- `customers`
- `admin`
- `storefront`
- optional `emailTemplate` B3
- `shopName`
- `shopEmail`
- `shop`

Flow:

1. Lay emails lowercase.
2. `getShopifyCustomersByEmail()` de tim existing Shopify customers.
3. Chia batch theo `SHOPIFY_SYNC_BATCH_SIZE = 10`.
4. Moi customer:
   - `getFullAnswers(customer)` merge answers voi form questions.
   - Map answers theo `config.saveAs`.
   - `saveAs === "note"` hoac `"phoneNumber"` thi dua vao note object.
   - SaveAs khac dua vao `customerData[saveAs]`.
5. Neu Shopify customer chua ton tai:
   - Tao bang Storefront API `customerCreate`.
   - Password lay tu submitted password hoac default `"abc@123"`.
6. Build note section:

```text
---------snap-b2b-------
Label: value
---------snap-b2b-------
```

7. Merge tags:
   - Them `customer.form.customerTag` neu co.
   - Them `_importFormTag` neu co.
   - Neu existing Shopify customer co tags, dedupe voi tags moi.
8. Goi `updateShopifyCustomer()`:
   - Update firstName, lastName, company, address, city, zip, note, tags.
   - Set `taxExempt` theo `customer.form.exemptTax === "yes"`.
   - Preserve/merge merchant note neu can.
9. Update DB `B2bCustomer.status = "approved"`.
10. Gui B3 email neu co template.
11. Trigger Shopify Flow:

```ts
triggerShopifyFlow(admin, "approve-customer", { customer_id })
```

12. Return array errors neu customer nao fail.

---

## 15. Email flow

`sendB2bEmail()` nam trong `app/services/mail.server.ts`.

Template variables:

- `{first_name}`
- `{last_name}`
- `{email}`
- `{store_name}`
- `{store_email}`
- Rieng shop `k60mtz-0x.myshopify.com` co them `{phone_number}`, `{company}`.

Recipient logic:

- `B1`: gui den `emailTemplate.to` neu co, fallback `shopEmail`; co ho tro `cc`.
- `B2`, `B3`, `B4`: gui den `customer.email`.

Queue:

```text
sendB2bEmail()
  -> emailQueue.push()
  -> Klaviyo neu merchant co API key
  -> check quota theo subscription plan
  -> SMTP account 1
  -> SMTP account 2 fallback khi can
```

---

## 16. Translation flow

Admin save translations trong `app.registration.forms_.$id.tsx`:

1. Parse `translations`.
2. `upsertTranslationData(parsedTranslations, shop, formId, "registration_form")`.
3. `upsertB2BMetafieldTranslate(admin.graphql, formId, "registration_form", JSON.stringify(dataTranslate))`.
4. `updateRegistrationFormIdsMetafieldV2(shop, admin.graphql)`.

Storefront React reads:

- `window.sb2bGlData.translationData`.
- Key format: `{formId}_registration_form`.
- Current language detection:
  - `window.Shopify.locale` exact match.
  - Base language tu `window.Shopify.locale`.
  - `window.sb2bGlData.currentLanguage`.
  - Fallback `"Default"`.

Texts co the translate:

- Form texts: `title`, `subTitle`, `ctaButton`, `previosButton`, `nextButton`, `submitMessage`, error messages.
- Question config: `label`, `description`, `placeholder`, `errorMessage`, options.

---

## 17. Handle, Shopify Page va routing

Moi normal registration form gan voi mot Shopify Page.

```text
RegistrationForm.handle
  -> Shopify Page handle
  -> Storefront URL /pages/{handle}

RegistrationForm.pageId
  -> Shopify Page ID
  -> ownerId cua page metafield snap-b2b.config
```

Save flow:

1. Merchant nhap handle trong form builder.
2. Client validate handle khong rong va URL hop le.
3. Server `checkDuplicatePageHandle()` query Shopify Pages va check duplicate.
4. `upsertPage()` tao/cap nhat Page.
5. `updatePageMetafield()` ghi config len Page.
6. Customer vao `/pages/{handle}`.
7. Theme snippet doc `page.metafields['snap-b2b'].config`.
8. React render form.

Default import form:

- Constant: `SYSTEM_DEFAULT_FORM_HANDLE = "system-default-import-form"`.
- Tao boi `getOrCreateDefaultImportForm()`.
- Dung cho import customers.
- `status: false` mac dinh.
- `template: "basic"`.
- `templateSuffix: "b2b-registration"`.
- Neu co pageId hop le thi reuse/update settings.

---

## 18. Webhook subscription flow

File: `app/services/webhook.server.ts`.

Khi subscription inactive/uninstall/downgrade:

```text
deactivateRegistrationForms(shop)
  -> tim active forms
  -> lastStatus = status hien tai
  -> status = false
```

Khi subscription active lai/reinstall/upgrade:

```text
reactivateRegistrationForms(shop)
  -> tim forms co lastStatus != null
  -> status = lastStatus
  -> lastStatus = null
```

---

## 19. Full end-to-end flow

```text
1. Merchant vao Admin Registration
   -> app.registration._index.tsx
   -> chon Create form hoac Manage form

2. Merchant tao/sua form
   -> app.registration.forms_.$id.tsx
   -> cau hinh questions, rules, appearance, approval, handle, translations

3. Save form
   -> validate duplicate handle
   -> tao/cap nhat Shopify Page
   -> save RegistrationForm DB
   -> save translations neu co
   -> update Page metafield snap-b2b.config
   -> update registrationFormIds
   -> update app metafield registration-forms

4. Storefront render
   -> customer vao /pages/{handle}
   -> snippet registration-form.liquid doc page metafield
   -> inject window.snapB2bRegistrationFormData
   -> load React/ReactDOM/registration-form-react.js
   -> index.tsx mount RegistrationForm

5. Customer dien form
   -> initial values tu highlighted options/defaults
   -> conditional rules an/hien fields
   -> multi-step validate tung step
   -> file upload neu co

6. Customer submit
   -> POST /apps/snap-b2b/register
   -> App Proxy auth
   -> verify form id + updatedAt
   -> find email field
   -> duplicate email check ec 700
   -> create B2bCustomer pending
   -> customerRegisterAssignTag
   -> trigger Shopify Flow user-register-for-b2b
   -> send B1/B2

7a. Auto approval
   -> form.approval === "auto"
   -> upsertShopifyCustomers
   -> create/update Shopify customer
   -> merge note/tags
   -> set taxExempt
   -> update B2bCustomer approved
   -> send B3
   -> trigger approve-customer

7b. Manual approval
   -> Admin vao registration-list
   -> approve chay upsertShopifyCustomers nhu auto
   -> reject update status rejected, send B4, trigger reject-customer

8. Customer sees result
   -> success screen voi submitMessage
   -> hoac duplicate email error tren email field
   -> hoac generic ErrorMessage
```

---

## 20. Gotchas

| Gotcha | Chi tiet |
|---|---|
| `previosButton` typo | Field sai chinh ta nhung dang la contract DB/UI/i18n, khong doi tuy tien |
| `registration-forms` vs `setting-registration-form` | Co 2 app metafield keys, can de y khi debug storefront block stale data |
| `bodyHtml` tao page moi | Code hien tai co string `'<div id="sb2b-page-content"></div'` thieu dau `>` dong, nhung snippet/block van co container rieng |
| `FileUpload multiple` | Input file hardcode `multiple={true}` |
| Password default | Neu approve ma khong co password, server dung `"abc@123"` |
| Duplicate email | Unique theo `[shop, email]`, API cung check truoc va tra `ec: 700` |
| Duplicate handle | Check tren Shopify Pages, khong chi registration forms |
| Hardcoded redirect | Shop `skylos-foods.myshopify.com` redirect `/` sau submit success |
| Storefront operator | Storefront dung `isNot`, trong app interface co `notIs` |
| Form freshness | Submit verify `id + updatedAt`; form stale se bi reject `Form not found` |


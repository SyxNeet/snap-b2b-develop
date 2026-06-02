Verdict tổng thể: TẤT CẢ 6 COMMENT ĐỀU ĐÚNG VÀ QUAN TRỌNG
Đây là review chất lượng cao — bắt đúng những vấn đề mà plan có thể gây bug thật khi chạy production. Tôi confirm cả 6 và đưa solution chi tiết cho từng cái.

1. [High] Save form flow thiếu transaction/outbox
   Đánh giá: ĐÚNG — production correctness blocker
   Current flow (Section 6):

1. checkDuplicatePageHandle (Shopify call)
1. upsertPage (Shopify - tạo Page)
1. prisma.create (DB)
1. updatePageMetafield + upsertAppMetafield (parallel Shopify calls)
   4 failure scenarios plan chưa cover:

Scenario Hậu quả
Step 2 OK, step 3 fail Orphan Shopify Page — merchant không thấy form trong app nhưng Page tồn tại trên Shopify
Step 3 OK, step 4 fail DB có form, page không có metafield → storefront render trống/lỗi
Step 3 OK, step 5 fail DB có form, theme editor block không thấy → list stale
Network timeout giữa chừng Status không xác định, retry có thể duplicate
Solution đề xuất: Outbox pattern + sync state columns
Schema thêm:

model RegistrationForm {
// ... existing fields
syncStatus SyncStatus @default(PENDING)
lastSyncedAt DateTime?
lastSyncError String?
// ...
}
enum SyncStatus { PENDING SYNCED FAILED }
/// Outbox pattern - tasks Shopify side effects de retry duoc khi fail
model IntegrationJob {
id String @id @default(cuid())
shop String
type IntegrationJobType
payload Json
status JobStatus @default(PENDING)
attempts Int @default(0)
maxAttempts Int @default(5)
lastError String?
scheduledAt DateTime @default(now())
completedAt DateTime?
createdAt DateTime @default(now())
updatedAt DateTime @updatedAt
@@index([shop, status, scheduledAt])
}
enum IntegrationJobType {
SHOPIFY_PAGE_UPSERT
SHOPIFY_PAGE_DELETE
SHOPIFY_PAGE_METAFIELD_UPDATE
SHOPIFY_APP_METAFIELD_UPDATE
SHOPIFY_CUSTOMER_UPSERT
}
enum JobStatus { PENDING RUNNING COMPLETED FAILED DEAD_LETTER }
Flow mới:

async function updateForm(shop, id, input) {
return await prisma.$transaction(async (tx) => {
// 1. Write DB FIRST (source of truth)
const form = await tx.registrationForm.update({ where, data });

    // 2. Enqueue Shopify side effects trong same tx
    await tx.integrationJob.createMany({
      data: [
        { shop, type: "SHOPIFY_PAGE_UPSERT", payload: { formId: form.id, ... } },
        { shop, type: "SHOPIFY_PAGE_METAFIELD_UPDATE", payload: { ... } },
        { shop, type: "SHOPIFY_APP_METAFIELD_UPDATE", payload: { ... } },
      ],
    });

    return form;

});
// Worker (P1: in-process; P7: BullMQ) poll IntegrationJob, dispatch, retry exponential backoff
}
Mức độ impl ở P1:

✅ Schema (IntegrationJob model + SyncStatus columns)
✅ Service write DB trong transaction + enqueue jobs
✅ In-process worker simple: sau khi updateForm return, fire-and-forget processIntegrationJobs(shop) đọc PENDING jobs, dispatch
⏭ Defer P7: cron retry, dead letter queue, BullMQ swap
Cost: 1 model + 1 enum + service refactor ~3 giờ. Value: prevent orphan Shopify resources, fix data inconsistency tự động qua retry.

→ MUST FIX P0

2. [High] isQuestionVisible() sai với checkbox + multi-rule conflict
   Đánh giá: ĐÚNG — functional bug
   Bug 1: Checkbox value là string[], === so sánh fail

// Current code line 741
case "is": return value === c.value;
Customer chọn checkbox ["red", "blue"], condition is "red" → ["red", "blue"] === "red" → false. Rule fail mặc dù answer thực có "red".

Bug 2: String(value) trên array → "red,blue"

case "contain": return String(value ?? "").includes(String(c.value));
String(["red", "blue"]) = "red,blue". contain "blue" accidentally pass nhờ comma. Edge case nhưng semantic không đúng.

Bug 3: Multi-rule cùng targetQuestionId không define

Current code line 751:

for (const rule of applicableRules) {
// ...
if (!result) return false; // any rule says hide -> hidden
}
→ "Any false hides" — không có trong SRS, không communicate cho merchant. Merchant tạo 2 rules show/hide overlap → behavior unpredictable.

Solution: per-type evaluator + chốt multi-rule policy
Per-type condition evaluator:

function evaluateCondition(
condition: Rule["conditions"][number],
sourceQuestion: Question,
sourceValue: unknown,
): boolean {
// Checkbox: value là array
if (sourceQuestion.type === "checkbox") {
const arr = Array.isArray(sourceValue) ? sourceValue : [];
const target = String(condition.value);
switch (condition.operator) {
case "is": return arr.includes(target);
case "isNot": return !arr.includes(target);
case "contain": return arr.some((v) => String(v).includes(target));
case "notContain": return arr.every((v) => !String(v).includes(target));
}
}

// Terms: value là boolean
if (sourceQuestion.type === "termAndCondition") {
const bool = Boolean(sourceValue);
switch (condition.operator) {
case "is": return bool === Boolean(condition.value);
case "isNot": return bool !== Boolean(condition.value);
case "contain":
case "notContain": return false; // không meaningful với boolean
}
}

// String scalar (rest)
const str = String(sourceValue ?? "");
const target = String(condition.value);
switch (condition.operator) {
case "is": return str === target;
case "isNot": return str !== target;
case "contain": return str.includes(target);
case "notContain": return !str.includes(target);
}
}
Multi-rule policy — chốt: max 1 rule per targetQuestionId

Lý do:

Đơn giản nhất cho merchant hiểu
Match Typeform, JotForm, Tally — tất cả enforce 1 rule per target
UI builder validate ngay khi merchant tạo rule conflict
Backend enforce ở validateRulesAgainstQuestions:
const seen = new Set<number>();
for (const rule of rules) {
if (seen.has(rule.targetQuestionId)) {
throw new Error(`Multiple rules target question ${rule.targetQuestionId}`);
}
seen.add(rule.targetQuestionId);
}
Alternative nếu cần multi-rule sau (defer P7): thêm Rule.priority Int + define "first matching wins" hoặc "all must pass".

→ MUST FIX P0

3. [High] Storefront alias import Zod runtime — bundle risk
   Đánh giá: ĐÚNG — build/perf concern
   Verify claims:

Zod v3 minified gzipped: ~13KB, không phải 5KB như plan claim. Off ~2.5x.
Theme extension package.json hiện không có zod → build sẽ fail với current alias config
Even nếu add zod, ship Zod runtime cho mọi page load storefront = perf hit
Solution: tách registration-types.ts pure (KHÔNG import Zod)
File structure mới:

app/utils/
├── registration-types.ts # Pure TS + pure helpers, NO Zod (shared backend + storefront)
└── schemas/
├── registration.ts # Zod schemas + Zod-only validators (imports types từ above)
└── migrations.ts
registration-types.ts chứa:

Pure TypeScript types/interfaces: Question, Rule, QuestionAnswer, TextLineQuestion, InputQuestion...
Pure constants: INPUT_QUESTION_TYPES, DISPLAY_QUESTION_TYPES
Pure type guards: isInputQuestion, isInputQuestionType (no Zod, dùng Set)
Pure runtime helper: isQuestionVisible, evaluateCondition
NO import { z } from "zod"
schemas/registration.ts chứa:

import \* as Types from "../registration-types"
Zod schemas (InputQuestionSchema, QuestionSchema, ...)
Validators Zod-based: validateAnswerValueByQuestionType (dùng Zod per-type), validatePublishableForm, validateRulesAgainstQuestions, validateAnswersAgainstForm, validateUniqueQuestionIds
Re-export z.infer types để verify match với pure types
Storefront import:

import {
isInputQuestion,
isQuestionVisible,
type Question,
type QuestionAnswer,
} from "../../../app/utils/registration-types"; // path or alias
→ Zero Zod runtime trong storefront bundle.

Backend import:

import { isInputQuestion, isQuestionVisible } from "~/utils/registration-types";
import { QuestionSchema, validateAnswersAgainstForm } from "~/utils/schemas/registration";
Verify pure types == Zod inferred types:

// app/utils/schemas/registration.ts (bottom of file)
import type \* as Pure from "../registration-types";
type \_Assert1 = Pure.Question extends z.infer<typeof QuestionSchema> ? true : false;
type \_Assert2 = z.infer<typeof QuestionSchema> extends Pure.Question ? true : false;
// Phải `true` ở compile time, fail nếu drift
→ MUST FIX P0

4. [Medium] File upload contract mâu thuẫn
   Đánh giá: ĐÚNG — inconsistency
   Section 7 P3 nói "base64 trong submit payload":

"P3 chỉ accept file < 1MB qua single upload (base64 encode trong payload submit)"

Section 5.10 schema:

fileUpload: z.array(z.string().url()),
Conflict rõ ràng.

Solution: Always upload first, then submit URLs
Flow chuẩn (cả P3 và P7):

Customer chọn file
Storefront POST /apps/wi-b2b/upload (P3 inline strategy) → return URL
Storefront store URL trong answer.value (array of URLs)
Submit payload chứa URLs đã upload xong
Schema giữ z.array(z.string().url()) — consistent
P3 inline route:

// app/routes/api.proxy.upload.ts (P3)
export async function action({ request }) {
const { admin } = await authenticate.public.appProxy(request);
const formData = await request.formData();
const file = formData.get("file") as File;

if (file.size > 1024 \* 1024) {
return json({ success: false, ec: 413, msg: "File too large, max 1MB at P3" }, 413);
}

// UploadStrategy.upload() → Shopify Files API
const strategy = new InlineUploadStrategy();
const { url } = await strategy.upload(file, { admin, shop });

return json({ success: true, url });
}
P7 chunked: thêm /apps/wi-b2b/upload-chunk + /apps/wi-b2b/assemble-chunks (đã có stub).

Update plan:

Section 7 file upload subsection: thay "base64 encode trong payload" thành "upload to /apps/wi-b2b/upload first, then submit URLs"
Section 5.10 schema giữ nguyên z.array(z.string().url()) — đúng
→ SHOULD FIX P1

5. [Medium] Hidden field answer policy
   Đánh giá: ĐÚNG — security gap
   Current behavior chưa define. 3 risk:

Stale data: customer fill field, sau đó field bị conditional rule ẩn — answer cũ vẫn submit → save vào DB
Injected data: malicious storefront include answer cho hidden field
Display inconsistency: 2 admin xem submission khác nhau (server time vs render time)
Solution: REJECT hidden answers (defense in depth)
Concur với recommendation của reviewer.

Add to validateAnswersAgainstForm:

for (const answer of answers) {
const question = inputById.get(answer.id);
if (!question) throw new Error(`Answer references non-input or unknown question ${answer.id}`);

// Phase 2.5: reject answer cho hidden field
const visible = isQuestionVisible(answer.id, questions, rules, answers);
if (!visible) {
throw new Error(`Answer for hidden question ${answer.id} not allowed`);
}

validateAnswerValueByQuestionType(question, answer);
}
Storefront contract: khi field bị ẩn, storefront cũng phải clear value + skip khi build payload. Backend reject là defense layer thứ 2.

Edge case lưu ý: isQuestionVisible đánh giá với answers từ payload submit. Nếu customer A trigger rule ẩn field X, submit answer cho X → backend tính X hidden (theo current answers) → reject. Đúng.

→ SHOULD FIX P1

6. [Medium] dateTime quá chặt
   Đánh giá: ĐÚNG — SRS compliance gap
   Plan section 5.10:

dateTime: z.string().datetime(),
z.string().datetime() chỉ accept ISO 8601 full format: 2026-05-19T14:30:00Z.

SRS US-01 section 2.4 (dòng L1017-1042):

Config: showDate?: boolean, showTime?: boolean
4 modes: date-only, time-only, both, none-invalid
Schema reject hợp lệ:

"2026-05-19" (date-only) → fail
"14:30" (time-only) → fail
Solution: schema dynamic theo question.config.showDate/showTime
Storage format chuẩn hoá:

showDate && showTime → ISO datetime "2026-05-19T14:30:00Z"
showDate && !showTime → date string "2026-05-19" (YYYY-MM-DD)
!showDate && showTime → time string "14:30" (HH:mm)
Validator update:

function validateDateTimeAnswer(question: InputQuestion, value: unknown) {
const config = question.config;
const str = String(value);

if (config.showDate && config.showTime) {
if (!z.string().datetime({ offset: true }).safeParse(str).success) {
throw new Error(`Invalid ISO datetime for question ${question.id}`);
}
} else if (config.showDate) {
if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      throw new Error(`Invalid date format (YYYY-MM-DD) for question ${question.id}`);
    }
  } else if (config.showTime) {
    if (!/^\d{2}:\d{2}(:\d{2})?$/.test(str)) {
throw new Error(`Invalid time format (HH:mm) for question ${question.id}`);
}
} else {
throw new Error(`dateTime question ${question.id} must have showDate or showTime`);
}
}
Update AnswerValueSchemaByType:

dateTime: z.string().min(1), // basic shape check; detailed check ở validateDateTimeAnswer
Question config schema thêm validation:

// In InputQuestionConfigSchema.superRefine
if (question.type === "dateTime" && !config.showDate && !config.showTime) {
ctx.addIssue({ message: "dateTime must enable showDate or showTime" });
}
→ SHOULD FIX P1

Tóm tắt verdict

# Issue Verdict Priority Cost

1 Transaction/outbox/sync ✅ Đúng P0 ~3h (1 model + sync columns + service refactor)
2 isQuestionVisible() ✅ Đúng P0 ~1h (per-type evaluator + multi-rule policy)
3 Storefront Zod bundle ✅ Đúng P0 ~1h (split registration-types.ts pure)
4 File upload contract ✅ Đúng P1 ~30min (upload route + flow doc)
5 Hidden field policy ✅ Đúng P1 ~15min (1 check trong validator)
6 dateTime quá chặt ✅ Đúng P1 ~30min (dynamic validator)
Tổng: ~6.5h design + implement.

Tất cả 6 đều phải fix. 3 issue P0 là production blocker (data inconsistency, functional bug, build risk).

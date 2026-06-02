import { BlockStack, Box, ChoiceList, Modal, Text } from "@shopify/polaris";
import { useEffect, useMemo, useState } from "react";
import Papa from "papaparse";
import fileSaver from "file-saver";
import { htmlToText } from "html-to-text";
import type { B2bCustomer } from "~/utils/interfaces/registration";

type CustomersSelected =
  | "current_page"
  | "selected_customers"
  | "all_customers";
type FileFormat = "csv_excel" | "csv_plain";

type ExportFieldDef = {
  id: string;
  label: string;
  header: string;
  getValue: (customer: B2bCustomer) => string;
  disabled?: boolean;
};

/** Chuẩn hoá label (loại bỏ HTML entities, thừa khoảng trắng...). */
function normalizeLabel(label: unknown): string {
  const raw = typeof label === "string" ? label : "";
  // htmlToText can be expensive; avoid it unless the label contains HTML or entities.
  const text =
    raw && /[<&]/.test(raw) ? htmlToText(raw, { wordwrap: false }) : "";
  return (text || raw || "").trim();
}

/** Convert answer theo loại câu hỏi (fileUpload/checkbox/term...) về string để export. */
function formatAnswerValue(
  question: any,
  answer: { value: any; urls?: string[] } | undefined,
): string {
  const type = question?.type;
  const value = answer?.value;
  const urls = answer?.urls;

  if (type === "fileUpload") {
    if (urls?.[0]) return normalizeValue(urls[0]);
    if (Array.isArray(value) && value[0]) return normalizeValue(value[0]);
    return normalizeValue(value);
  }

  if (type === "checkbox") {
    if (Array.isArray(value)) return value.map(normalizeValue).join("\n");
    return normalizeValue(value);
  }

  if (type === "termAndCondition") {
    return value ? "Check" : "Uncheck";
  }

  return normalizeValue(value);
}

/**
 * Tạo danh sách cột export động từ danh sách customers (gộp theo form + map answer theo matcher).
 */
function buildDynamicFieldDefs(customers: B2bCustomer[]): ExportFieldDef[] {
  const defsById = new Map<string, ExportFieldDef>();

  const processedFormIds = new Set<number | string>();

  type CustomerIndex = {
    answersById: Map<number, { value: any; urls?: string[] }>;
    byDropType: Map<string, any>;
    byId: Map<number, any>;
    bySaveAs: Map<string, any[]>;
    byLabelType: Map<string, any[]>;
    metaByQuestionId: Map<
      number,
      { saveAsKey: string; labelKey: string; typeKey: string }
    >;
  };

  const customerIndexCache = new WeakMap<object, CustomerIndex>();

  /**
   * Lấy index của customer để tra cứu câu hỏi/answer nhanh hơn.
   */
  const getCustomerIndex = (customer: B2bCustomer): CustomerIndex => {
    const cached = customerIndexCache.get(customer as any);
    if (cached) return cached;

    const answersById = new Map<number, { value: any; urls?: string[] }>();
    for (const a of customer?.answers ?? []) {
      if (typeof a?.id === "number") answersById.set(a.id, a);
    }

    const byDropType = new Map<string, any>();
    const byId = new Map<number, any>();
    const bySaveAs = new Map<string, any[]>();
    const byLabelType = new Map<string, any[]>();
    const metaByQuestionId = new Map<
      number,
      { saveAsKey: string; labelKey: string; typeKey: string }
    >();

    for (const q of customer?.form?.questions ?? []) {
      if (typeof q?.id === "number") byId.set(q.id, q);
      const saveAsKey = toKey(q?.config?.saveAs);
      const labelKey = toKey(normalizeLabel(q?.config?.label));
      const typeKey = toKey(q?.type);

      if (typeof q?.id === "number") {
        metaByQuestionId.set(q.id, { saveAsKey, labelKey, typeKey });
      }

      const dropType = toKey(q?.config?.dropType);
      if (q?.type === "dropdown" && dropType) {
        if (!byDropType.has(dropType)) byDropType.set(dropType, q);
      }

      if (saveAsKey) {
        const list = bySaveAs.get(saveAsKey) ?? [];
        list.push(q);
        bySaveAs.set(saveAsKey, list);
      }

      if (labelKey && typeKey) {
        const k = `${typeKey}::${labelKey}`;
        const list = byLabelType.get(k) ?? [];
        list.push(q);
        byLabelType.set(k, list);
      }
    }

    const index: CustomerIndex = {
      answersById,
      byDropType,
      byId,
      bySaveAs,
      byLabelType,
      metaByQuestionId,
    };

    customerIndexCache.set(customer as any, index);
    return index;
  };

  const toKey = (value: unknown) =>
    (typeof value === "string" ? value : "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");

  const toIdPart = (value: string) => value.replace(/[^a-z0-9]+/gi, "_");

  /**
   * Các field cơ bản luôn có: email, status
   */
  defsById.set("email", {
    id: "email",
    label: "Email",
    header: "Email",
    getValue: (customer) => normalizeValue(customer.email),
    disabled: true,
  });
  defsById.set("status", {
    id: "status",
    label: "Status",
    header: "Status",
    getValue: (customer) => normalizeValue(customer.status),
  });

  const excludedSaveAs = new Set<string>([
    "password",
    // internal/non-export fields
    "note",
  ]);

  /**
   * Duyệt qua từng customer và câu hỏi trong form để xây dựng định nghĩa cột export.
   */
  for (const customer of customers) {
    const formId = customer?.form?.id;
    if (formId !== undefined && formId !== null) {
      if (processedFormIds.has(formId)) continue;
      processedFormIds.add(formId);
    }

    for (const question of customer?.form?.questions ?? []) {
      const saveAs = question?.config?.saveAs;
      const hasSaveAs = typeof saveAs === "string" && saveAs.trim().length > 0;
      const baseSaveAs = hasSaveAs ? saveAs.trim() : "";
      const dropType = question?.config?.dropType;
      const normalizedDropType =
        typeof dropType === "string" ? dropType.trim() : "";

      const label = normalizeLabel(question?.config?.label);
      const labelKey = toKey(label);
      const typeKey = toKey(question?.type);

      if (hasSaveAs && excludedSaveAs.has(baseSaveAs)) continue;

      /**
       * Loại bỏ các cột "email" và "status" trùng lặp từ câu hỏi trong form.
       */
      if (hasSaveAs && (baseSaveAs === "email" || baseSaveAs === "status")) {
        continue;
      }

      /**
       * Xây dựng ID cột export dựa trên loại câu hỏi và các key (dropType/label/type/saveAs).
       */
      const idBase =
        question?.type === "dropdown" && normalizedDropType
          ? normalizedDropType
          : `${hasSaveAs ? baseSaveAs : "q"}__${toIdPart(
              `${typeKey || "question"}__${labelKey || ""}`,
            )}`;

      const id = idBase;

      /**
       * Nếu chưa có định nghĩa cột với ID này thì tạo mới và thêm vào defsById.
       */
      if (!defsById.has(id)) {
        const displayLabel =
          label || (hasSaveAs ? baseSaveAs : `Question ${question.id}`);

        const matcher =
          question?.type === "dropdown" && normalizedDropType
            ? { kind: "dropType" as const, dropType: normalizedDropType }
            : labelKey
              ? {
                  kind: "label" as const,
                  labelKey,
                  typeKey,
                  saveAsKey: toKey(baseSaveAs),
                }
              : hasSaveAs
                ? { kind: "saveAs" as const, saveAsKey: toKey(baseSaveAs) }
                : { kind: "id" as const, id: question.id };

        defsById.set(id, {
          id,
          label: displayLabel,
          header: displayLabel,
          getValue: (c) => {
            if (id === "email") return normalizeValue(c.email);
            if (id === "status") return normalizeValue(c.status);

            const index = getCustomerIndex(c);

            if (matcher.kind === "dropType") {
              const q = index.byDropType.get(toKey(matcher.dropType));
              const answer = q ? index.answersById.get(q.id) : undefined;
              return formatAnswerValue(q, answer);
            }

            let q = undefined as any;

            if (matcher.kind === "label") {
              const key = `${matcher.typeKey}::${matcher.labelKey}`;
              const candidates = index.byLabelType.get(key) ?? [];
              if (candidates.length > 1 && matcher.saveAsKey) {
                q =
                  candidates.find(
                    (item) => toKey(item?.config?.saveAs) === matcher.saveAsKey,
                  ) ?? candidates[0];
              } else {
                q = candidates[0];
              }
            } else if (matcher.kind === "saveAs") {
              q = (index.bySaveAs.get(matcher.saveAsKey) ?? [])[0];
            } else if (matcher.kind === "id") {
              q = index.byId.get(matcher.id as any);
            }

            if (!q) return "";
            const answer = index.answersById.get(q.id);
            return formatAnswerValue(q, answer);
          },
          disabled: id === "email",
        });
      }
    }
  }

  /**
   * Sắp xếp các cột export theo thứ tự ưu tiên
   */
  const preferredOrder = [
    "firstName",
    "lastName",
    "email",
    "phoneNumber",
    "company",
    "address",
    "city",
    "postalCode",
    "country",
    "state",
    "status",
  ];

  const all = Array.from(defsById.values());
  const orderIndex = new Map(preferredOrder.map((k, i) => [k, i] as const));
  all.sort((a, b) => {
    const aKey = a.id.split("__")[0];
    const bKey = b.id.split("__")[0];
    const ai = orderIndex.get(aKey);
    const bi = orderIndex.get(bKey);
    if (ai !== undefined && bi !== undefined) return ai - bi;
    if (ai !== undefined) return -1;
    if (bi !== undefined) return 1;
    return a.header.localeCompare(b.header);
  });

  return all;
}

function normalizeValue(value: unknown): string {
  // Chuẩn hoá mọi giá trị về string (an toàn cho CSV).
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean")
    return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function ExportCustomersModal({
  open,
  onClose,
  currentPageCustomers,
  selectedCustomers,
  allCustomers,
}: {
  open: boolean;
  onClose: () => void;
  currentPageCustomers: B2bCustomer[];
  selectedCustomers: B2bCustomer[];
  allCustomers: B2bCustomer[];
}) {
  const [customersSelected, setCustomersSelected] =
    useState<CustomersSelected>("all_customers");

  /**
   * Tạo danh sách cột export động từ danh sách customers (gộp theo form + map answer theo matcher).
   */
  const allFieldDefs = useMemo(() => {
    const sourceForFields =
      allCustomers.length > 0
        ? allCustomers
        : selectedCustomers.length > 0
          ? selectedCustomers
          : currentPageCustomers;
    return buildDynamicFieldDefs(sourceForFields);
  }, [allCustomers, currentPageCustomers, selectedCustomers]);
  const [selectedFields, setSelectedFields] = useState<string[]>([]);
  const [fileFormat, setFileFormat] = useState<FileFormat>("csv_excel");

  /**
   * Mặc định chọn tất cả các field khi mở modal (nếu chưa chọn).
   */
  useEffect(() => {
    if (selectedFields.length > 0) return;
    if (allFieldDefs.length === 0) return;

    const next = new Set(allFieldDefs.map((f) => f.id));
    next.add("email");
    setSelectedFields(Array.from(next));
  }, [allFieldDefs, selectedFields.length]);

  /** Các field được chọn để export. */
  const selectedFieldDefs = useMemo(() => {
    const selected = new Set(selectedFields);
    return allFieldDefs.filter((field) => selected.has(field.id));
  }, [allFieldDefs, selectedFields]);

  /** export customers */
  const handleExport = async () => {
    // Tạo dữ liệu CSV theo customersSelected + selectedFieldDefs và tải về file.
    const source =
      customersSelected === "current_page"
        ? currentPageCustomers
        : customersSelected === "selected_customers"
          ? selectedCustomers
          : allCustomers;

    const fields = selectedFieldDefs.map((field) => field.header);

    const data: string[][] = [];
    const batchSize = 500;
    for (let i = 0; i < source.length; i += 1) {
      data.push(selectedFieldDefs.map((field) => field.getValue(source[i])));
      if (i > 0 && i % batchSize === 0) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }

    const csv = Papa.unparse(
      {
        fields,
        data,
      },
      {
        quotes: true,
        skipEmptyLines: true,
      },
    );
    const csvWithEncoding = fileFormat === "csv_excel" ? `\ufeff${csv}` : csv;

    const blob = new Blob([csvWithEncoding], {
      type: "text/csv;charset=utf-8;",
    });

    fileSaver.saveAs(blob, "customers_export.csv");
    onClose();
  };

  const currentPageDisabled = currentPageCustomers.length === 0;
  const selectedCustomersDisabled = selectedCustomers.length === 0;
  const exportDisabled = selectedFieldDefs.length === 0;

  return (
    <Modal
      open={open}
      title="Export customers"
      onClose={onClose}
      primaryAction={{
        content: "Export customers",
        onAction: handleExport,
        disabled: exportDisabled,
      }}
      secondaryActions={[
        {
          content: "Cancel",
          onAction: onClose,
        },
      ]}
    >
      <Box padding="400">
        <BlockStack gap="300">
          <BlockStack gap="100">
            <Text as="h2" variant="headingSm">
              Customers selected
            </Text>
            <ChoiceList
              title="Customers selected"
              titleHidden
              choices={[
                {
                  label: "Current page",
                  value: "current_page",
                  disabled: currentPageDisabled,
                },
                {
                  label: "All customers",
                  value: "all_customers",
                },
                {
                  label: `Selected: ${selectedCustomers?.length || 0} customers`,
                  value: "selected_customers",
                  disabled: selectedCustomersDisabled,
                },
              ]}
              selected={[customersSelected]}
              onChange={(selected) => {
                const next =
                  (selected?.[0] as CustomersSelected | undefined) ??
                  "all_customers";
                setCustomersSelected(next);
              }}
            />
          </BlockStack>

          <BlockStack gap="100">
            <Text as="h2" variant="headingSm">
              Fields included
            </Text>

            <Text as="p" variant="bodyMd" tone="subdued">
              Select the fields you want to include in your export.
            </Text>
            <ChoiceList
              title="Fields included"
              titleHidden
              allowMultiple
              choices={allFieldDefs.map((field) => ({
                label: field.label,
                value: field.id,
                disabled: field.disabled || field.id === "email",
              }))}
              selected={selectedFields}
              onChange={(selected) => {
                const next = new Set(selected as string[]);
                next.add("email");
                setSelectedFields(Array.from(next));
              }}
            />
          </BlockStack>

          <BlockStack gap="100">
            <Text as="h2" variant="headingSm">
              File format
            </Text>
            <ChoiceList
              title="File format"
              titleHidden
              choices={[
                {
                  label:
                    "CSV for Excel, Numbers, or other spreadsheet programs",
                  value: "csv_excel",
                },
                {
                  label: "Plain CSV file",
                  value: "csv_plain",
                },
              ]}
              selected={[fileFormat]}
              onChange={(selected) => {
                const next =
                  (selected?.[0] as FileFormat | undefined) ?? "csv_excel";
                setFileFormat(next);
              }}
            />
          </BlockStack>
        </BlockStack>
      </Box>
    </Modal>
  );
}

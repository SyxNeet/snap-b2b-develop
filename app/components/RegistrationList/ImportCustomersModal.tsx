import {
  Modal,
  DropZone,
  Text,
  InlineStack,
  BlockStack,
  Box,
  Button,
  Select,
  Link,
  Banner,
  Spinner,
  Checkbox,
} from "@shopify/polaris";
import TextfieldTagInput from "~/components/TextfieldTagInput";
import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import * as XLSX from "xlsx";
import type {
  Form,
  ImportCustomersModalProps,
} from "~/utils/interfaces/registration";
import { stripHtml, normalizeKey, isFreePlan } from "~/utils/helper";
import { DEFAULT_IMPORT_QUESTIONS } from "~/utils/constants";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_ROWS = 10000;
const MAX_ROWS_FREE_PLAN = 500;
const CHUNK_SIZE = 100; // Number of rows per chunk to send to API
const PARALLEL_CHUNKS = 2; // Number of chunks to process in parallel
const ALLOWED_MIME_TYPES = [
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "application/csv",
];

const validateFileType = (file: File): boolean => {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    const ext = file.name.split(".").pop()?.toLowerCase();
    return ext === "csv" || ext === "xlsx" || ext === "xls";
  }
  return true;
};

const getFormFieldsForImport = (form?: Form) => {
  const questions = form ? form.questions : DEFAULT_IMPORT_QUESTIONS;
  return questions.map((q: any) => {
    const label = q.config?.label || `Question ${q.id}`;
    const cleanLabel = stripHtml(label);
    return {
      cleanLabel,
      isRequired: q.config?.required === true,
      normalizedLabel: normalizeKey(cleanLabel),
      id: q.id,
    };
  });
};

const validateImportData = (
  data: Record<string, unknown>[],
  form?: Form,
  maxRows?: number,
): string | null => {
  if (!data || data.length === 0) {
    return "No rows found in the uploaded file.";
  }
  const rowLimit = maxRows || MAX_ROWS;
  if (data.length > rowLimit) {
    return `File contains too many rows. Maximum allowed: ${rowLimit.toLocaleString()}.`;
  }

  const uploadedHeadersNormalized = Object.keys(data[0]).map(normalizeKey);
  const formFields = getFormFieldsForImport(form);
  const missingHeaders: string[] = [];

  // Check for missing required columns
  formFields.forEach(({ cleanLabel, isRequired, normalizedLabel }) => {
    if (isRequired && !uploadedHeadersNormalized.includes(normalizedLabel)) {
      missingHeaders.push(cleanLabel);
    }
  });

  if (missingHeaders.length > 0) {
    return `Missing required column(s): ${missingHeaders.join(", ")}.`;
  }

  return null;
};

export const ImportCustomersModal = ({
  open,
  onClose,
  forms,
  onRefresh,
  subscriptionPlan = "free",
}: ImportCustomersModalProps) => {
  // Calculate max rows based on subscription plan
  const maxRows = useMemo(
    () => (isFreePlan(subscriptionPlan) ? MAX_ROWS_FREE_PLAN : MAX_ROWS),
    [subscriptionPlan],
  );

  // State
  const [selectedFormId, setSelectedFormId] = useState<string | undefined>(
    undefined,
  );
  const [file, setFile] = useState<File | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<Record<string, unknown>[]>([]);
  const [importResult, setImportResult] = useState<{
    success: number;
    failed: number;
    errors: Array<{ row?: number; email?: string; reason: string }>;
  } | null>(null);
  const [autoTag, setAutoTag] = useState(true);
  const [customTag, setCustomTag] = useState<string[]>([]);
  const [autoApprove, setAutoApprove] = useState(true);
  const [overrideExisting, setOverrideExisting] = useState(true);

  // Refs
  const fileReaderRef = useRef<FileReader | null>(null);
  const currentFormIdRef = useRef<string | undefined>(undefined);
  const isCancelledRef = useRef<boolean>(false);

  // Computed
  const selectedForm = useMemo(
    () => forms.find((f) => f.id.toString() === selectedFormId),
    [forms, selectedFormId],
  );
  const hasForms = forms.length > 0;

  // Cleanup
  const abortFileReader = useCallback(() => {
    if (fileReaderRef.current) {
      fileReaderRef.current.abort();
      fileReaderRef.current = null;
    }
  }, []);

  // Warn user before leaving page during import
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isProcessing) {
        e.preventDefault();
        e.returnValue =
          "Import is in progress. If you leave, the process will be cancelled.";
        return e.returnValue;
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isProcessing]);

  useEffect(() => {
    // Only reset if form actually changed and it's not the initial load or "no form" case
    if (hasForms && currentFormIdRef.current !== selectedFormId) {
      // Cancel any ongoing import when form changes
      isCancelledRef.current = true;
      abortFileReader();
      setFile(null);
      setErrorMsg(null);
      setParsedData([]);
      setImportStatus(null);
      setIsProcessing(false);
      setImportResult(null);
      setAutoTag(true);
      setCustomTag([]);
      setAutoApprove(true);
      setOverrideExisting(true);
      currentFormIdRef.current = selectedFormId;
      isCancelledRef.current = false;
    }
    return () => {
      abortFileReader();
    };
  }, [selectedFormId, abortFileReader, hasForms]);

  // Handle close with refresh logic
  const handleClose = useCallback(() => {
    // Cancel import if in progress
    if (isProcessing) {
      isCancelledRef.current = true;
    }

    // Refresh if we have import results (success or failure)
    if (importResult && importResult.success > 0 && onRefresh) {
      onRefresh();
    }
    onClose();
  }, [onClose, importResult, onRefresh, isProcessing]);

  const handleCancelImport = useCallback(() => {
    if (isProcessing) {
      isCancelledRef.current = true;
      setImportStatus("Cancelling import...");
    }
  }, [isProcessing]);

  // Actions
  const downloadSampleFile = () => {
    const formFields = getFormFieldsForImport(selectedForm);
    const headers = formFields.map(({ cleanLabel, isRequired }) =>
      isRequired ? `${cleanLabel} (required)` : cleanLabel,
    );
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template");
    const fileName = selectedForm
      ? `sample_${selectedForm.formName.replace(/\s+/g, "_")}.csv`
      : "sample_default_import.csv";
    XLSX.writeFile(wb, fileName);
  };

  const handleDropZoneDrop = useCallback(
    (_dropped: File[], accepted: File[]) => {
      const droppedFile = accepted[0];
      // Only require selectedForm if there are forms to select from
      if (!droppedFile || (hasForms && !selectedForm)) return;

      abortFileReader();
      setFile(droppedFile);
      setErrorMsg(null);
      setImportStatus(null);
      setIsProcessing(true);
      setParsedData([]);
      setImportResult(null);

      const handleError = (msg: string) => {
        setErrorMsg(msg);
        setFile(null);
        setParsedData([]);
        setImportResult(null);
        setIsProcessing(false);
      };

      if (droppedFile.size > MAX_FILE_SIZE) {
        return handleError(
          `File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB.`,
        );
      }
      if (!validateFileType(droppedFile)) {
        return handleError(
          "Invalid file type. Please upload .csv, .xlsx, or .xls.",
        );
      }

      const reader = new FileReader();
      fileReaderRef.current = reader;

      reader.onload = (e) => {
        if (hasForms && currentFormIdRef.current !== selectedFormId) return;

        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, {
            type: "array",
            cellDates: false,
            cellNF: false,
            cellText: false,
          });

          if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
            return handleError("The file does not contain any sheets.");
          }

          const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(
            workbook.Sheets[workbook.SheetNames[0]],
            { defval: "", raw: false },
          );

          if (!jsonData || jsonData.length === 0) {
            return handleError("The file does not contain any data rows.");
          }

          // Remove "(required)" suffix from column names for backward compatibility
          const normalizedData = jsonData.map((row) => {
            const normalizedRow: Record<string, unknown> = {};
            Object.keys(row).forEach((key) => {
              const cleanKey = key.replace(/\s*\(required\)$/i, "").trim();
              normalizedRow[cleanKey] = row[key];
            });
            return normalizedRow;
          });

          const error = validateImportData(
            normalizedData,
            selectedForm,
            maxRows,
          );
          if (error) {
            handleError(error);
          } else {
            setParsedData(normalizedData);
            setIsProcessing(false);
          }
        } catch (err) {
          console.error("File parsing error:", err);
          handleError("Invalid file format.");
        } finally {
          fileReaderRef.current = null;
        }
      };

      reader.onerror = () => {
        handleError("Error reading file.");
        fileReaderRef.current = null;
      };

      reader.onabort = () => {
        setIsProcessing(false);
        fileReaderRef.current = null;
      };

      reader.readAsArrayBuffer(droppedFile);
    },
    [selectedForm, selectedFormId, abortFileReader, hasForms, maxRows],
  );

  // Process a single chunk: send to API and return result
  const processChunk = async (
    chunk: Record<string, unknown>[],
    chunkNumber: number,
  ) => {
    try {
      const response = await fetch("/api/admin/import-customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formId: selectedFormId,
          data: chunk,
          autoTag,
          customTag: !autoTag ? customTag.join(",") : undefined,
          autoApprove,
          overrideExisting,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Chunk ${chunkNumber} failed`);
      }

      const result = await response.json();

      return {
        success: true,
        chunkNumber,
        chunkSize: chunk.length,
        data: result.data || { success: 0, failed: 0, errors: [] },
      };
    } catch (error: any) {
      console.error(`Chunk ${chunkNumber} error:`, error);
      return {
        success: false,
        chunkNumber,
        chunkSize: chunk.length,
        error: error.message || "Chunk processing failed",
      };
    }
  };

  const handleImport = async () => {
    // Only require selectedForm if there are forms
    if ((hasForms && !selectedForm) || parsedData.length === 0) return;

    setIsProcessing(true);
    setErrorMsg(null);
    setImportResult(null);
    isCancelledRef.current = false;

    let totalSuccess = 0;
    let totalFailed = 0;
    const allErrors: any[] = [];
    let processedCount = 0;

    try {
      // Process chunks in parallel batches
      for (
        let i = 0;
        i < parsedData.length;
        i += CHUNK_SIZE * PARALLEL_CHUNKS
      ) {
        // Check if import was cancelled
        if (isCancelledRef.current) {
          setImportStatus(null);
          setErrorMsg(
            `Import cancelled. Successfully imported ${totalSuccess} customer(s), ${processedCount} processed before cancellation.`,
          );
          setImportResult({
            success: totalSuccess,
            failed: totalFailed,
            errors: allErrors,
          });
          return;
        }

        const parallelTasks = [];

        // Create parallel chunk tasks
        for (let j = 0; j < PARALLEL_CHUNKS; j++) {
          const chunkStart = i + j * CHUNK_SIZE;
          if (chunkStart >= parsedData.length) break;

          const chunk = parsedData.slice(chunkStart, chunkStart + CHUNK_SIZE);
          const chunkNumber = Math.floor(chunkStart / CHUNK_SIZE) + 1;
          parallelTasks.push(processChunk(chunk, chunkNumber));
        }

        // Wait for parallel chunks to complete
        const results = await Promise.all(parallelTasks);

        // Aggregate results
        for (const result of results) {
          processedCount += result.chunkSize;

          if (result.success && result.data) {
            totalSuccess += result.data.success || 0;
            totalFailed += result.data.failed || 0;
            if (result.data.errors?.length > 0) {
              allErrors.push(...result.data.errors);
            }
          } else {
            totalFailed += result.chunkSize;
            allErrors.push({
              row: `Chunk ${result.chunkNumber}`,
              email: "Multiple",
              reason: result.error || "Chunk processing failed",
            });
          }
        }

        // Update progress
        setImportStatus(
          `Processing ${processedCount}/${parsedData.length} customers (${Math.round((processedCount / parsedData.length) * 100)}%)...`,
        );
      }

      // Set final results
      setImportResult({
        success: totalSuccess,
        failed: totalFailed,
        errors: allErrors,
      });

      // Helper function for pluralization
      const pluralize = (count: number, singular: string) =>
        count === 1 ? singular : `${singular}s`;

      // Display appropriate message
      if (totalSuccess > 0 && totalFailed > 0) {
        setErrorMsg(
          `Import completed with:\n- Successful ${pluralize(totalSuccess, "import")}: ${totalSuccess}\n- Failed ${pluralize(totalFailed, "import")}: ${totalFailed}`,
        );
      } else if (totalSuccess > 0 && totalFailed === 0) {
        setErrorMsg(
          `Import successfully\n- Successful ${pluralize(totalSuccess, "import")}: ${totalSuccess}\n- Failed ${pluralize(totalFailed, "import")}: ${totalFailed}`,
        );
      } else {
        setErrorMsg(
          `Import completed with:\n- Successful ${pluralize(totalSuccess, "import")}: ${totalSuccess}\n- Failed ${pluralize(totalFailed, "import")}: ${totalFailed}`,
        );
      }
    } catch (err: any) {
      // Only catch unexpected errors here
      setErrorMsg(err.message || "An unexpected error occurred.");
      setImportResult({
        success: totalSuccess,
        failed: totalFailed || parsedData.length,
        errors: allErrors.length > 0 ? allErrors : [{ reason: err.message }],
      });
    } finally {
      setIsProcessing(false);
      setImportStatus(null);
    }
  };

  const fileUpload = !file && !isProcessing && (
    <DropZone.FileUpload actionTitle="Add file" />
  );

  const uploadedFile = (file || isProcessing) && (
    <Box padding="200">
      <InlineStack gap="300" align="center">
        <BlockStack gap="100">
          {isProcessing ? (
            <BlockStack gap="200" align="center" inlineAlign="center">
              <Text variant="bodyMd" as="p" alignment="center">
                {importStatus || "Processing file..."}
              </Text>
              <Spinner size="small" />
            </BlockStack>
          ) : (
            <>
              <Text variant="bodyMd" as="p">
                {file?.name}
              </Text>
              <Text variant="bodySm" as="p" tone="subdued">
                {file && `${(file.size / 1024).toFixed(2)} KB`}
                {parsedData.length > 0 &&
                  ` • ${parsedData.length.toLocaleString()} rows`}
              </Text>
            </>
          )}
        </BlockStack>
      </InlineStack>
    </Box>
  );

  return (
    <Modal open={open} onClose={handleClose} title="Import customers">
      <Modal.Section>
        <BlockStack gap="400">
          {hasForms && (
            <Select
              label=""
              options={[
                { label: "Choose form", value: "", disabled: true },
                ...forms.map((f) => ({
                  label: f.status ? f.formName : `${f.formName} (Deactivated)`,
                  value: f.id.toString(),
                })),
              ]}
              value={selectedFormId || ""}
              onChange={(v) => setSelectedFormId(v)}
            />
          )}

          <DropZone
            onDrop={handleDropZoneDrop}
            accept=".csv, .xlsx, .xls"
            allowMultiple={false}
            disabled={(hasForms && !selectedFormId) || isProcessing}
          >
            {uploadedFile}
            {fileUpload}
          </DropZone>

          {parsedData.length > 0 && !isProcessing && (
            <BlockStack gap="300">
              <Checkbox
                label="Override existing customers information"
                checked={overrideExisting}
                onChange={setOverrideExisting}
              />
              {!selectedFormId && (
                <>
                  <Checkbox
                    label="Auto add tag 'snap-b2b' to imported customers"
                    checked={autoTag}
                    onChange={(checked) => {
                      setAutoTag(checked);
                      if (checked) setCustomTag([]);
                    }}
                  />
                  {!autoTag && (
                    <BlockStack gap="200">
                      <Text as="p" variant="bodyMd">
                        Custom tags
                      </Text>
                      <TextfieldTagInput
                        value={customTag}
                        onAddTag={(tag) => setCustomTag([...customTag, tag])}
                        onRemoveTag={(tag) =>
                          setCustomTag(customTag.filter((t) => t !== tag))
                        }
                        labelHidden
                      />
                    </BlockStack>
                  )}
                  <Checkbox
                    label="Auto approve imported customers"
                    checked={autoApprove}
                    onChange={setAutoApprove}
                  />
                </>
              )}
            </BlockStack>
          )}

          {errorMsg &&
            (() => {
              const bannerTone =
                importResult &&
                importResult.success > 0 &&
                importResult.failed === 0
                  ? "success"
                  : importResult && importResult.success > 0
                    ? "warning"
                    : "critical";

              return (
                <Banner tone={bannerTone}>
                  <BlockStack gap="200">
                    {/* Show validation error message if no import result */}
                    {!importResult && (
                      <Text as="p" variant="bodyMd">
                        {errorMsg}
                      </Text>
                    )}

                    {/* Main message and stats */}
                    {importResult && (
                      <BlockStack gap="100">
                        <Text as="p" fontWeight="semibold">
                          {importResult.success > 0 && importResult.failed === 0
                            ? "Import successfully"
                            : "Import completed with:"}
                        </Text>
                        <Text as="p" variant="bodyMd">
                          - Successful{" "}
                          {importResult.success === 1 ? "import" : "imports"}:{" "}
                          {importResult.success}
                        </Text>
                        <Text as="p" variant="bodyMd">
                          - Failed{" "}
                          {importResult.failed === 1 ? "import" : "imports"}:{" "}
                          {importResult.failed}
                        </Text>
                      </BlockStack>
                    )}

                    {/* Show error details if there are errors */}
                    {importResult && importResult.errors.length > 0 && (
                      <BlockStack gap="200">
                        <Text as="p" variant="bodyMd" fontWeight="semibold">
                          - Error detail
                          {importResult.errors.length === 1 ? "" : "s"}:
                        </Text>
                        <BlockStack gap="100">
                          {importResult.errors.slice(0, 5).map((err, idx) => (
                            <Text as="p" variant="bodySm" key={`err-${idx}`}>
                              Row {err.row || "unknown"}: {err.reason}
                            </Text>
                          ))}
                          {importResult.errors.length > 5 && (
                            <Text as="p" variant="bodySm" tone="subdued">
                              ...
                            </Text>
                          )}
                        </BlockStack>
                        <Box paddingBlockStart="200">
                          <InlineStack gap="050" blockAlign="center">
                            <Link
                              onClick={() => {
                                const csvContent = [
                                  ["Row", "Email", "Reason"],
                                  ...importResult.errors.map((err) => [
                                    err.row || "",
                                    err.email || "",
                                    err.reason || "",
                                  ]),
                                ]
                                  .map((row) =>
                                    row.map((cell) => `"${cell}"`).join(","),
                                  )
                                  .join("\n");

                                const blob = new Blob([csvContent], {
                                  type: "text/csv;charset=utf-8;",
                                });
                                const link = document.createElement("a");
                                const url = URL.createObjectURL(blob);
                                link.setAttribute("href", url);
                                link.setAttribute(
                                  "download",
                                  `import-errors-${new Date().getTime()}.csv`,
                                );
                                link.style.visibility = "hidden";
                                document.body.appendChild(link);
                                link.click();
                                document.body.removeChild(link);
                              }}
                            >
                              Download full error report
                            </Link>
                          </InlineStack>
                        </Box>
                      </BlockStack>
                    )}
                  </BlockStack>
                </Banner>
              );
            })()}

          <Text as="p" tone="subdued">
            Supported file formats: .xlsx, .csv. Maximum file size: 10 MB. Max
            rows: 10,000 (Free plan: 500 rows).
          </Text>
        </BlockStack>
      </Modal.Section>

      <Modal.Section>
        <InlineStack align="space-between" blockAlign="center">
          <Box>
            {(selectedFormId || !hasForms) && (
              <Link onClick={downloadSampleFile}>Download a sample CSV</Link>
            )}
          </Box>
          <InlineStack gap="200">
            {isProcessing ? (
              <Button onClick={handleCancelImport} tone="critical">
                Cancel Import
              </Button>
            ) : (
              <Button onClick={handleClose}>Close</Button>
            )}
            <Button
              variant="primary"
              disabled={
                !file ||
                (hasForms && !selectedFormId) ||
                isProcessing ||
                parsedData.length === 0
              }
              loading={isProcessing}
              onClick={handleImport}
            >
              Import customers
            </Button>
          </InlineStack>
        </InlineStack>
      </Modal.Section>
    </Modal>
  );
};

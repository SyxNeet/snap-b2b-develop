import {
  useNavigate,
  useSearchParams,
  useRouteLoaderData,
} from "@remix-run/react";
import {
  Card,
  BlockStack,
  DropZone,
  Text,
  Button,
  InlineStack,
  Banner,
  RadioButton,
  TextField,
  Select,
  Checkbox,
  Divider,
} from "@shopify/polaris";
import { useState, useCallback, useEffect, useRef } from "react";
import * as XLSX from "xlsx";
import { MapStep } from "~/components/PriceList/ImportWizard/MapStep";
import { ReviewStep } from "~/components/PriceList/ImportWizard/Preview&ImportStep";
import { CompletedStep } from "~/components/PriceList/ImportWizard/CompletedStep";
import { isFreePlan } from "~/utils/helper";
import {
  initStorage,
  savePricingData,
  loadPricingData,
  saveCampaignInfo,
  loadCampaignInfo,
  clearAllImportData,
} from "~/utils/pricing-import/storage";
import { useStorageInit } from "~/hooks/use-import-cleanup";

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
const MAX_ROWS = 10000;
const MAX_ROWS_FREE_PLAN = 500;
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

interface UploadStepProps {
  priceListCampaigns: Array<{ id: number; name: string; priority: number }>;
  subscriptionPlan: string;
}

function UploadStep({ priceListCampaigns, subscriptionPlan }: UploadStepProps) {
  const navigate = useNavigate();

  // Calculate max rows based on subscription plan
  const maxRows = isFreePlan(subscriptionPlan) ? MAX_ROWS_FREE_PLAN : MAX_ROWS;

  // File upload state
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [parsedHeaders, setParsedHeaders] = useState<string[]>([]);
  const [rowCount, setRowCount] = useState<number>(0);
  const [isLoadingStorage, setIsLoadingStorage] = useState(true);
  const [capacityWarning, setCapacityWarning] = useState<string | null>(null);

  // Campaign selection state
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [name, setName] = useState("");
  const [priority, setPriority] = useState("");
  const [nameError, setNameError] = useState("");
  const [priorityError, setPriorityError] = useState("");
  const [selectedCampaignId, setSelectedCampaignId] = useState("");
  const [override, setOverride] = useState(true);
  const [isValidating, setIsValidating] = useState(false);
  const [formTouched, setFormTouched] = useState(false);

  // Validation refs
  const validationTimerRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isInitialMount = useRef(true);
  const previousMode = useRef<"new" | "existing">("new");

  // Load saved data from IndexedDB on mount
  useEffect(() => {
    const loadDataFromStorage = async () => {
      setIsLoadingStorage(true);
      try {
        // Initialize storage
        await initStorage();

        // Load campaign info
        const storedCampaignInfo = await loadCampaignInfo();
        const storedPricingData = await loadPricingData();

        if (storedCampaignInfo) {
          const savedMode = storedCampaignInfo.mode || "new";
          setMode(savedMode);
          previousMode.current = savedMode;

          if (savedMode === "new") {
            setName(storedCampaignInfo.campaignName || "");
            setPriority(storedCampaignInfo.priority?.toString() || "");
          } else {
            setSelectedCampaignId(
              storedCampaignInfo.campaignId?.toString() || "",
            );
            setOverride(storedCampaignInfo.override ?? true);
          }
        } else {
          // No stored data - reset to defaults
          setMode("new");
          previousMode.current = "new";
          setName("");
          setPriority("");
          setSelectedCampaignId("");
          setOverride(true);
          setNameError("");
          setPriorityError("");
        }

        if (storedPricingData) {
          setParsedHeaders(storedPricingData.headers || []);
          setRowCount(storedPricingData.data?.length || 0);
          // Create a pseudo-file object for display purposes
          if (storedPricingData.fileName) {
            const fileSize = JSON.stringify(storedPricingData.data).length;
            const pseudoFile = new File([""], storedPricingData.fileName, {
              type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            });
            Object.defineProperty(pseudoFile, "size", {
              value: fileSize,
              writable: false,
            });
            setFile(pseudoFile);
          }
        } else {
          // No stored file data - reset to defaults
          setFile(null);
          setParsedHeaders([]);
          setRowCount(0);
          setError(null);
        }
      } catch (err) {
        console.error("Error loading data from storage:", err);
        setError("Failed to load previous data. Starting fresh.");
      } finally {
        setIsLoadingStorage(false);
        // Mark initial mount as complete
        setTimeout(() => {
          isInitialMount.current = false;
        }, 0);
      }
    };

    loadDataFromStorage();
  }, []);

  // Reset campaign fields when mode changes (but not on initial mount)
  useEffect(() => {
    if (isInitialMount.current || previousMode.current === mode) return;

    previousMode.current = mode;
    setName("");
    setPriority("");
    setNameError("");
    setPriorityError("");
    setSelectedCampaignId("");
    setOverride(true);
    setIsValidating(false);
  }, [mode]);

  // Validation for new campaign mode
  useEffect(() => {
    if (mode !== "new") return;

    // Clear previous timer
    if (validationTimerRef.current) {
      clearTimeout(validationTimerRef.current);
    }

    // Abort previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    if (!name.trim() && !priority) {
      setNameError("");
      setPriorityError("");
      setIsValidating(false);
      return;
    }

    // Debounce validation
    validationTimerRef.current = setTimeout(async () => {
      setIsValidating(true);

      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      try {
        const response = await fetch("/api/admin/validate-campaign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim() || undefined,
            priority: priority ? parseInt(priority) : undefined,
          }),
          signal: abortController.signal,
        });

        if (abortController.signal.aborted) return;

        const data = await response.json();

        if (data.success) {
          setNameError(data.nameError || "");
          setPriorityError(data.priorityError || "");
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        console.error("Validation error:", error);
      } finally {
        if (!abortController.signal.aborted) {
          setIsValidating(false);
        }
      }
    }, 500);

    return () => {
      if (validationTimerRef.current) {
        clearTimeout(validationTimerRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [name, priority, mode]);

  const handleNameChange = useCallback((value: string) => {
    setName(value);
  }, []);

  const handlePriorityChange = useCallback((value: string) => {
    if (value && !/^\d*$/.test(value)) {
      return;
    }
    setPriority(value);
  }, []);

  const handleDropZoneDrop = useCallback(
    (_droppedFiles: File[], acceptedFiles: File[], rejectedFiles: File[]) => {
      const droppedFile = acceptedFiles[0] || rejectedFiles[0];

      if (!droppedFile) return;

      setError(null);
      setParsedHeaders([]);

      // Validate file size
      if (droppedFile.size > MAX_FILE_SIZE) {
        setError(`File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB.`);
        return;
      }

      // Validate file type
      if (!validateFileType(droppedFile)) {
        setError("Invalid file type. Please upload .csv, .xlsx, or .xls.");
        return;
      }

      setFile(droppedFile);
      setIsProcessing(true);

      // Parse file to extract headers
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, {
            type: "array",
            cellDates: true,
            cellNF: false,
            cellText: true, // Force all values to text format to preserve large IDs
          });

          if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
            setError("The file does not contain any sheets.");
            setFile(null);
            setIsProcessing(false);
            return;
          }

          const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(
            workbook.Sheets[workbook.SheetNames[0]],
            { defval: "", raw: false },
          );

          if (!jsonData || jsonData.length === 0) {
            setError("No rows found in the uploaded file.");
            setFile(null);
            setIsProcessing(false);
            return;
          }

          // Validate row count based on plan
          if (jsonData.length > maxRows) {
            setError(
              isFreePlan(subscriptionPlan)
                ? `The file exceeds the allowed number of lines (${maxRows.toLocaleString()} lines). Please upgrade your plan to be able to upload more lines.`
                : `File contains too many rows. Maximum allowed: ${maxRows.toLocaleString()}.`,
            );
            setFile(null);
            setIsProcessing(false);
            return;
          }

          const headers = Object.keys(jsonData[0]);
          setParsedHeaders(headers);
          setRowCount(jsonData.length);

          setCapacityWarning(null);

          // Check capacity before saving - use rowCount as worst case estimate
          fetch("/api/admin/validate-pricing-import", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              actionType: "checkCapacity",
              variantCount: jsonData.length,
            }),
          })
            .then((res) => res.json())
            .then((capacityCheck) => {
              if (!capacityCheck.canImport) {
                setError(
                  capacityCheck.message ||
                    "Cannot import: would exceed variant limit.",
                );
                setFile(null);
                setParsedHeaders([]);
                setRowCount(0);
                setIsProcessing(false);
                return;
              }

              if (capacityCheck.showWarning) {
                setCapacityWarning(capacityCheck.message);
              }

              // Store parsed data in IndexedDB for next step
              return savePricingData({
                headers,
                data: jsonData as any,
                fileName: droppedFile.name,
              });
            })
            .then((result) => {
              // Only set processing to false if savePricingData was called (result is truthy or undefined from save)
              if (result !== undefined || !error) {
                setIsProcessing(false);
              }
            })
            .catch((err) => {
              console.error("Error saving to storage:", err);
              setError(
                err instanceof Error
                  ? err.message
                  : "Failed to save data. File may be too large.",
              );
              setFile(null);
              setParsedHeaders([]);
              setRowCount(0);
              setIsProcessing(false);
            });
        } catch (err) {
          console.error("File parsing error:", err);
          setError("Failed to parse file. Please ensure it's a valid file.");
          setFile(null);
          setIsProcessing(false);
        }
      };

      reader.onerror = () => {
        setError("Error reading file. Please try again.");
        setFile(null);
        setIsProcessing(false);
      };

      reader.readAsArrayBuffer(droppedFile);
    },
    [maxRows, subscriptionPlan],
  );

  const isCampaignValid = useCallback(() => {
    if (mode === "new") {
      return (
        name.trim() !== "" &&
        priority.trim() !== "" &&
        !nameError &&
        !priorityError &&
        !isValidating &&
        parseInt(priority) >= 0
      );
    } else {
      return selectedCampaignId !== "";
    }
  }, [
    mode,
    name,
    priority,
    nameError,
    priorityError,
    selectedCampaignId,
    isValidating,
  ]);

  const handleContinue = useCallback(async () => {
    setFormTouched(true);
    if (!file || parsedHeaders.length === 0 || !isCampaignValid()) return;

    setIsProcessing(true);
    try {
      // Store campaign info in IndexedDB
      await saveCampaignInfo({
        mode,
        campaignName: mode === "new" ? name.trim() : undefined,
        priority: mode === "new" ? parseInt(priority) : undefined,
        campaignId:
          mode === "existing" ? parseInt(selectedCampaignId) : undefined,
        override: mode === "existing" ? override : undefined,
      });

      // Navigate to step 2
      navigate("/app/price/import?step=2");
    } catch (err) {
      console.error("Error saving campaign info:", err);
      setError("Failed to save campaign info. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  }, [
    file,
    parsedHeaders,
    isCampaignValid,
    mode,
    name,
    priority,
    selectedCampaignId,
    override,
    navigate,
  ]);

  const fileUpload = !file && <DropZone.FileUpload actionTitle="Add file" />;

  const campaignOptions = priceListCampaigns.map(
    (c: { id: number; name: string; priority: number }) => ({
      label: `${c.name} (Priority ${c.priority})`,
      value: c.id.toString(),
    }),
  );

  return (
    <Card>
      <BlockStack gap="500">
        {/* Campaign Selection */}
        <BlockStack gap="400">
          <BlockStack gap="200">
            <Text as="h2" variant="headingMd">
              Select campaign
            </Text>
          </BlockStack>

          <BlockStack gap="300">
            <RadioButton
              label="Import to new campaign"
              checked={mode === "new"}
              id="mode-new"
              name="mode"
              onChange={() => setMode("new")}
            />

            {mode === "new" && (
              <BlockStack gap="300">
                <TextField
                  label="Campaign name"
                  value={name}
                  onChange={handleNameChange}
                  error={
                    formTouched && !name.trim()
                      ? "Campaign name is required"
                      : nameError
                  }
                  autoComplete="off"
                  requiredIndicator
                />

                <TextField
                  label="Priority"
                  value={priority}
                  onChange={handlePriorityChange}
                  error={
                    formTouched && !priority.trim()
                      ? "Priority is required"
                      : priorityError
                  }
                  autoComplete="off"
                  helpText="0 for the highest priority"
                  requiredIndicator
                />
              </BlockStack>
            )}

            <RadioButton
              label="Import to existing campaign"
              checked={mode === "existing"}
              id="mode-existing"
              name="mode"
              onChange={() => setMode("existing")}
            />

            {mode === "existing" && priceListCampaigns.length > 0 && (
              <BlockStack gap="300">
                <Select
                  label="Select campaign"
                  options={[
                    { label: "Select campaign", value: "", disabled: true },
                    ...campaignOptions,
                  ]}
                  value={selectedCampaignId}
                  onChange={setSelectedCampaignId}
                  error={
                    formTouched && !selectedCampaignId
                      ? "Please select a campaign"
                      : undefined
                  }
                />

                <Checkbox
                  label="Override existing product prices"
                  checked={override}
                  onChange={setOverride}
                  helpText="Existing product prices will be updated with new values from the file upload"
                />
              </BlockStack>
            )}
          </BlockStack>

          {priceListCampaigns.length === 0 && mode === "existing" && (
            <Banner tone="info">
              No price list campaigns found. You can create a new campaign to
              import your pricing data.
            </Banner>
          )}
        </BlockStack>

        <Divider />

        {/* File Upload */}
        <BlockStack gap="400">
          <BlockStack gap="200">
            <Text as="h2" variant="headingMd">
              Upload pricing file
            </Text>
          </BlockStack>

          <DropZone
            onDrop={handleDropZoneDrop}
            accept=".csv,.xlsx,.xls,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            type="file"
            disabled={isProcessing}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: "120px",
              }}
            >
              {file ? (
                <BlockStack gap="100" align="center" inlineAlign="center">
                  <Text as="p" variant="bodyMd">
                    {file.name}
                  </Text>
                  <Text as="p" variant="bodySm" tone="subdued">
                    {(file.size / 1024).toFixed(2)} KB
                    {rowCount > 0 && ` • ${rowCount.toLocaleString()} rows`}
                  </Text>
                </BlockStack>
              ) : (
                fileUpload
              )}
            </div>
          </DropZone>

          {error && (
            <Banner tone="critical">
              <Text as="p" variant="bodyMd">
                {error}
              </Text>
            </Banner>
          )}

          {!error && capacityWarning && (
            <Banner tone="warning" onDismiss={() => setCapacityWarning(null)}>
              <Text as="p" variant="bodyMd">
                {capacityWarning}
              </Text>
            </Banner>
          )}

          <Text as="p" variant="bodySm" tone="subdued" alignment="center">
            Supported file formats: .xlsx, .csv. Maximum file size: 20 MB. Max
            rows: 10,000 (Free plan: 500 rows).
          </Text>
        </BlockStack>

        <InlineStack align="end" gap="200">
          <Button
            url="/app/price/list"
            onClick={() => {
              // Clear IndexedDB/sessionStorage when canceling
              clearAllImportData().catch((err) =>
                console.error("Error clearing data:", err),
              );
            }}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleContinue}
            disabled={!file || isProcessing || isLoadingStorage}
            loading={isProcessing || isValidating || isLoadingStorage}
          >
            Continue to mapping
          </Button>
        </InlineStack>
      </BlockStack>
    </Card>
  );
}

export default function ImportPricingSteps() {
  const [searchParams] = useSearchParams();
  const loaderData = useRouteLoaderData<{
    priceListCampaigns: Array<{ id: number; name: string; priority: number }>;
    subscriptionPlan: string;
  }>("routes/app.price.import");
  const step = parseInt(searchParams.get("step") || "1");
  const priceListCampaigns = loaderData?.priceListCampaigns || [];
  const subscriptionPlan = loaderData?.subscriptionPlan || "free";

  // Initialize storage on mount
  useStorageInit();

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <UploadStep
            priceListCampaigns={priceListCampaigns}
            subscriptionPlan={subscriptionPlan}
          />
        );
      case 2:
        return <MapStep />;
      case 3:
        return <ReviewStep />;
      case 4:
        return <CompletedStep />;
      default:
        return (
          <UploadStep
            priceListCampaigns={priceListCampaigns}
            subscriptionPlan={subscriptionPlan}
          />
        );
    }
  };

  return renderStep();
}

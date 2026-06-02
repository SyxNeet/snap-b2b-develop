import { useNavigate, useSearchParams } from "@remix-run/react";
import {
  Card,
  BlockStack,
  Text,
  Select,
  Button,
  InlineStack,
  Banner,
  Box,
  Badge,
  DataTable,
  Divider,
  LegacyCard,
  Icon,
} from "@shopify/polaris";
import { ArrowRightIcon } from "@shopify/polaris-icons";
import { useState, useEffect, useCallback } from "react";
import type {
  ParsedRow,
  SystemField,
  AutoMappingData,
} from "~/utils/interfaces/import-pricing";
import {
  loadPricingData,
  savePricingData,
} from "~/utils/pricing-import/storage";

const SYSTEM_FIELDS: SystemField[] = [
  {
    id: "variantId",
    label: "Variant ID",
    required: false,
    description: "Shopify variant ID (most accurate)",
  },
  {
    id: "sku",
    label: "SKU",
    required: false,
    description: "Variant SKU code",
  },
  {
    id: "productId",
    label: "Product ID",
    required: false,
    description: "Shopify Product ID",
  },
  {
    id: "productHandle",
    label: "Product Handle",
    required: false,
    description: "Shopify product handle",
  },
  {
    id: "price",
    label: "B2B Price",
    required: true,
    description: "New price for B2B customers",
  },
];

const normalizeKey = (key: string): string => {
  return key
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .trim();
};

// Smart auto-mapping with scoring system
const autoMapColumns = (headers: string[]): AutoMappingData => {
  const mapping: AutoMappingData = {
    variantId: { column: "", confidence: 0 },
    sku: { column: "", confidence: 0 },
    productId: { column: "", confidence: 0 },
    productHandle: { column: "", confidence: 0 },
    price: { column: "", confidence: 0 },
  };

  headers.forEach((header) => {
    const normalized = normalizeKey(header);
    let confidence = 0;

    // Variant ID mapping
    if (
      normalized === "variantid" ||
      normalized === "variant_id" ||
      normalized === "vid"
    ) {
      confidence = 100;
      if (confidence > mapping.variantId.confidence) {
        mapping.variantId = { column: header, confidence };
      }
    } else if (normalized.includes("variantid") || normalized.includes("vid")) {
      confidence = 90;
      if (confidence > mapping.variantId.confidence) {
        mapping.variantId = { column: header, confidence };
      }
    }

    // SKU mapping
    if (normalized === "sku") {
      confidence = 100;
      if (confidence > mapping.sku.confidence) {
        mapping.sku = { column: header, confidence };
      }
    } else if (normalized.includes("sku")) {
      confidence = 95;
      if (confidence > mapping.sku.confidence) {
        mapping.sku = { column: header, confidence };
      }
    }

    // Product ID mapping
    if (
      normalized === "productid" ||
      normalized === "product_id" ||
      normalized === "pid"
    ) {
      confidence = 100;
      if (confidence > mapping.productId.confidence) {
        mapping.productId = { column: header, confidence };
      }
    } else if (normalized.includes("productid")) {
      confidence = 90;
      if (confidence > mapping.productId.confidence) {
        mapping.productId = { column: header, confidence };
      }
    }

    // Product Handle mapping
    if (
      normalized === "handle" ||
      normalized === "producthandle" ||
      normalized === "product_handle"
    ) {
      confidence = 100;
      if (confidence > mapping.productHandle.confidence) {
        mapping.productHandle = { column: header, confidence };
      }
    } else if (normalized.includes("handle")) {
      confidence = 85;
      if (confidence > mapping.productHandle.confidence) {
        mapping.productHandle = { column: header, confidence };
      }
    }

    // B2B Price mapping
    if (normalized === "price") {
      confidence = 100;
      if (confidence > mapping.price.confidence) {
        mapping.price = { column: header, confidence };
      }
    } else if (normalized === "newprice" || normalized === "b2bprice") {
      confidence = 100;
      if (confidence > mapping.price.confidence) {
        mapping.price = { column: header, confidence };
      }
    } else if (normalized.includes("price")) {
      confidence = 85;
      if (confidence > mapping.price.confidence) {
        mapping.price = { column: header, confidence };
      }
    }
  });

  return mapping;
};

export function MapStep() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [headers, setHeaders] = useState<string[]>([]);
  const [previewData, setPreviewData] = useState<ParsedRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [identifierError, setIdentifierError] = useState("");
  const [priceError, setPriceError] = useState("");

  // Mapping state
  const [variantIdColumn, setVariantIdColumn] = useState("");
  const [skuColumn, setSkuColumn] = useState("");
  const [productIdColumn, setProductIdColumn] = useState("");
  const [productHandleColumn, setProductHandleColumn] = useState("");
  const [priceColumn, setPriceColumn] = useState("");

  // Track auto-mapping confidence
  const [autoMappingData, setAutoMappingData] =
    useState<AutoMappingData | null>(null);

  // Map field IDs to their state values and setters
  const fieldStateMap: Record<
    string,
    { value: string; setter: (value: string) => void }
  > = {
    variantId: { value: variantIdColumn, setter: setVariantIdColumn },
    sku: { value: skuColumn, setter: setSkuColumn },
    productId: { value: productIdColumn, setter: setProductIdColumn },
    productHandle: {
      value: productHandleColumn,
      setter: setProductHandleColumn,
    },
    price: { value: priceColumn, setter: setPriceColumn },
  };

  useEffect(() => {
    // Retrieve parsed data from IndexedDB
    const loadData = async () => {
      setIsLoading(true);
      try {
        const storedData = await loadPricingData();
        if (!storedData || !storedData.data || storedData.data.length === 0) {
          setError("No file data found. Please upload a file first.");
          setIsLoading(false);
          return;
        }

        const fileHeaders = storedData.headers;
        const data = storedData.data;

        setHeaders(fileHeaders);
        setPreviewData(data.slice(0, 3));

        // Check if there's existing mapping
        if (storedData.mapping) {
          setVariantIdColumn(storedData.mapping.variantIdColumn || "");
          setSkuColumn(storedData.mapping.skuColumn || "");
          setProductIdColumn(storedData.mapping.productIdColumn || "");
          setProductHandleColumn(storedData.mapping.productHandleColumn || "");
          setPriceColumn(storedData.mapping.priceColumn || "");

          // Restore autoMappingData if available
          if (storedData.autoMappingData) {
            setAutoMappingData(storedData.autoMappingData);
          }
        } else {
          // Auto-map columns with confidence scoring
          const autoMapping = autoMapColumns(fileHeaders);
          setAutoMappingData(autoMapping);

          setVariantIdColumn(autoMapping.variantId.column);
          setSkuColumn(autoMapping.sku.column);
          setProductIdColumn(autoMapping.productId.column);
          setProductHandleColumn(autoMapping.productHandle.column);
          setPriceColumn(autoMapping.price.column);
        }

        setIsLoading(false);
      } catch (err) {
        console.error("Error loading file data:", err);
        setError("Failed to load file data. Please try again.");
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  const handleContinue = useCallback(async () => {
    // Treat "_none_" as empty
    const hasVariantId = variantIdColumn && variantIdColumn !== "_none_";
    const hasSku = skuColumn && skuColumn !== "_none_";
    const hasProductId = productIdColumn && productIdColumn !== "_none_";
    const hasProductHandle =
      productHandleColumn && productHandleColumn !== "_none_";

    // Inline field validation
    let hasFieldError = false;
    if (!hasVariantId && !hasSku && !hasProductId && !hasProductHandle) {
      setIdentifierError(
        "Please select at least one identifier: Variant ID, SKU, Product ID, or Product Handle",
      );
      hasFieldError = true;
    } else {
      setIdentifierError("");
    }
    if (!priceColumn || priceColumn === "_none_") {
      setPriceError("Please select the B2B Price column");
      hasFieldError = true;
    } else {
      setPriceError("");
    }
    if (hasFieldError) return;

    setIsLoading(true);
    try {
      // Store mapping in IndexedDB and clear validation results
      await savePricingData({
        mapping: {
          variantIdColumn: hasVariantId ? variantIdColumn : null,
          skuColumn: hasSku ? skuColumn : null,
          productIdColumn: hasProductId ? productIdColumn : null,
          productHandleColumn: hasProductHandle ? productHandleColumn : null,
          priceColumn,
        },
        autoMappingData: autoMappingData || undefined,
        validationResults: [], // Clear old validation results
      });

      // Navigate to next step
      const params = new URLSearchParams(searchParams);
      params.set("step", "3");
      navigate(`/app/price/import?${params.toString()}`);
    } catch (err) {
      console.error("Error saving mapping:", err);
      setError("Failed to save mapping. Please try again.");
      setIsLoading(false);
    }
  }, [
    variantIdColumn,
    skuColumn,
    productIdColumn,
    productHandleColumn,
    priceColumn,
    searchParams,
    navigate,
    autoMappingData,
  ]);

  const handleBack = () => {
    const params = new URLSearchParams(searchParams);
    params.set("step", "1");
    navigate(`/app/price/import?${params.toString()}`);
  };

  // Get available columns excluding already selected ones
  const getAvailableColumns = (currentValue: string) => {
    const selected = [
      variantIdColumn,
      skuColumn,
      productIdColumn,
      productHandleColumn,
      priceColumn,
    ].filter((col) => col && col !== currentValue);
    return headers.filter((h) => !selected.includes(h) || h === currentValue);
  };

  // Generate column options for a specific field
  const getColumnOptions = (
    currentValue: string,
    includeNone: boolean = false,
  ) => {
    const available = getAvailableColumns(currentValue);
    const options = [
      { label: "Select a column", value: "", disabled: true },
      ...available.map((h) => ({ label: h, value: h })),
    ];

    if (includeNone) {
      options.splice(1, 0, {
        label: "None (Not use this field)",
        value: "_none_",
      });
    }

    return options;
  };

  // Check if a field was auto-mapped with high confidence
  const isAutoMapped = (fieldId: string, column: string) => {
    if (!autoMappingData || !column || column === "_none_") return false;

    if (
      fieldId === "variantId" &&
      autoMappingData.variantId.column === column
    ) {
      return autoMappingData.variantId.confidence >= 85;
    }
    if (fieldId === "sku" && autoMappingData.sku.column === column) {
      return autoMappingData.sku.confidence >= 85;
    }
    if (
      fieldId === "productId" &&
      autoMappingData.productId.column === column
    ) {
      return autoMappingData.productId.confidence >= 85;
    }
    if (
      fieldId === "productHandle" &&
      autoMappingData.productHandle.column === column
    ) {
      return autoMappingData.productHandle.confidence >= 85;
    }
    if (fieldId === "price" && autoMappingData.price.column === column) {
      return autoMappingData.price.confidence >= 85;
    }
    return false;
  };

  if (error && !headers.length) {
    return (
      <Card>
        <BlockStack gap="400">
          <Banner tone="critical">{error}</Banner>
          <Button url="/app/price/import">Back to upload</Button>
        </BlockStack>
      </Card>
    );
  }

  // Prepare data for preview table - keep original header case
  const previewTableRows = previewData.map((row) =>
    headers.map((h) => row[h]?.toString() || ""),
  );

  return (
    <Card>
      <BlockStack gap="500">
        {error && (
          <Banner tone="critical" onDismiss={() => setError(null)}>
            {error}
          </Banner>
        )}

        {/* Data Preview */}
        {previewData.length > 0 && (
          <BlockStack gap="400">
            <Text as="h2" variant="headingMd">
              Data Preview
            </Text>
            <LegacyCard>
              <DataTable
                columnContentTypes={headers.map(() => "text")}
                headings={headers}
                rows={previewTableRows}
              />
            </LegacyCard>
          </BlockStack>
        )}

        <Divider />

        {/* Map Columns */}
        <BlockStack gap="400">
          <BlockStack gap="200">
            <Text as="h2" variant="headingMd">
              Mapping Fields
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              At least one identifier must be mapped: Variant ID, SKU, Product
              ID, or Product Handle
            </Text>
          </BlockStack>

          <BlockStack gap="300">
            {identifierError && (
              <Banner tone="critical">{identifierError}</Banner>
            )}
            {SYSTEM_FIELDS.map((field) => {
              const fieldState = fieldStateMap[field.id];
              const currentValue = fieldState.value;
              const setter = fieldState.setter;
              const includeNone = !field.required;

              return (
                <Box
                  key={field.id}
                  padding="400"
                  background="bg-surface"
                  borderRadius="200"
                  borderColor="border"
                  borderWidth="025"
                >
                  <InlineStack
                    align="space-between"
                    blockAlign="center"
                    wrap={false}
                  >
                    <Box minWidth="220px">
                      <BlockStack gap="100">
                        <InlineStack gap="200" blockAlign="center">
                          <Text as="p" variant="bodyMd" fontWeight="semibold">
                            {field.label}
                          </Text>
                        </InlineStack>
                        <Text as="p" variant="bodySm" tone="subdued">
                          {field.description}
                        </Text>
                      </BlockStack>
                    </Box>

                    <Box paddingInlineStart="400" paddingInlineEnd="400">
                      <Icon source={ArrowRightIcon} tone="base" />
                    </Box>

                    <InlineStack gap="300" blockAlign="center" wrap={false}>
                      <Box minWidth="350px">
                        <Select
                          label="File Column"
                          labelHidden
                          options={getColumnOptions(currentValue, includeNone)}
                          value={currentValue}
                          onChange={(val) => {
                            setter(val);
                            // Clear relevant error when user picks a value
                            if (field.id !== "price") setIdentifierError("");
                            else setPriceError("");
                          }}
                        />
                        {field.id === "price" && priceError && (
                          <Box paddingBlockStart="100">
                            <Text as="p" variant="bodySm" tone="critical">
                              {priceError}
                            </Text>
                          </Box>
                        )}
                      </Box>
                      <Box minWidth="110px">
                        {currentValue && currentValue !== "_none_" && (
                          <Badge
                            tone={
                              isAutoMapped(field.id, currentValue)
                                ? "success"
                                : "attention"
                            }
                          >
                            {isAutoMapped(field.id, currentValue)
                              ? "Auto-mapped"
                              : "Review match"}
                          </Badge>
                        )}
                      </Box>
                    </InlineStack>
                  </InlineStack>
                </Box>
              );
            })}
          </BlockStack>
        </BlockStack>

        <InlineStack align="space-between" gap="200">
          <Button onClick={handleBack} disabled={isLoading}>
            Back
          </Button>
          <Button
            variant="primary"
            onClick={handleContinue}
            disabled={isLoading}
            loading={isLoading}
          >
            Continue to preview
          </Button>
        </InlineStack>
      </BlockStack>
    </Card>
  );
}

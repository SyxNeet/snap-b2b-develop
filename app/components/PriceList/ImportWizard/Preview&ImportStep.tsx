import { useNavigate } from "@remix-run/react";
import {
  Card,
  BlockStack,
  Text,
  Button,
  InlineStack,
  Banner,
  IndexTable,
  Badge,
  Spinner,
  EmptyState,
  Modal,
  TextField,
} from "@shopify/polaris";
import { AlertCircleIcon, CheckCircleIcon } from "@shopify/polaris-icons";
import { useState, useEffect, useCallback } from "react";
import type { ValidationResult } from "~/utils/interfaces/import-pricing";
import {
  loadPricingData,
  loadCampaignInfo,
  savePricingData,
  updateValidationSummary,
} from "~/utils/pricing-import/storage";
import {
  validateInChunks,
  cancelValidation,
  importInChunks,
} from "~/utils/pricing-import/validation";

export function ReviewStep() {
  const navigate = useNavigate();
  const [isValidating, setIsValidating] = useState(true);
  const [validationResults, setValidationResults] = useState<
    ValidationResult[]
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isImporting, setIsImporting] = useState(false);
  const [progressMessage, setProgressMessage] = useState("");
  const [canCancel, setCanCancel] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<
    "all" | "valid" | "error" | "duplicate"
  >("all");
  const itemsPerPage = 10;

  // Beforeunload warning when validation or import is in progress
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isValidating || isImporting) {
        e.preventDefault();
        e.returnValue =
          "Import in progress. If you leave, you will lose your current import.";
        return e.returnValue;
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isValidating, isImporting]);

  useEffect(() => {
    const validateData = async () => {
      try {
        const storedData = await loadPricingData();

        if (!storedData || !storedData.data || !storedData.mapping) {
          setError("No data found. Please start over.");
          setIsValidating(false);
          return;
        }

        const { data, mapping } = storedData;

        // Check if validation already done (user navigated back)
        if (
          storedData.validationResults &&
          storedData.validationResults.length > 0
        ) {
          setValidationResults(storedData.validationResults);
          setIsValidating(false);
          return;
        }

        // Prepare rows for validation with duplicate detection
        const seenIdentifiers = new Map<string, number[]>();
        const invalidRows: any[] = [];
        const validRowsForValidation: any[] = [];

        data.forEach((row: any, index: number) => {
          const variantIdValue = mapping.variantIdColumn
            ? row[mapping.variantIdColumn!]
            : null;
          const skuValue = mapping.skuColumn ? row[mapping.skuColumn!] : null;
          const productIdValue = mapping.productIdColumn
            ? row[mapping.productIdColumn!]
            : null;
          const productHandleValue = mapping.productHandleColumn
            ? row[mapping.productHandleColumn!]
            : null;

          // Check if values are actually present (not empty, null, or undefined)
          const hasVariantId =
            variantIdValue && String(variantIdValue).trim() !== "";
          const hasSku = skuValue && String(skuValue).trim() !== "";
          const hasProductId =
            productIdValue && String(productIdValue).trim() !== "";
          const hasProductHandle =
            productHandleValue && String(productHandleValue).trim() !== "";

          // If no valid identifier, mark as invalid immediately
          if (!hasVariantId && !hasSku && !hasProductId && !hasProductHandle) {
            invalidRows.push({
              valid: false,
              rowIndex: index + 1,
              error: "Variant not found",
              newPrice: row[mapping.priceColumn],
            });
            return;
          }

          // Priority: variantId > sku > productId > productHandle
          let primaryIdentifier: string;
          let primaryType: "id" | "sku" | "productId" | "productHandle";

          if (hasVariantId) {
            primaryIdentifier = String(variantIdValue).trim();
            primaryType = "id";
            if (!primaryIdentifier.startsWith("gid://")) {
              primaryIdentifier = `gid://shopify/ProductVariant/${primaryIdentifier}`;
            }
          } else if (hasSku) {
            primaryIdentifier = String(skuValue).trim();
            primaryType = "sku";
          } else if (hasProductId) {
            primaryIdentifier = String(productIdValue).trim();
            primaryType = "productId";
            if (!primaryIdentifier.startsWith("gid://")) {
              primaryIdentifier = `gid://shopify/Product/${primaryIdentifier}`;
            }
          } else {
            primaryIdentifier = String(productHandleValue).trim();
            primaryType = "productHandle";
          }

          // Track duplicates by primary identifier
          const identifierKey = primaryIdentifier.toLowerCase();
          if (!seenIdentifiers.has(identifierKey)) {
            seenIdentifiers.set(identifierKey, []);
          }
          seenIdentifiers.get(identifierKey)!.push(index + 1);

          // Build fallbacks (lower-priority identifiers from same row)
          let skuFallback: string | undefined;
          let productIdFallback: string | undefined;
          let productHandleFallback: string | undefined;

          if (primaryType === "id") {
            if (hasSku) skuFallback = String(skuValue).trim();
            if (hasProductId) {
              let pid = String(productIdValue).trim();
              if (!pid.startsWith("gid://"))
                pid = `gid://shopify/Product/${pid}`;
              productIdFallback = pid;
            }
            if (hasProductHandle)
              productHandleFallback = String(productHandleValue).trim();
          } else if (primaryType === "sku") {
            if (hasProductId) {
              let pid = String(productIdValue).trim();
              if (!pid.startsWith("gid://"))
                pid = `gid://shopify/Product/${pid}`;
              productIdFallback = pid;
            }
            if (hasProductHandle)
              productHandleFallback = String(productHandleValue).trim();
          } else if (primaryType === "productId") {
            if (hasProductHandle)
              productHandleFallback = String(productHandleValue).trim();
          }

          validRowsForValidation.push({
            variantIdentifier: primaryIdentifier,
            variantIdentifierType: primaryType,
            newPrice: row[mapping.priceColumn],
            rowIndex: index + 1,
            skuFallback,
            productIdFallback,
            productHandleFallback,
          });
        });

        setCanCancel(true);
        setProgressMessage(
          `Validating ${validRowsForValidation.length} products...`,
        );

        // Use chunked validation only for rows with valid identifiers
        const { results, errors, cancelled } = await validateInChunks(
          validRowsForValidation,
          {
            onProgress: (progress) => {
              setProgressMessage(
                `Validating (${progress.current}/${progress.total} products, ${progress.percentage}% complete)`,
              );
            },
          },
        );

        if (cancelled) {
          setError("Validation cancelled by user");
          setIsValidating(false);
          setCanCancel(false);
          return;
        }

        // Combine invalid rows (missing identifiers) with validation results
        const allResults = [...invalidRows, ...results];

        if (errors.length > 0) {
          console.warn("Some validation chunks had errors:", errors);
          setError(
            `Warning: ${errors.length} chunk(s) failed validation. Some results may be incomplete.`,
          );
        }

        const resolvedToRows = new Map<string, number[]>();
        allResults.forEach((r: any) => {
          if (!r.valid || !r.variantId) return;
          const key = r.variantId.toLowerCase();
          if (!resolvedToRows.has(key)) resolvedToRows.set(key, []);
          resolvedToRows.get(key)!.push(r.rowIndex);
        });

        // Add duplicate warnings to results
        const resultsWithDuplicates = allResults.map((r: any) => {
          // Skip duplicate check for invalid rows (no variantId)
          if (!r.valid || !r.variantId) return r;

          const identifierKey = r.variantId.toLowerCase();
          const duplicateRows = resolvedToRows.get(identifierKey) || [];

          if (duplicateRows.length > 1) {
            const lastRow = Math.max(...duplicateRows);
            const otherRows = duplicateRows.filter(
              (row: number) => row !== r.rowIndex,
            );

            if (r.rowIndex !== lastRow) {
              // Earlier occurrence — skip this row, superseded by lastRow
              return {
                ...r,
                isDuplicate: true,
                duplicateRows: otherRows,
                supersededBy: lastRow,
              };
            } else {
              // Last occurrence — this one wins, will be imported
              return { ...r, supersedes: otherRows };
            }
          }

          return r;
        });

        // Restore original CSV row order (invalidRows were prepended, results may be chunked)
        resultsWithDuplicates.sort((a: any, b: any) => a.rowIndex - b.rowIndex);

        setValidationResults(resultsWithDuplicates);

        // Store validation results in IndexedDB
        const validCount = resultsWithDuplicates.filter(
          (r: any) => r.valid,
        ).length;
        const invalidCount = resultsWithDuplicates.filter(
          (r: any) => !r.valid,
        ).length;
        const duplicateCount = resultsWithDuplicates.filter(
          (r: any) => r.isDuplicate,
        ).length;

        await savePricingData({
          validationResults: resultsWithDuplicates,
        });

        await updateValidationSummary({
          total: resultsWithDuplicates.length,
          valid: validCount,
          invalid: invalidCount,
          duplicates: duplicateCount,
        });

        setCanCancel(false);
      } catch (err) {
        console.error("Validation error:", err);
        setError(
          err instanceof Error ? err.message : "Failed to validate data",
        );
        setCanCancel(false);
      } finally {
        setIsValidating(false);
      }
    };

    validateData();
  }, []);

  const handleBack = useCallback(() => {
    navigate("/app/price/import?step=2");
  }, [navigate]);

  const handleImport = useCallback(async () => {
    try {
      setIsImporting(true);
      setError(null);

      const storedData = await loadPricingData();
      const storedCampaign = await loadCampaignInfo();

      if (!storedData || !storedCampaign) {
        throw new Error("Missing import data or campaign info");
      }

      const { validationResults: results } = storedData;
      const campaign = storedCampaign;

      // Ensure results exist
      if (!results || results.length === 0) {
        setError("No validation results found. Please validate first.");
        setIsImporting(false);
        return;
      }

      // Filter valid results only
      let validResults = results.filter((r: any) => r.valid);

      if (validResults.length === 0) {
        setError("No valid products to import");
        setIsImporting(false);
        return;
      }

      // Remove duplicates: keep only the LAST occurrence of each variant
      const variantMap = new Map<string, any>();
      validResults.forEach((r: any) => {
        const key = r.variantId.toLowerCase();
        // Always overwrite with the latest row (last occurrence wins)
        variantMap.set(key, r);
      });
      validResults = Array.from(variantMap.values());

      const formattedResults = validResults.map((r: any) => ({
        productId: r.productId,
        variantId: r.variantId,
        productTitle: r.productTitle,
        variantTitle: r.variantTitle,
        productHandle: r.productHandle,
        variantSku: r.variantSku,
        currentPrice: r.currentPrice,
        newPrice: r.newPrice,
        inventoryQuantity: r.inventoryQuantity || 0,
        totalInventory: r.totalInventory || 0,
        images: r.images || [],
      }));

      setProgressMessage(
        `Importing ${formattedResults.length} products in chunks...`,
      );
      const {
        success,
        failed,
        campaignId,
        errors: importErrors,
        cancelled,
      } = await importInChunks(
        formattedResults,
        {
          mode: campaign.mode,
          campaignName: campaign.campaignName,
          priority: campaign.priority,
          campaignId: campaign.campaignId,
          override: campaign.override,
        },
        {
          onProgress: (progress) => {
            setProgressMessage(
              `Importing (${progress.current}/${progress.total} variants, ${progress.percentage}% complete)`,
            );
          },
        },
      );

      if (cancelled) {
        setError("Import cancelled by user");
        setIsImporting(false);
        return;
      }

      // Save import result to IndexedDB for CompletedStep
      await savePricingData({
        importResult: {
          success,
          failed,
          campaignId,
          errors: importErrors,
        },
      });

      // Navigate to completed step
      navigate("/app/price/import?step=4");
    } catch (err) {
      console.error("Import error:", err);
      setError(err instanceof Error ? err.message : "Failed to import data");
    } finally {
      setIsImporting(false);
    }
  }, [navigate]);

  if (isValidating) {
    return (
      <>
        <Card>
          <BlockStack gap="400" align="center" inlineAlign="center">
            <Spinner size="small" />
            <BlockStack gap="200" inlineAlign="center">
              <Text as="p" variant="bodyMd" alignment="center">
                {progressMessage ||
                  "Validating products against your Shopify store..."}
              </Text>
              <Text as="p" variant="bodySm" tone="subdued" alignment="center">
                This may take a moment for large files.
              </Text>
            </BlockStack>
            {canCancel && (
              <Button onClick={() => setShowCancelModal(true)} tone="critical">
                Cancel validation
              </Button>
            )}
          </BlockStack>
        </Card>
        <Modal
          open={showCancelModal}
          onClose={() => setShowCancelModal(false)}
          title="Cancel validation?"
          primaryAction={{
            content: "Yes, cancel",
            destructive: true,
            onAction: () => {
              cancelValidation();
              setCanCancel(false);
              setShowCancelModal(false);
            },
          }}
          secondaryActions={[
            {
              content: "Continue validating",
              onAction: () => setShowCancelModal(false),
            },
          ]}
        >
          <Modal.Section>
            <Text as="p" variant="bodyMd">
              If you cancel now, validation progress will be lost and your data
              will not be saved. You will need to start over.
            </Text>
          </Modal.Section>
        </Modal>
      </>
    );
  }

  if (isImporting) {
    return (
      <Card>
        <BlockStack gap="400" align="center" inlineAlign="center">
          <Spinner size="small" />
          <BlockStack gap="200" inlineAlign="center">
            <Text as="p" variant="bodyMd" alignment="center">
              {progressMessage || "Importing prices to your store..."}
            </Text>
            <Text as="p" variant="bodySm" tone="subdued" alignment="center">
              This may take a moment for large files.
            </Text>
          </BlockStack>
        </BlockStack>
      </Card>
    );
  }

  if (error && validationResults.length === 0) {
    return (
      <Card>
        <BlockStack gap="400">
          <Banner tone="critical">{error}</Banner>
          <InlineStack align="start">
            <Button onClick={handleBack}>Back to mapping</Button>
          </InlineStack>
        </BlockStack>
      </Card>
    );
  }

  const validCount = validationResults.filter((r) => r.valid).length;
  const invalidCount = validationResults.filter((r) => !r.valid).length;
  const duplicateCount = validationResults.filter(
    (r: any) => r.isDuplicate,
  ).length;
  // Rows actually imported = valid minus duplicates (duplicates are skipped)
  const importCount = validationResults.filter(
    (r: any) => r.valid && !r.isDuplicate,
  ).length;

  const filteredResults = validationResults
    .filter((r: any) => {
      if (filterStatus === "valid") return r.valid && !r.isDuplicate;
      if (filterStatus === "error") return !r.valid;
      if (filterStatus === "duplicate") return r.isDuplicate;
      return true;
    })
    .filter((r: any) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (r.productTitle || "").toLowerCase().includes(q) ||
        (r.variantTitle || "").toLowerCase().includes(q) ||
        (r.variantSku || "").toLowerCase().includes(q) ||
        String(r.rowIndex).includes(q)
      );
    });

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredResults.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <Card>
      <BlockStack gap="400">
        <BlockStack gap="200">
          <Text as="h2" variant="headingMd">
            Review & Import
          </Text>
        </BlockStack>

        {/* Summary Banner */}
        <Banner
          tone={invalidCount > 0 || duplicateCount > 0 ? "warning" : "success"}
        >
          <BlockStack gap="200">
            <Text as="p" variant="bodyMd">
              <strong>Valid row{validCount !== 1 ? "s" : ""}:</strong>{" "}
              {validCount}
            </Text>
            {invalidCount > 0 && (
              <Text as="p" variant="bodyMd">
                <strong>Error row{invalidCount !== 1 ? "s" : ""}:</strong>{" "}
                {invalidCount} - Variants with errors will be skipped during
                import
              </Text>
            )}
            {invalidCount === 0 && (
              <Text as="p" variant="bodyMd">
                <strong>Error rows:</strong> 0
              </Text>
            )}
            <Text as="p" variant="bodyMd">
              <strong>Duplicate row{duplicateCount !== 1 ? "s" : ""}:</strong>{" "}
              {duplicateCount}
              {duplicateCount > 0 &&
                " - Only the last occurrence will be imported for each variant"}
            </Text>
          </BlockStack>
        </Banner>

        {error && (
          <Banner tone="critical" onDismiss={() => setError(null)}>
            {error}
          </Banner>
        )}

        {/* Search and Filter */}
        <InlineStack gap="200" blockAlign="start" wrap={false}>
          <div style={{ flexGrow: 1 }}>
            <TextField
              label=""
              labelHidden
              placeholder="Search by product, variant or SKU..."
              value={searchQuery}
              onChange={(v) => {
                setSearchQuery(v);
                setCurrentPage(1);
              }}
              autoComplete="off"
              clearButton
              onClearButtonClick={() => {
                setSearchQuery("");
                setCurrentPage(1);
              }}
            />
          </div>
          <InlineStack gap="200">
            {(
              [
                {
                  key: "all" as const,
                  label: "All",
                  count: validationResults.length,
                },
                { key: "valid" as const, label: "Valid", count: importCount },
                { key: "error" as const, label: "Error", count: invalidCount },
                {
                  key: "duplicate" as const,
                  label: "Duplicate",
                  count: duplicateCount,
                },
              ] as const
            ).map(({ key, label, count }) => (
              <Button
                key={key}
                variant={filterStatus === key ? "primary" : "secondary"}
                size="slim"
                onClick={() => {
                  setFilterStatus(key);
                  setCurrentPage(1);
                }}
              >
                {label} ({String(count)})
              </Button>
            ))}
          </InlineStack>
        </InlineStack>

        {/* Results Table */}
        <Card padding="0">
          <IndexTable
            selectable={false}
            resourceName={{
              singular: "product",
              plural: "products",
            }}
            itemCount={filteredResults.length}
            headings={[
              { title: "Row" },
              { title: "Validate" },
              { title: "Product" },
              { title: "Variant" },
              { title: "Current Price" },
              { title: "New Price" },
            ]}
            pagination={{
              hasNext: indexOfLastItem < filteredResults.length,
              hasPrevious: indexOfFirstItem > 0,
              onNext: () => setCurrentPage((prev) => prev + 1),
              onPrevious: () => setCurrentPage((prev) => prev - 1),
            }}
            emptyState={
              <EmptyState
                heading="No data to display"
                image="/svg/products-empty-state.svg"
              >
                <p>No validation results found.</p>
              </EmptyState>
            }
          >
            {currentItems.map((result, index) => (
              <IndexTable.Row
                id={`row-${result.rowIndex}`}
                key={result.rowIndex}
                position={index}
              >
                <IndexTable.Cell>
                  <Text as="span" variant="bodyMd">
                    {result.rowIndex}
                  </Text>
                </IndexTable.Cell>
                <IndexTable.Cell>
                  <BlockStack gap="100">
                    {result.valid ? (
                      <Badge tone="success" icon={CheckCircleIcon}>
                        Valid
                      </Badge>
                    ) : (
                      <>
                        <Badge tone="critical" icon={AlertCircleIcon}>
                          Error
                        </Badge>
                        <Text as="p" variant="bodySm" tone="critical">
                          {result.error || "Unknown error"}
                        </Text>
                      </>
                    )}
                    {(result as any).isDuplicate && (
                      <>
                        <Badge tone="warning" icon={AlertCircleIcon}>
                          Duplicate
                        </Badge>
                        <Text as="p" variant="bodySm" tone="caution">
                          Duplicate in row {(result as any).supersededBy}
                        </Text>
                      </>
                    )}
                  </BlockStack>
                </IndexTable.Cell>
                <IndexTable.Cell>
                  <Text as="span" variant="bodyMd">
                    {result.productTitle || "-"}
                  </Text>
                </IndexTable.Cell>
                <IndexTable.Cell>
                  <Text as="span" variant="bodyMd">
                    {result.variantTitle || "-"}
                  </Text>
                </IndexTable.Cell>
                <IndexTable.Cell>
                  <Text as="span" variant="bodyMd">
                    {result.currentPrice || "-"}
                  </Text>
                </IndexTable.Cell>
                <IndexTable.Cell>
                  <Text as="span" variant="bodyMd">
                    {result.newPrice}
                  </Text>
                </IndexTable.Cell>
              </IndexTable.Row>
            ))}
          </IndexTable>
        </Card>

        <InlineStack align="space-between" gap="200">
          <Button onClick={handleBack}>Back to mapping</Button>
          <Button
            variant="primary"
            onClick={handleImport}
            disabled={importCount === 0}
          >
            {`Import ${importCount} variant${importCount !== 1 ? "s" : ""}`}
          </Button>
        </InlineStack>
      </BlockStack>
    </Card>
  );
}

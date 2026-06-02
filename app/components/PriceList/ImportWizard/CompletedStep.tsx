import { useNavigate } from "@remix-run/react";
import {
  Card,
  BlockStack,
  Text,
  Button,
  InlineStack,
  Banner,
  Box,
} from "@shopify/polaris";
import { useEffect, useState } from "react";
import {
  loadPricingData,
  clearAllImportData,
} from "~/utils/pricing-import/storage";

export function CompletedStep() {
  const navigate = useNavigate();
  const [importResult, setImportResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load import result from IndexedDB
    const loadResult = async () => {
      try {
        const storedData = await loadPricingData();

        if (storedData && storedData.importResult) {
          setImportResult(storedData.importResult);
        }
      } catch (err) {
        console.error("Error loading import result:", err);
      } finally {
        setIsLoading(false);
      }
    };

    loadResult();

    // Cleanup: clear import data after 5 seconds (gives user time to see results)
    const cleanupTimer = setTimeout(async () => {
      try {
        await clearAllImportData();
      } catch (err) {
        console.error("Error clearing import data:", err);
      }
    }, 5000);

    return () => clearTimeout(cleanupTimer);
  }, []);

  if (isLoading) {
    return (
      <Card>
        <BlockStack gap="400" align="center">
          <Text as="p" variant="bodyMd">
            Loading results...
          </Text>
        </BlockStack>
      </Card>
    );
  }

  if (!importResult) {
    return (
      <Card>
        <BlockStack gap="400">
          <Banner tone="warning">
            No import result found. Please start over.
          </Banner>
          <Button onClick={() => navigate("/app/price/import")}>
            Back to Import
          </Button>
        </BlockStack>
      </Card>
    );
  }

  const totalRows = importResult.success + importResult.failed;

  return (
    <Card>
      <BlockStack gap="600" align="center">
        {/* Success Section with green background */}
        <Box
          padding="600"
          background="bg-fill-success-secondary"
          borderRadius="200"
          width="100%"
        >
          <BlockStack gap="400" align="center">
            <BlockStack gap="200" align="center">
              <Text as="h1" variant="headingLg" alignment="center">
                Import Completed Successfully!
              </Text>
              <BlockStack gap="100" align="center">
                <Text as="p" variant="bodyMd" alignment="center" tone="subdued">
                  Your bulk pricing update has been processed successfully.
                </Text>
                <Text as="p" variant="bodyMd" alignment="center" tone="subdued">
                  The changes are now live on your store.
                </Text>
                <Text as="p" variant="headingMd" alignment="center">
                  Total imported variant{totalRows !== 1 ? "s" : ""}:{" "}
                  <Text as="span" variant="heading2xl" fontWeight="bold">
                    {totalRows.toLocaleString()}
                  </Text>
                </Text>
              </BlockStack>
            </BlockStack>
          </BlockStack>
        </Box>

        {/* Total imported rows - simple text */}

        {/* Error details if any */}
        {importResult.failed > 0 && (
          <Banner tone="warning">
            <Text as="p" variant="bodyMd">
              {importResult.failed} row{importResult.failed !== 1 ? "s" : ""}{" "}
              failed to import.
            </Text>
          </Banner>
        )}

        {/* Action Buttons */}
        <InlineStack gap="300" align="center">
          <Button onClick={() => navigate("/app/price/list")}>
            Back to Price List
          </Button>
          {importResult.campaignId && (
            <Button
              variant="primary"
              onClick={() =>
                navigate(
                  `/app/price/setting/b2b-pricing/${importResult.campaignId}`,
                )
              }
            >
              Edit Price Setting
            </Button>
          )}
        </InlineStack>
      </BlockStack>
    </Card>
  );
}

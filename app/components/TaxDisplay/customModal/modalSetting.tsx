import {
  BlockStack,
  Box,
  Card,
  Divider,
  Icon,
  InlineStack,
  Modal,
  Text,
  TextField,
  Button,
  Bleed,
} from "@shopify/polaris";
import {
  DeleteIcon,
  LocationIcon,
  PlusCircleIcon,
} from "@shopify/polaris-icons";
import { useFormContext } from "react-hook-form";
import { useState, useEffect, useCallback } from "react";
import { ModalProductOverride } from "./ModalProductOverride";
import type { Country, CollectionData } from "~/interfaces/taxDisplay";

interface ModalSettingProps {
  activeSettingsTaxModal: boolean;
  handleChangeSettingsTaxModal: () => void;
  index: number;
  onSave: (index: number, countryData: any) => void;
  collectionOptions: { value: string; label: string }[];
}

export const ModalSetting = ({
  activeSettingsTaxModal,
  handleChangeSettingsTaxModal,
  index,
  onSave,
  collectionOptions,
  // country,
}: ModalSettingProps) => {
  const { watch } = useFormContext();
  const country: Country = watch(`country.${index}`);

  const [localCollectionData, setLocalCollectionData] = useState<
    CollectionData[]
  >([]);
  const [localTaxRates, setLocalTaxRates] = useState<{ [key: string]: number }>(
    {},
  );
  const [activeAddOverrideModal, setActiveAddOverrideModal] = useState(false);

  useEffect(() => {
    if (activeSettingsTaxModal && country) {
      const initialCollectionData = country.collectionData || [];
      setLocalCollectionData([...initialCollectionData]);

      const taxRatesMap: { [key: string]: number } = {};
      initialCollectionData.forEach((item) => {
        taxRatesMap[item.id] = item.tax_rate;
      });
      setLocalTaxRates({ ...taxRatesMap });
    }
  }, [activeSettingsTaxModal, country]);

  // Reset local state when modal closes
  useEffect(() => {
    if (!activeSettingsTaxModal) {
      setLocalCollectionData([]);
      setLocalTaxRates({});
    }
  }, [activeSettingsTaxModal]);

  const handleAddOverride = useCallback(
    (
      index: number,
      overrideData: { id: string; tax_rate: number; title?: string },
    ) => {
      const newCollectionData = [
        ...localCollectionData,
        {
          id: overrideData.id,
          title: overrideData.title || "",
          tax_rate: overrideData.tax_rate,
        },
      ];
      setLocalCollectionData(newCollectionData);
      setLocalTaxRates((prev) => ({
        ...prev,
        [overrideData.id]: overrideData.tax_rate,
      }));
    },
    [localCollectionData],
  );

  const handleDeleteOverride = useCallback((collectionId: string) => {
    setLocalCollectionData((prev) =>
      prev.filter((item) => item.id !== collectionId),
    );
    setLocalTaxRates((prev) => {
      const newTaxRates = { ...prev };
      delete newTaxRates[collectionId];
      return newTaxRates;
    });
  }, []);

  const handleTaxRateChange = useCallback(
    (collectionId: string, value: string) => {
      const numericValue = Number(value);

      setLocalTaxRates((prev) => ({
        ...prev,
        [collectionId]: numericValue,
      }));

      setLocalCollectionData((prev) =>
        prev.map((item) =>
          item.id === collectionId ? { ...item, tax_rate: numericValue } : item,
        ),
      );
    },
    [],
  );

  const handleSave = useCallback(() => {
    const updatedCountry = {
      ...country,
      collectionData: localCollectionData.map((item) => ({
        ...item,
        tax_rate: localTaxRates[item.id] || item.tax_rate,
      })),
    };
    onSave(index, updatedCountry);
    handleChangeSettingsTaxModal();
  }, [
    country,
    localCollectionData,
    localTaxRates,
    index,
    onSave,
    handleChangeSettingsTaxModal,
  ]);

  const handleAddOverrideModal = useCallback(() => {
    setActiveAddOverrideModal((prev) => !prev);
  }, []);

  const handleCloseModal = useCallback(() => {
    // Reset local state to original values when closing without saving
    if (country) {
      const originalCollectionData = country.collectionData || [];
      setLocalCollectionData([...originalCollectionData]);

      const originalTaxRates: { [key: string]: number } = {};
      originalCollectionData.forEach((item) => {
        originalTaxRates[item.id] = item.tax_rate;
      });
      setLocalTaxRates({ ...originalTaxRates });
    }

    handleChangeSettingsTaxModal();
  }, [country, handleChangeSettingsTaxModal]);

  return (
    <>
      <Modal
        open={activeSettingsTaxModal}
        onClose={handleCloseModal}
        title={country?.name}
        // primaryAction={{
        //   content: "Save",
        //   onAction: handleSave,
        // }}
        // footer={<></>}
      >
        <>
          <Box padding="400">
            <BlockStack gap="400">
              <BlockStack gap="050">
                <Text as="h2" variant="headingSm">
                  Base taxes
                </Text>
                <Text as="p" variant="bodyMd">
                  Apply base tax rates if you're required to collect taxes in
                  this country. These rates will apply by default unless you set
                  specific overrides
                </Text>
              </BlockStack>

              <Card roundedAbove="xs">
                <BlockStack gap="300">
                  <Text as="h3" variant="headingSm">
                    Country tax
                  </Text>
                  {country.tax_rates !== 0 ? (
                    <Card roundedAbove="xs">
                      <InlineStack
                        gap="300"
                        align="start"
                        blockAlign="center"
                        wrap={false}
                      >
                        <Box>
                          <Icon source={LocationIcon} tone="base" />
                        </Box>
                        <BlockStack gap="050">
                          <Text as="p" variant="bodyMd">
                            {country.name}
                          </Text>
                          <Text as="p" variant="bodyMd">
                            {country.tax_rates * 100}%
                          </Text>
                        </BlockStack>
                      </InlineStack>
                    </Card>
                  ) : (
                    <Text as="p" variant="bodyMd">
                      No country tax settings
                    </Text>
                  )}
                </BlockStack>
              </Card>

              <Divider />

              <BlockStack gap="050">
                <Text as="h2" variant="headingSm">
                  Tax override
                </Text>
                <Text as="p" variant="bodyMd">
                  Set custom tax rates for certain product collections
                </Text>
              </BlockStack>
              <Card roundedAbove="xs">
                <BlockStack gap="300">
                  <Text as="h3" variant="headingSm">
                    Product overrides
                  </Text>
                  <Card roundedAbove="xs" padding="0">
                    {localCollectionData.map((collection: CollectionData) => (
                      <BlockStack gap="0" key={collection.id}>
                        <Box
                          paddingBlock="300"
                          paddingInline="400"
                          background="bg-surface-secondary"
                          color="text-link"
                        >
                          <InlineStack gap="300" align="space-between">
                            <Text as="h3" variant="headingSm" tone="inherit">
                              {collection.title}
                            </Text>
                            <Button
                              variant="plain"
                              tone="critical"
                              icon={DeleteIcon}
                              onClick={() =>
                                handleDeleteOverride(collection.id)
                              }
                            />
                          </InlineStack>
                        </Box>
                        <BlockStack>
                          <Box padding="400">
                            <InlineStack
                              gap="300"
                              align="start"
                              blockAlign="center"
                              wrap={false}
                            >
                              <div className="w-[112px]">
                                <TextField
                                  type="number"
                                  autoComplete="off"
                                  label="Tax rate"
                                  labelHidden
                                  value={(
                                    localTaxRates[collection.id] ||
                                    collection.tax_rate
                                  ).toString()}
                                  onChange={(value) =>
                                    handleTaxRateChange(
                                      collection.id,
                                      Math.max(0, +value).toString(),
                                    )
                                  }
                                  suffix="%"
                                />
                              </div>
                              <Text as="p" variant="bodyMd">
                                instead of {country.tax_rates * 100}% federal
                                tax
                              </Text>
                            </InlineStack>
                          </Box>
                          <Bleed marginInline="400">
                            <Divider />
                          </Bleed>
                        </BlockStack>
                      </BlockStack>
                    ))}

                    <div
                      className="flex items-center hover:bg-[#F7F7F7] cursor-pointer gap-1 px-[16px] py-[10px]"
                      onClick={handleAddOverrideModal}
                    >
                      <div>
                        <Icon source={PlusCircleIcon} tone="primary" />
                      </div>
                      <div>
                        <Text as="p" variant="bodyMd">
                          Add override
                        </Text>
                      </div>
                    </div>
                  </Card>
                </BlockStack>
              </Card>
            </BlockStack>
          </Box>
          <div className="p-[16px] shrink-0 border-t border-border-secondary">
            <div className="flex max-[768px]:justify-start justify-end">
              <Button variant="primary" onClick={handleSave}>
                Save
              </Button>
            </div>
          </div>
        </>
      </Modal>

      {activeAddOverrideModal && (
        <ModalProductOverride
          activeAddOverrideModal={activeAddOverrideModal}
          handleChangeAddOverrideModal={handleAddOverrideModal}
          collectionOptions={collectionOptions}
          country={country}
          index={index}
          onAddOverride={handleAddOverride}
          localCollectionData={localCollectionData}
        />
      )}
    </>
  );
};

import { BlockStack, Box, Text, TextField, Select } from "@shopify/polaris";
import { Modal, TitleBar } from "@shopify/app-bridge-react";
import { useState } from "react";

export const ModalProductOverride = ({
  activeAddOverrideModal,
  handleChangeAddOverrideModal,
  collectionOptions,
  index,
  localCollectionData,
  onAddOverride,
}: {
  activeAddOverrideModal: boolean;
  handleChangeAddOverrideModal: () => void;
  collectionOptions: { value: string; label: string }[];
  country: { id: string; name: string; tax_rates: number };
  index: number;
  localCollectionData: { id: string; title: string; tax_rate: number }[];
  onAddOverride: (
    index: number,
    overrideData: { id: string; tax_rate: number; title?: string },
  ) => void;
}) => {
  const collectionTrue = collectionOptions.filter(
    (i) => !localCollectionData.some((item) => item.id === i.value),
  );
  const [isError, setIsError] = useState<boolean>(false);
  const [collection, setCollection] = useState<string>(
    collectionTrue[0]?.value,
  );
  const [taxRate, setTaxRate] = useState<string>("");

  const handleAddOverride = () => {
    if (collection && taxRate) {
      const selectedCollection = collectionOptions.find(
        (opt) => opt.value === collection,
      );
      onAddOverride(index, {
        id: collection,
        tax_rate: Number(taxRate),
        title: selectedCollection?.label || "",
      });
      setCollection(collectionTrue[0]?.value);
      setTaxRate("");
      setIsError(false);
      handleChangeAddOverrideModal();
    } else {
      setIsError(true);
    }
  };

  return (
    <Modal open={activeAddOverrideModal} onHide={handleChangeAddOverrideModal}>
      <Box padding="400">
        <BlockStack gap="400">
          <BlockStack gap="400">
            <Text as="h2" variant="headingSm">
              Select a collection to apply the tax override to. You can also
              create a new collection.
            </Text>
            <div className="w-[200px]">
              <Select
                options={collectionTrue}
                onChange={(value) => setCollection(value)}
                label="Select a collection"
                labelHidden
                value={collection}
                error={isError ? "Tax rate is required" : ""}
              />
            </div>
            <TextField
              autoComplete="off"
              type="number"
              label="Tax rate"
              value={taxRate}
              placeholder="0"
              onChange={(value) => setTaxRate(Math.max(0, +value).toString())}
              suffix="%"
            />
          </BlockStack>
        </BlockStack>
      </Box>
      <TitleBar title="Add product override">
        <button
          disabled={taxRate === "" || taxRate === "0"}
          variant="primary"
          onClick={handleAddOverride}
        >
          Add override
        </button>
        <button onClick={handleChangeAddOverrideModal}>Cancel</button>
      </TitleBar>
    </Modal>
  );
};

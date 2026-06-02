import { BlockStack } from "@shopify/polaris";
import GeneralSettingsTax from "./components/GeneralSettingsTax";
import ApplyCustomersTax from "./components/ApplyCustomersTax";
import ApplyProductsTax from "./components/ApplyProductsTax";
import ApplyPagesTax from "./components/ApplyPagesTax";
import TaxDisplayDesign from "./components/TaxDisplayDesign";

export default function SettingTaxDisplayRule() {
  return (
    <BlockStack gap="400">
      <GeneralSettingsTax />

      <ApplyCustomersTax />

      <ApplyProductsTax />

      <TaxDisplayDesign />

      <ApplyPagesTax />
    </BlockStack>
  );
}

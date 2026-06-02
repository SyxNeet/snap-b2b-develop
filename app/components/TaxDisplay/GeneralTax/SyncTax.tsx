import {
  BlockStack,
  Button,
  InlineStack,
  Link,
  Spinner,
  Text,
} from "@shopify/polaris";
import IndexFiltersTax from "./IndexFilterTax";
import { useFormContext } from "react-hook-form";

export default function SyncTax({
  collections,
  sync,
  loading,
}: {
  collections: any;
  sync: () => void;
  loading: boolean;
}) {
  const {
    formState: { isDirty },
  } = useFormContext();
  return (
    <BlockStack gap="500">
      <BlockStack gap="300">
        <Text as="p" variant="bodyMd">
          Keep your tax rates accurate and up to date. If you've made changes to
          your{" "}
          <Link url="https://admin.shopify.com/settings/taxes" target="_blank">
            Taxes and Duties settings
          </Link>{" "}
          in Shopify Admin, please sync to refresh the latest rates here.
        </Text>

        <InlineStack align="start">
          <Button variant="primary" onClick={sync} disabled={isDirty}>
            Sync now
          </Button>
        </InlineStack>
      </BlockStack>

      {loading ? (
        <InlineStack gap="100">
          <Spinner accessibilityLabel="Spinner example" size="small" />
          <Text as="p" variant="bodyMd">
            Loading country taxes...
          </Text>
        </InlineStack>
      ) : (
        <IndexFiltersTax collections={collections} />
      )}
    </BlockStack>
  );
}

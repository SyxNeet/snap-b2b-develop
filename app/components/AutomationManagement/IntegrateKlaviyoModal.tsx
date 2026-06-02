import { useFetcher, useLoaderData } from "@remix-run/react";
import {
  BlockStack,
  Box,
  Icon,
  InlineStack,
  Link,
  Modal,
  Text,
  TextField,
} from "@shopify/polaris";
import { ExternalSmallIcon } from "@shopify/polaris-icons";
import { useEffect, useState } from "react";

export const IntegrateKlaviyoModal = ({ onClose }: { onClose: any }) => {
  const loaderData = useLoaderData<any>();
  const [apiKey, setApiKey] = useState(loaderData.klaviyoApiKey ?? "");
  const fetcher = useFetcher<any>();

  useEffect(() => {
    if (fetcher.data) {
      if (fetcher.data.success) {
        onClose();
        shopify.toast.show(
          fetcher.data._action === "connect"
            ? "Integrated successfully"
            : "Disconnected successfully",
        );
      }
    }
  }, [fetcher.data]);

  return (
    <Modal
      size="small"
      onClose={onClose}
      open
      title="Integrate with Klaviyo"
      primaryAction={{
        destructive: loaderData.klaviyoApiKey,
        content: loaderData.klaviyoApiKey
          ? "Disconnect with Klaviyo"
          : fetcher.state !== "idle"
            ? "Connecting..."
            : "Connect",
        onAction: () => {
          fetcher.submit(
            {
              apiKey,
              _action: loaderData.klaviyoApiKey ? "disconnect" : "connect",
            },
            {
              method: "post",
              encType: "application/json",
              action: "/app/automation",
            },
          );
        },
        disabled: fetcher.state !== "idle",
      }}
    >
      <Box padding="400">
        <BlockStack gap="100">
          <InlineStack gap="100" align="space-between">
            <Text as="p" variant="bodyMd" fontWeight="medium">
              API Key
            </Text>
            <InlineStack gap="050" blockAlign="center" wrap={false}>
              <Link
                url="https://help.klaviyo.com/hc/en-us/articles/115005062267#h_01HRFPP8R1AEVQ744SE33FQTEC"
                target="_blank"
                removeUnderline
              >
                Learn how to get API key
              </Link>

              <span className="text-[#005bd3e5]">
                <Icon source={ExternalSmallIcon} tone="inherit" />
              </span>
            </InlineStack>
          </InlineStack>

          <TextField
            label=""
            error={fetcher.data?.error}
            autoComplete="off"
            onChange={(value) => {
              setApiKey(value);
            }}
            value={apiKey}
          />
        </BlockStack>
      </Box>
    </Modal>
  );
};

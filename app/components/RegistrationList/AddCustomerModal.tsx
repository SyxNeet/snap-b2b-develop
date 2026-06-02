import {
  BlockStack,
  Box,
  InlineStack,
  Modal,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import { useState } from "react";
import { encodePreview } from "~/utils/helper";
import type { Form } from "~/utils/interfaces/registration";

export function AddCustomerModal({
  forms,
  shop,
  onClose,
}: {
  forms: Form[];
  shop: string;
  onClose: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const [selectedFormId, setSelectedFormId] = useState<string | undefined>(
    undefined,
  );

  const [currentStep, setCurrentStep] = useState(0);

  return (
    <Modal
      size="small"
      open={true}
      title="Add Customer"
      onClose={onClose as any}
      primaryAction={{
        content: "Select",
        disabled: !selectedFormId,
        onAction: () => {
          window.open(
            `https://${shop}/pages/${forms.find((i) => i.id.toString() === selectedFormId)?.handle}/${encodePreview({ isAdmin: true, expireTime: new Date(Date.now() + 5 * 60 * 1000).toISOString() })}`,
          );
          onClose(false);
        },
      }}
    >
      {currentStep === 0 ? (
        <Box padding="400">
          <Select
            label=""
            value={selectedFormId}
            placeholder="Choose form"
            onChange={setSelectedFormId as any}
            options={forms.map((form) => ({
              label: form.formName,
              value: form.id.toString(),
            }))}
          />
        </Box>
      ) : (
        <Box padding="400">
          <BlockStack gap="400">
            <TextField
              label={
                <InlineStack gap="050">
                  <Text as="span" variant="bodyMd">
                    First name
                  </Text>
                  <Text as="span" variant="bodyMd" tone="critical">
                    *
                  </Text>
                </InlineStack>
              }
              value=""
              onChange={() => {}}
              placeholder="Jadel"
              autoComplete="off"
            />

            <TextField
              label={
                <InlineStack gap="050">
                  <Text as="span" variant="bodyMd">
                    Last name
                  </Text>
                  <Text as="span" variant="bodyMd" tone="critical">
                    *
                  </Text>
                </InlineStack>
              }
              value=""
              onChange={() => {}}
              placeholder="Pixel"
              autoComplete="off"
            />

            <TextField
              label={
                <InlineStack gap="050">
                  <Text as="span" variant="bodyMd">
                    Email
                  </Text>
                  <Text as="span" variant="bodyMd" tone="critical">
                    *
                  </Text>
                </InlineStack>
              }
              value=""
              onChange={() => {}}
              placeholder="wizzcommerce@gmail.com"
              autoComplete="off"
            />

            <TextField
              label={
                <InlineStack gap="050">
                  <Text as="span" variant="bodyMd">
                    Password
                  </Text>
                  <Text as="span" variant="bodyMd" tone="critical">
                    *
                  </Text>
                </InlineStack>
              }
              value=""
              onChange={() => {}}
              placeholder="********"
              autoComplete="off"
            />

            <TextField
              label={
                <InlineStack gap="050">
                  <Text as="span" variant="bodyMd">
                    Message
                  </Text>
                </InlineStack>
              }
              value=""
              onChange={() => {}}
              placeholder="Write message here"
              multiline={4}
              autoComplete="off"
            />
          </BlockStack>
        </Box>
      )}
    </Modal>
  );
}

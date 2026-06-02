import {
  Bleed,
  BlockStack,
  Box,
  Button,
  Checkbox,
  Divider,
  InlineStack,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import { ClipboardIcon } from "@shopify/polaris-icons";
import { type Field } from "@shopify/react-form";
import { Tooltip } from "antd";
import { useState } from "react";
import type { Form } from "~/utils/interfaces/registration";
import "~/styles/MultilineSettingsTabFormBuilder.css";

const optionRegistrationApproval = [
  { label: "Auto", value: "auto" },
  { label: "Manual", value: "manual" },
];

const optionExemptTax = [
  { label: "Yes", value: "yes" },
  { label: "No", value: "no" },
];

interface IProps {
  settings: {
    ctaButton: Field<string>;
    previosButton?: Field<Form["previosButton"]>;
    nextButton?: Field<Form["nextButton"]>;
    approval: Field<"auto" | "manual">;
    exemptTax: Field<"yes" | "no">;
    submitMessage: Field<string>;
    customerTag: Field<string>;
    autoTag: Field<boolean>;
    handle: Field<string>;
  };
  formId?: number;
  shop: string;
  template?: string;
  isTranslationMode?: boolean;
}

const SettingTab = ({
  settings: {
    ctaButton,
    previosButton,
    nextButton,
    approval,
    exemptTax,
    submitMessage,
    customerTag,
    autoTag,
    handle,
  },
  formId,
  shop,
  template,
  isTranslationMode = false,
}: IProps) => {
  const valueURLHandle = `https://${shop}/pages/${handle.value}`;

  const [isCopiedValueURLHandle, setIsCopiedValueURLHandle] = useState(false);

  // Define translatable fields
  const translatableFields = ['ctaButton', 'previosButton', 'nextButton', 'submitMessage'];
  const isFieldDisabled = (fieldName: string) => isTranslationMode && !translatableFields.includes(fieldName);

  const handleCopyValueURLHandle = async () => {
    try {
      await navigator.clipboard.writeText(valueURLHandle);
      setIsCopiedValueURLHandle(true);
      setTimeout(() => setIsCopiedValueURLHandle(false), 1000);
    } catch (err) {
      console.error("Can't copy URL handle: ", err);
    }
  };

  return (
    <Box paddingInline="400" paddingBlockEnd="400" paddingBlockStart="200">
      <BlockStack gap="300">
        <TextField
          label="CTA Button"
          value={ctaButton.value}
          onChange={ctaButton.onChange}
          autoComplete="off"
          onBlur={() => {
            ctaButton.onChange(ctaButton.value?.trim() || "Submit");
          }}
          error={ctaButton.error}
        />

        {template === "multi-step" && (
          <>
            {previosButton && (
              <TextField
                label="Previous Button"
                value={previosButton.value}
                onChange={previosButton.onChange}
                autoComplete="off"
                onBlur={() => {
                  previosButton.onChange(
                    previosButton.value?.trim() || "Previous",
                  );
                }}
                error={previosButton.error}
              />
            )}

            {nextButton && (
              <TextField
                label="Next Button"
                value={nextButton.value}
                onChange={nextButton.onChange}
                autoComplete="off"
                onBlur={() => {
                  nextButton.onChange(nextButton.value?.trim() || "Next");
                }}
                error={nextButton.error}
              />
            )}
          </>
        )}

        <TextField
          label="URL handle"
          value={handle.value}
          onChange={isFieldDisabled('handle') ? undefined : handle.onChange}
          autoComplete="off"
          error={handle.error}
          disabled={isFieldDisabled('handle')}
          onBlur={() => {
            if (!isFieldDisabled('handle')) {
              handle.onChange(handle.value?.trim());
            }
          }}
        />

        <BlockStack gap="100">
          <InlineStack gap="200" wrap={false} align="start" blockAlign="start">
            <Text as="p" variant="bodyMd">
              Registration form URL
            </Text>

            <Tooltip
              placement="top"
              title="Copied"
              open={isCopiedValueURLHandle}
            >
              <Button
                icon={ClipboardIcon}
                variant="tertiary"
                onClick={isFieldDisabled('handle') ? undefined : handleCopyValueURLHandle}
                disabled={isFieldDisabled('handle')}
              />
            </Tooltip>
          </InlineStack>

          <TextField
            label=""
            value={valueURLHandle}
            multiline={true}
            disabled
            onChange={handle.onChange}
            autoComplete="off"
            onBlur={() => {
              handle.onChange(handle.value?.trim());
            }}
          />
        </BlockStack>
      </BlockStack>

      <Bleed marginInline="400">
        <Box paddingBlock="400">
          <Divider />
        </Box>
      </Bleed>

      <BlockStack gap="300">
        <Select
          label="Registration approval"
          options={optionRegistrationApproval}
          onChange={isFieldDisabled('approval') ? undefined : (approval.onChange as any)}
          value={approval.value}
          disabled={isFieldDisabled('approval')}
        />
        <div style={{
          opacity: isFieldDisabled('autoTag') ? 0.5 : 1,
          pointerEvents: isFieldDisabled('autoTag') ? 'none' : 'auto'
        }}>
          <Checkbox
            label="Auto tag customers"
            checked={autoTag.value}
            onChange={(val) => {
              if (isFieldDisabled('autoTag')) return;
              autoTag.onChange(val);
              if (val === false) customerTag.reset();
            }}
          />
        </div>
        {autoTag.value && (
          <TextField
            label="Add tag to approved customers"
            value={customerTag.value}
            onChange={isFieldDisabled('customerTag') ? undefined : customerTag.onChange}
            autoComplete="off"
            disabled={isFieldDisabled('customerTag')}
            onBlur={() => {
              if (!isFieldDisabled('customerTag')) {
                customerTag.onChange(customerTag.value?.trim() || "snap-b2b");
              }
            }}
            error={customerTag.error}
          />
        )}
        <Select
          label="Auto exempt tax for customers registered with this form"
          options={optionExemptTax}
          onChange={isFieldDisabled('exemptTax') ? undefined : (exemptTax.onChange as any)}
          value={exemptTax.value}
          disabled={isFieldDisabled('exemptTax')}
        />
        <TextField
          label="Submission message"
          value={submitMessage.value}
          onChange={submitMessage.onChange as any}
          autoComplete="off"
          onBlur={() => {
            submitMessage.onChange(submitMessage.value?.trim());
          }}
        />
      </BlockStack>
    </Box>
  );
};

export default SettingTab;

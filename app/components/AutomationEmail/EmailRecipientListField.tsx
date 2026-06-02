import { BlockStack, Button, InlineStack, Tag, TextField } from "@shopify/polaris";
import { useMemo, useState } from "react";

const EMAIL_SPLIT_PATTERN = /[,\n;]/;
const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;

type Props = {
  label: string;
  helpText?: string;
  value: string[];
  onChange: (value: string[]) => void;
};

function normalizeEmail(value: string) {
  return value.trim();
}

function isValidEmail(value: string) {
  return EMAIL_REGEX.test(value);
}

export default function EmailRecipientListField({
  label,
  helpText,
  value,
  onChange,
}: Props) {
  const [inputValue, setInputValue] = useState("");
  const [error, setError] = useState<string | undefined>();

  const recipientSet = useMemo(() => {
    return new Set(value.map((item) => item.toLowerCase()));
  }, [value]);

  const addRecipients = () => {
    const candidates = inputValue
      .split(EMAIL_SPLIT_PATTERN)
      .map(normalizeEmail)
      .filter(Boolean);

    if (candidates.length === 0) {
      return;
    }

    const invalid = candidates.find((candidate) => !isValidEmail(candidate));
    if (invalid) {
      setError(`Invalid email: ${invalid}`);
      return;
    }

    const nextRecipients = [...value];
    for (const candidate of candidates) {
      const normalizedCandidate = candidate.toLowerCase();
      if (!recipientSet.has(normalizedCandidate)) {
        nextRecipients.push(candidate);
        recipientSet.add(normalizedCandidate);
      }
    }

    onChange(nextRecipients);
    setInputValue("");
    setError(undefined);
  };

  const removeRecipient = (recipient: string) => {
    onChange(value.filter((item) => item !== recipient));
  };

  return (
    <BlockStack gap="200">
      <TextField
        label={label}
        value={inputValue}
        onChange={(newValue) => {
          setInputValue(newValue);
          if (error) {
            setError(undefined);
          }
        }}
        onBlur={() => {
          setInputValue(inputValue.trim());
        }}
        autoComplete="email"
        placeholder="Add emails separated by comma or semicolon"
        helpText={helpText}
        error={error}
      />

      <InlineStack gap="200">
        <Button onClick={addRecipients}>Add email</Button>
      </InlineStack>

      {value.length > 0 && (
        <InlineStack gap="100" blockAlign="center">
          {value.map((recipient) => (
            <Tag key={recipient} onRemove={() => removeRecipient(recipient)}>
              {recipient}
            </Tag>
          ))}
        </InlineStack>
      )}
    </BlockStack>
  );
}

import { Badge, InlineStack, TextField } from "@shopify/polaris";
import { useRef, useState, useEffect } from "react";

interface ITranslationBadgeTextField {
  label: string;
  value: string;
  onChange: (value: string) => void;
  badges: string[];
  maxLength?: number;
  multiple?: boolean;
  error?: string;
  disabled?: boolean;
  autoComplete?: string;
  language?: string;
}

const TranslationBadgeTextField = ({
  label,
  value,
  onChange,
  badges,
  maxLength = 250,
  multiple = false,
  error,
  disabled = false,
  autoComplete = "off",
  language = "Default",
}: ITranslationBadgeTextField) => {
  const inputRef = useRef<HTMLDivElement>(null);
  const [isHover, setIsHover] = useState(false);

  // Reset hover state when value changes (e.g., during form reset)
  useEffect(() => {
    setIsHover(false);
  }, [value]);

  const handleClickBadge = (badge: string) => {
    try {
      const input = inputRef.current?.querySelector(multiple ? "textarea" : "input") as
        | HTMLInputElement
        | HTMLTextAreaElement;
      if (!input) return;

      const currentValue = value || "";
      const selectionStart = input.selectionStart ?? currentValue.length;
      const selectionEnd = input.selectionEnd ?? currentValue.length;

      const before = currentValue.slice(0, selectionStart);
      const after = currentValue.slice(selectionEnd);
      const badgeText = `{${badge}}`;
      const cutBadge = badgeText.slice(0, maxLength - (before + after).length);
      const newValue = `${before}${cutBadge}${after}`;

      onChange(newValue);

      // Set cursor position after the inserted badge
      setTimeout(() => {
        const newPosition = (before + cutBadge).length;
        input.setSelectionRange(newPosition, newPosition);
        input.focus();
      }, 0);
    } catch (error) {
      console.error("Error inserting badge:", error);
    }
  };

  return (
    <div ref={inputRef} onMouseEnter={() => setIsHover(true)} onMouseLeave={() => setIsHover(false)}>
      <TextField
        label={label}
        value={value || ""}
        onChange={onChange}
        onBlur={() => {
          if (!isHover && value) {
            onChange(value.trim());
          }
        }}
        error={error}
        disabled={disabled}
        autoComplete={autoComplete}
        multiline={multiple}
        showCharacterCount={!!maxLength}
        maxLength={maxLength}
        spellCheck={false}
        helpText={
          badges.length > 0 ? (
            <InlineStack gap="100">
              {badges.map((badge: string, index: number) => (
                <span key={index} className="cursor-pointer" onClick={() => handleClickBadge(badge)}>
                  <Badge>{badge}</Badge>
                </span>
              ))}
            </InlineStack>
          ) : undefined
        }
      />
    </div>
  );
};

export default TranslationBadgeTextField;

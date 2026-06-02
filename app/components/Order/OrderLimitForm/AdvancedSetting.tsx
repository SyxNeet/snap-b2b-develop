import { Icon } from "@iconify/react";
import {
  Badge,
  BlockStack,
  InlineStack,
  Icon as PolarisIcon,
  RangeSlider,
  Text,
  TextField,
} from "@shopify/polaris";
import { DeleteIcon, PlusCircleIcon } from "@shopify/polaris-icons";
import { useRef, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { CardWithHeader } from "~/components/common";
import { ColorPicker } from "~/components/common/ColorPicker";
import PolarisIconPicker from "~/components/PolarisIconPicker";
import type { OrderLimitFormData } from "~/modules/order-limit/schemas/order-limit.schema";

export const AdvancedSetting = () => {
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
  const { watch, setValue, control } = useFormContext<OrderLimitFormData>();
  const warningMessageInputRef = useRef<HTMLDivElement>(null);

  const selectedIcon = watch("warningIcon") || "";
  const backgroundColor = watch("backgroundColor") || "#ffffff";
  const textColor = watch("textColor") || "#383838";
  const textSize = watch("textSize") || 40;

  const handleIconSelect = (iconName: string) => {
    setValue("warningIcon", iconName, { shouldDirty: true });
    setIsIconPickerOpen(false);
  };

  const handleDeleteIcon = () => {
    setValue("warningIcon", "", { shouldDirty: true });
  };

  // Insert text at cursor position
  const insertTextAtCursor = (textToInsert: string) => {
    try {
      // Get the textarea element from the ref
      const textarea =
        warningMessageInputRef.current?.querySelector("textarea");
      if (!textarea) return;

      const currentValue = watch("warningMessage") || "";
      const cursorStart = textarea.selectionStart ?? currentValue.length;
      const cursorEnd = textarea.selectionEnd ?? currentValue.length;

      // Insert text at cursor position
      const before = currentValue.slice(0, cursorStart);
      const after = currentValue.slice(cursorEnd);
      const newValue = `${before}${textToInsert}${after}`;

      // Update the form value
      setValue("warningMessage", newValue, {
        shouldDirty: true,
        shouldValidate: true,
      });

      // Set cursor position after inserted text
      const newPosition = (before + textToInsert).length;

      // Set focus and cursor position
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(newPosition, newPosition);
      }, 0);
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <BlockStack gap={"400"}>
      <CardWithHeader title="Design">
        <BlockStack gap={"400"}>
          <Controller
            name="backgroundColor"
            control={control}
            render={({ field }) => (
              <ColorPicker
                label="Background color"
                color={field.value ?? backgroundColor}
                onchangeColor={(value) => field.onChange(value)}
              />
            )}
          />
          <Controller
            name="textColor"
            control={control}
            render={({ field }) => (
              <ColorPicker
                label="Text color"
                color={field.value ?? textColor}
                onchangeColor={(value) => field.onChange(value)}
              />
            )}
          />
          <Controller
            name="textSize"
            control={control}
            render={({ field }) => (
              <RangeSlider
                label="Text size"
                value={Number(field.value ?? textSize)}
                onChange={(value) => field.onChange(value)}
                output
              />
            )}
          />
        </BlockStack>
      </CardWithHeader>
      <CardWithHeader title="Warning message">
        <div className="flex items-start gap-6">
          <div className="flex flex-col gap-1">
            <Text as="p">Icon</Text>
            <div
              style={{
                width: 60,
                height: 60,
                position: "relative",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                border: "1px solid #e0e0e0",
                borderRadius: "4px",
                cursor: "pointer",
              }}
              onClick={() => {
                setIsIconPickerOpen(true);
              }}
            >
              {selectedIcon ? (
                <Icon icon={selectedIcon} width="24" height="24" />
              ) : (
                // <div className="text-gray-400 text-sm">Select</div>
                <PolarisIcon source={PlusCircleIcon} />
              )}
              {selectedIcon && (
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    right: 0,
                    transform: "translate(50%, -50%)",
                    background: "#fff",
                    borderRadius: "50%",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                    width: 28,
                    height: 28,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 1,
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteIcon();
                  }}
                >
                  <PolarisIcon source={DeleteIcon} />
                </div>
              )}
            </div>
          </div>
          <div className="flex-1" ref={warningMessageInputRef}>
            <Controller
              name="warningMessage"
              control={control}
              render={({ field, fieldState: { error } }) => (
                <TextField
                  label="Message"
                  autoComplete=""
                  multiline={3}
                  value={field.value || ""}
                  onChange={(value) => field.onChange(value)}
                  helpText={
                    <InlineStack>
                      <div
                        onClick={() => {
                          insertTextAtCursor("{{limit_variant}}");
                        }}
                        className="cursor-pointer"
                      >
                        <Badge>limit_variant</Badge>
                      </div>
                    </InlineStack>
                  }
                  error={error?.message}
                />
              )}
            />
          </div>
        </div>
      </CardWithHeader>

      {/* Icon Picker Modal */}
      <PolarisIconPicker
        value={selectedIcon}
        onChange={handleIconSelect}
        label="Select an Icon"
        isOpen={isIconPickerOpen}
        onClose={() => setIsIconPickerOpen(false)}
      />
    </BlockStack>
  );
};

import {
  Bleed,
  BlockStack,
  Box,
  Divider,
  Select,
  TextField,
} from "@shopify/polaris";
import { type Field } from "@shopify/react-form";
import type { Form, AppearanceSettings } from "~/utils/interfaces/registration";
import { getDefaultAppearanceSettings } from "../../routes/app.registration.forms_.$id";
import { ColorPicker } from "../common/ColorPicker/ColorPicker";

interface IProps {
  appearanceSettings?: Field<Form["appearanceSettings"]>;
}

export const AppearanceTab = ({ appearanceSettings }: IProps) => {
  const onChange = (value: Partial<AppearanceSettings>) => {
    if (appearanceSettings?.value) {
      appearanceSettings.onChange({
        ...getDefaultAppearanceSettings(),
        ...appearanceSettings.value,
        ...value,
      });
    }
  };

  const backgroundType = appearanceSettings?.value?.backgroundType || "solid";

  return (
    <Box paddingInline="400" paddingBlockEnd="400">
      <BlockStack gap="400">
        {/* Form width section */}
        <TextField
          label="Form width"
          value={appearanceSettings?.value?.formWidth}
          onChange={(value) => onChange({ formWidth: value })}
          error={appearanceSettings?.error}
          onBlur={() => {
            if (appearanceSettings?.value) {
              appearanceSettings.onChange({
                ...getDefaultAppearanceSettings(),
                ...appearanceSettings.value,
                formWidth: appearanceSettings.value.formWidth?.trim() || "600",
              });
            }
          }}
          type="number"
          suffix="px"
          autoComplete="off"
        />

        <Bleed marginInline="400">
          <Divider />
        </Bleed>

        {/* Text section */}
        <BlockStack gap="300">
          <TextField
            label="Font size"
            value={appearanceSettings?.value?.fontSize}
            onChange={(value) => onChange({ fontSize: value })}
            error={appearanceSettings?.error}
            onBlur={() => {
              if (appearanceSettings?.value) {
                appearanceSettings.onChange({
                  ...getDefaultAppearanceSettings(),
                  ...appearanceSettings.value,
                  fontSize: appearanceSettings.value.fontSize?.trim() || "14",
                });
              }
            }}
            type="number"
            suffix="px"
            autoComplete="off"
          />

          <Select
            label="Font weight"
            options={[
              { label: "Regular", value: "regular" },
              { label: "Medium", value: "medium" },
              { label: "Bold", value: "bold" },
            ]}
            value={
              appearanceSettings?.value?.fontWeight as
                | "regular"
                | "medium"
                | "bold"
            }
            onChange={(value) =>
              onChange({ fontWeight: value as "regular" | "medium" | "bold" })
            }
          />

          <ColorPicker
            label="Heading color"
            color={appearanceSettings?.value?.headingColor || "#303030"}
            onchangeColor={(value: string) => onChange({ headingColor: value })}
          />

          <ColorPicker
            label="Label color"
            color={appearanceSettings?.value?.labelColor || "#303030"}
            onchangeColor={(value: string) => onChange({ labelColor: value })}
          />

          <ColorPicker
            label="Input field color"
            color={appearanceSettings?.value?.inputFieldColor || "#303030"}
            onchangeColor={(value: string) =>
              onChange({ inputFieldColor: value })
            }
          />

          <ColorPicker
            label="Primary button color"
            color={appearanceSettings?.value?.primaryButtonColor || "#303030"}
            onchangeColor={(value: string) =>
              onChange({ primaryButtonColor: value })
            }
          />

          <ColorPicker
            label="Secondary button color"
            color={appearanceSettings?.value?.secondaryButtonColor || "#FFFFFF"}
            onchangeColor={(value: string) =>
              onChange({ secondaryButtonColor: value })
            }
          />
        </BlockStack>

        <Bleed marginInline="400">
          <Divider />
        </Bleed>

        {/* Background section */}
        <BlockStack gap="300">
          <Select
            label="Type"
            options={[
              { label: "Solid", value: "solid" },
              { label: "Gradient", value: "gradient" },
            ]}
            value={backgroundType as "solid" | "gradient"}
            onChange={(value) =>
              onChange({ backgroundType: value as "solid" | "gradient" })
            }
          />

          <ColorPicker
            label="Background color 1"
            color={appearanceSettings?.value?.backgroundColor1 || "#FFFFFF"}
            onchangeColor={(value: string) =>
              onChange({ backgroundColor1: value })
            }
          />

          {backgroundType === "gradient" && (
            <ColorPicker
              label="Background color 2"
              color={appearanceSettings?.value?.backgroundColor2 || "#E2D1C3"}
              onchangeColor={(value: string) =>
                onChange({ backgroundColor2: value })
              }
            />
          )}
        </BlockStack>
      </BlockStack>
    </Box>
  );
};

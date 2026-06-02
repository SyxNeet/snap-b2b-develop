import { BlockStack, Box, TextField } from "@shopify/polaris";
import HeaderConfig from "./HeaderConfig";
import type { Field } from "@shopify/react-form";
import type { Form } from "~/utils/interfaces/registration";

export const FormTitleConfig = ({
  title,
  subTitle,
  onBack,
}: {
  title: Field<Form["title"]>;
  subTitle?: Field<Form["subTitle"]>;
  onBack: () => void;
}) => {
  return (
    <Box paddingInline="400" paddingBlockEnd="400">
      <BlockStack gap="400">
        <HeaderConfig title="Form name" onBack={onBack} />

        <TextField
          label="Title"
          value={title.value}
          onChange={title.onChange}
          autoComplete="off"
          error={title.error}
          onBlur={() => {
            title.onChange(
              title.value?.trim() || "Wholesale Registration Form",
            );
          }}
        />

        {subTitle && (
          <TextField
            label="Subtitle"
            value={subTitle.value}
            onChange={subTitle.onChange}
            autoComplete="off"
            error={subTitle.error}
            onBlur={() => {
              subTitle.onChange(subTitle.value?.trim());
            }}
          />
        )}
      </BlockStack>
    </Box>
  );
};

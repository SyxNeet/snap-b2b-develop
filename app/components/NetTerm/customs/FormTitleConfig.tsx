import { BlockStack, TextField } from "@shopify/polaris";
import BaseConfigHeader from "./components/BaseConfigHeader";
import { useFormContext } from "react-hook-form";

interface FormTitleConfigProps {
  formTitle: string;
  onUpdate: (title: string) => void;
  onBack: () => void;
  currentLanguageData?: any;
  isTranslationMode?: boolean;
}

const FormTitleConfig = ({
  formTitle,
  onUpdate,
  onBack,
  currentLanguageData,
  isTranslationMode = false,
}: FormTitleConfigProps) => {
  const {
    formState: { errors },
  } = useFormContext();

  return (
    <BlockStack gap="400">
      <BaseConfigHeader title="Form name" onBack={onBack} />

      <TextField
        label="Title"
        value={formTitle}
        onChange={(value) => {
          // For translation mode, onUpdate should handle the translation update
          // For default mode, onUpdate will update the form state
          onUpdate(value);
        }}
        autoComplete="off"
        error={errors.formName?.message as string}
      />
    </BlockStack>
  );
};

export default FormTitleConfig;

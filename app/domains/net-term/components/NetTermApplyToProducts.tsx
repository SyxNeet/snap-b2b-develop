import { BlockStack, ChoiceList } from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import { type NetTermInput } from "../types";
import NetTermSpecificCollections from "./NetTermSpecificCollections";
import NetTermSpecificProducts from "./NetTermSpecificProducts";

type Props = {
  isTranslationMode?: boolean;
  currentLanguageData?: any;
};

const NetTermApplyToProducts = ({ isTranslationMode, currentLanguageData }: Props) => {
  const { control, setValue } = useFormContext<NetTermInput>();

  return (
    <BlockStack gap="300">
      <Controller
        name="applyProductOption"
        control={control}
        render={({ field }) => (
          <ChoiceList
            title={currentLanguageData?.uiLabels?.applyToProducts || "Apply to products"}
            choices={[
              { label: currentLanguageData?.uiLabels?.allProducts || "All products", value: "ALL_PRODUCTS" },
              {
                label: currentLanguageData?.uiLabels?.specificProducts || "Specific products",
                value: "SPECIFIC_PRODUCTS",
                renderChildren: (isSelected: boolean) =>
                  isSelected && (
                    <Controller
                      control={control}
                      name="applyProductValue"
                      render={({ field, fieldState: { error } }) => (
                        <NetTermSpecificProducts
                          selectedItems={(field.value as any) ?? []}
                          onChange={(data) => {
                            if (isTranslationMode) return;
                            field.onChange(data);
                          }}
                          error={error?.message}
                          isTranslationMode={isTranslationMode}
                          currentLanguageData={currentLanguageData}
                        />
                      )}
                    />
                  ),
              },
              {
                label: currentLanguageData?.uiLabels?.specificCollections || "Specific collections",
                value: "SPECIFIC_COLLECTIONS",
                renderChildren: (isSelected: boolean) =>
                  isSelected && (
                    <Controller
                      control={control}
                      name="applyProductValue"
                      render={({ field, fieldState: { error } }) => (
                        <NetTermSpecificCollections
                          selectedItems={(field.value as any) ?? []}
                          onChange={(data) => {
                            if (isTranslationMode) return;
                            field.onChange(data);
                          }}
                          error={error?.message}
                          isTranslationMode={isTranslationMode}
                          currentLanguageData={currentLanguageData}
                        />
                      )}
                    />
                  ),
              },
            ]}
            selected={[field.value]}
            onChange={([value]) => {
              field.onChange(value);
              setValue("applyProductValue", null);
            }}
            allowMultiple={false}
            disabled={isTranslationMode}
          />
        )}
      />
    </BlockStack>
  );
};

export default NetTermApplyToProducts;

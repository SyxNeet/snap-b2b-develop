import { ChoiceList } from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import { type NetTermInput } from "../types";
import NetTermCustomerTags from "./NetTermCustomerTags";
import NetTermSpecificCustomers from "./NetTermSpecificCustomers";

type Props = {
  isTranslationMode?: boolean;
  currentLanguageData?: any;
};

const NetTermApplyToCustomers = ({ isTranslationMode, currentLanguageData }: Props) => {
  const { control, setValue } = useFormContext<NetTermInput>();

  return (
    <Controller
      name="applyCustomerOptions"
      control={control}
      render={({ field }) => (
        <ChoiceList
          title={currentLanguageData?.uiLabels?.applyToCustomers || "Apply to customers"}
          choices={[
            { label: currentLanguageData?.uiLabels?.loggedInCustomers || "Logged-in customers", value: "LOGGED_IN_CUSTOMERS" },
            {
              label: currentLanguageData?.uiLabels?.specificCustomers || "Specific customers",
              value: "SPECIFIC_CUSTOMERS",
              renderChildren: (isSelected: boolean) =>
                isSelected && (
                  <NetTermSpecificCustomers isShowEmptyState={false} isTranslationMode={isTranslationMode} currentLanguageData={currentLanguageData} />
                ),
            },
            {
              label: currentLanguageData?.uiLabels?.customerTags || "Customer tags",
              value: "CUSTOMER_TAGS",
              renderChildren: (isSelected: boolean) =>
                isSelected && <NetTermCustomerTags isTranslationMode={isTranslationMode} currentLanguageData={currentLanguageData} />,
            },
          ]}
          selected={[field.value]}
          onChange={([value]) => {
            field.onChange(value);
            setValue("applyCustomerValue", null);
          }}
          allowMultiple={false}
          disabled={isTranslationMode}
        />
      )}
    />
  );
};

export default NetTermApplyToCustomers;

import React, { useEffect, useState } from "react";
import { generateFormFields } from "../utils/generate-form-fields";
import TextResponse from "./form-elements/TextResponse";
import Paragraph from "./form-elements/Paragraph";
import MultipleChoice from "./form-elements/MultipleChoice";
import Checkbox from "./form-elements/Checkbox";
import Dropdown from "./form-elements/Dropdown";
import TermsAndConditions from "./form-elements/TermsAndConditions";
import FileUpload from "./form-elements/FileUpload";
import NetTermShippingMethod from "./NetTermShippingMethod";
import type { FormFieldConfig } from "../utils/generate-form-fields";
import { getCountries, getCountry } from "../constant";
import type { SaveAsType } from "../types/form";
import { getTranslatedText } from "../utils/translation";

interface NetTermShippingAddressProps {
  formFields: FormFieldConfig[];
  formData: Record<string, string>;
  errors: Record<string, string>;
  onInputChange: (field: string, value: string | boolean | string[]) => void;
  onFileChange: (fieldName: string, files: File[]) => void;
  shippingMethod?: boolean;
  onEdit?: () => void;
  selectedShippingMethod?: string;
  onShippingMethodChange?: (method: string) => void;
  shippingRates: any[];
  moneyFormat: string;
}

const NetTermShippingAddress: React.FC<NetTermShippingAddressProps> = ({
  formFields,
  formData,
  errors,
  onInputChange,
  shippingRates,
  onFileChange,
  shippingMethod = false,
  onEdit,
  selectedShippingMethod,
  onShippingMethodChange,
  moneyFormat,
}) => {
  const [localFormFields] = useState<FormFieldConfig[]>(formFields);
  const [currentStates, setCurrentStates] = useState<
    {
      value: string;
      label: string;
    }[]
  >(
    getCountries()
      .find((country) => country.code === formData.country)
      ?.zones.map((zone) => ({
        value: zone.code,
        label: zone.name,
      })) || [],
  );
  const [countryFieldId, setCountryFieldId] = useState<string>("");
  const [stateFieldId, setStateFieldId] = useState<string>("");

  useEffect(() => {
    const countryField = formFields.find(
      (field) =>
        field?.type === "textResponse" &&
        field?.saveAs === ("COUNTRY" as SaveAsType),
    );
    setCountryFieldId(countryField?.id || "");
    const stateField = formFields.find(
      (field) =>
        field?.type === "textResponse" &&
        field?.saveAs === ("STATE" as SaveAsType),
    );
    setStateFieldId(stateField?.id || "");
  }, []);

  useEffect(() => {
    const country = getCountry(formData[countryFieldId]);

    if (country && country.zones && country.zones.length > 0) {
      setCurrentStates(
        country.zones.map((zone) => ({
          value: zone.code,
          label: zone.name,
        })),
      );
      onInputChange(stateFieldId, country.zones[0].code);
    } else {
      setCurrentStates([]);
      onInputChange(stateFieldId, "");
    }
  }, [formData[countryFieldId]]);

  if (shippingMethod) {
    return (
      <NetTermShippingMethod
        formFields={formFields}
        formData={formData}
        onEdit={onEdit}
        shippingRates={shippingRates}
        moneyFormat={moneyFormat}
        selectedShippingMethod={selectedShippingMethod}
        onShippingMethodChange={onShippingMethodChange}
      />
    );
  }

  const getFieldKey = (field: FormFieldConfig) => {
    // Use field.id as the key - it's always unique and reliable
    // This matches the logic in validate.ts where dataKey = field.id
    return field.id;
  };

  return (
    <div className="sb2b__netterm-shipping-address w2-flex w2-flex-col w2-gap-[8px]">
      <p className="sb2b__netterm-shipping-address-title w2-text-[15px] w2-font-[550] w2-text-[#303030]">
        {getTranslatedText('shippingAddress', 'Shipping address')}
      </p>

      <div className="sb2b__netterm-shipping-address-fields w2-flex w2-flex-wrap w2-gap-[16px]">
        {generateFormFields(formData, localFormFields, currentStates).map(
          (field: FormFieldConfig, index) => {
            const fieldKey = getFieldKey(field);


            if (field.type === "textResponse") {
              return (
                <TextResponse
                  key={index}
                  id={field.id}
                  label={field.label}
                  saveAs={field.saveAs}
                  isRequired={field.isRequired}
                  columnWidth={field.columnWidth}
                  placeholder={field.placeholder || ""}
                  errorMessage={errors[field.id]}
                  isHideLabel={field.isHideLabel}
                  description={field.description || ""}
                  value={formData[fieldKey] || ""}
                  onChange={(value) => onInputChange(fieldKey, value)}
                />
              );
            } else if (field.type === "paragraph") {
              return (
                <Paragraph
                  key={index}
                  id={field.id}
                  label={field.label}
                  saveAs={field.saveAs}
                  multiline={field.multiline || 3}
                  isRequired={field.isRequired}
                  columnWidth={field.columnWidth}
                  errorMessage={errors[field.id]}
                  description={field.description || ""}
                  isHideLabel={field.isHideLabel}
                  placeholder={field.placeholder || ""}
                  value={(formData[fieldKey] as string) || ""}
                  onChange={(value) => onInputChange(fieldKey, value)}
                />
              );
            } else if (field.type === "multipleChoice") {
              return (
                <MultipleChoice
                  key={index}
                  id={field.id}
                  label={field.label}
                  isRequired={field.isRequired}
                  columnWidth={field.columnWidth}
                  description={field.description || ""}
                  options={
                    field.options?.map((opt) => ({
                      value: opt.value,
                      label: opt.value,
                    })) || []
                  }
                  selectedValue={(formData[fieldKey] as string) || ""}
                  onChange={(value) => onInputChange(fieldKey, value)}
                  errorMessage={errors[field.id]}
                />
              );
            } else if (field.type === "dropdown") {
              if (
                "saveAs" in field &&
                field.saveAs === "STATE" &&
                currentStates.length === 0
              ) {
                return <></>;
              }
              return (
                <Dropdown
                  key={index}
                  id={field.id}
                  label={field.label}
                  isRequired={field.isRequired}
                  columnWidth={field.columnWidth}
                  options={
                    field.options?.map((opt) => ({
                      value: opt.value,
                      label:field.saveAs === "STATE"  || field.saveAs === "COUNTRY" ? opt?.label : opt.value,
                    })) || []
                  }
                  selectedValue={(formData[fieldKey] as string) || ""}
                  onChange={(value) => onInputChange(fieldKey, value)}
                  errorMessage={errors[field.id]}
                  description={field.description || ""}
                  saveAs={field?.saveAs || ""}
                />
              );
            } else if (field.type === "checkbox") {
              return (
                <div
                  key={index}
                  className="sb2b__netterm-checkbox-container w2-w-full"
                >
                  <Checkbox
                    id={field.id}
                    label={field.label}
                    options={
                      field.options?.map((opt) => ({
                        value: opt.value,
                        label: opt.value,
                      })) || []
                    }
                    isRequired={field.isRequired}
                    columnWidth={field.columnWidth}
                    description={field.description || ""}
                    errorMessage={errors[field.id]}
                    checked={(formData[fieldKey] as unknown as string[]) || []}
                    onChange={(checked) => onInputChange(fieldKey, checked)}
                  />
                </div>
              );
            } else if (field.type === "termsAndConditions") {
              return (
                <TermsAndConditions
                  key={index}
                  id={field.id}
                  label={field.label}
                  isRequired={field.isRequired}
                  columnWidth={field.columnWidth}
                  errorMessage={errors[field.id]}
                  isCheckedByDefault={field.isCheckedByDefault}
                  checked={
                    Boolean(formData[fieldKey]) || field.isCheckedByDefault
                  }
                  onChange={(checked) => onInputChange(fieldKey, checked)}
                />
              );
            } else if (field.type === "fileUpload") {
              return (
                <FileUpload
                  key={index}
                  id={field.id}
                  label={field.label}
                  isRequired={field.isRequired}
                  columnWidth={field.columnWidth}
                  description={field.description || ""}
                  errorMessage={errors[field.id]}
                  isHideLabel={field.isHideLabel}
                  isAllowMultiple={field.isAllowMultiple}
                  accept="*/*"
                  files={(formData[fieldKey] as unknown as File[]) || []}
                  onChange={(files) => onFileChange(fieldKey, files)}
                />
              );
            }
            return null;
          },
        )}
      </div>
    </div>
  );
};

export default NetTermShippingAddress;

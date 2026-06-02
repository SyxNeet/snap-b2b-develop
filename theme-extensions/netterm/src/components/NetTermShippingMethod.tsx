import React from "react";
import type { FormFieldConfig } from "../utils/generate-form-fields";
import type { SaveAsType } from "../types/form";
import { getCountry } from "../constant";
import { formatMoney } from "../utils/format-money";
import { getTranslatedText } from "../utils/translation";

interface NetTermShippingMethodProps {
  formFields: FormFieldConfig[];
  formData: Record<string, any>;
  onEdit?: () => void;
  selectedShippingMethod?: string;
  onShippingMethodChange?: (method: string) => void;
  shippingRates: any[];
  moneyFormat: string;
}

const NetTermShippingMethod: React.FC<NetTermShippingMethodProps> = ({
  formFields,
  formData,
  onEdit,
  selectedShippingMethod = "standard",
  onShippingMethodChange,
  shippingRates,
  moneyFormat,
}) => {
  const firstNameField = formFields.find(
    (field) => field?.type === "textResponse" && field?.saveAs === "FIRST_NAME",
  );
  const lastNameField = formFields.find(
    (field) => field?.type === "textResponse" && field?.saveAs === "LAST_NAME",
  );
  const addressField = formFields.find(
    (field) => field?.type === "textResponse" && field?.saveAs === "ADDRESS",
  );
  const cityField = formFields.find(
    (field) => field?.type === "textResponse" && field?.saveAs === "CITY",
  );

  const countryField = formFields.find(
    (field) =>
      field?.type === "textResponse" &&
      field?.saveAs === ("COUNTRY" as SaveAsType),
  );
  const stateField = formFields.find(
    (field) =>
      field?.type === "textResponse" &&
      field?.saveAs === ("STATE" as SaveAsType),
  );
  const currentCountry = getCountry(formData?.[countryField?.id]);
  const currentState = currentCountry?.zones.find(
    (zone) => zone.code === formData?.[stateField?.id],
  );

  return (
    <div className="sb2b__netterm-shipping-method w2-flex w2-flex-col w2-gap-[16px]">
      {/* Shipping Address Section */}
      <div className="sb2b__netterm-shipping-address-header w2-flex w2-items-center w2-justify-between">
        <p className="sb2b__netterm-shipping-address-title w2-text-[15px] w2-font-[550] w2-text-[#303030]">
          {getTranslatedText('shippingAddress', 'Shipping address')}
        </p>
        <button
          onClick={onEdit}
          className="sb2b__netterm-edit-button w2-text-[14px] w2-font-medium w2-text-[#3b82f6] hover:w2-text-[#2563eb] w2-transition-colors"
        >
          {getTranslatedText('edit', 'Edit')}
        </button>
      </div>

      <div className="sb2b__netterm-shipping-address-display w2-bg-[#f9fafb] w2-p-[16px] w2-rounded-[8px] w2-border w2-border-[#e5e7eb]">
        <span className="sb2b__netterm-shipping-address-text w2-text-[14px] w2-text-[#303030]">
          {`${formData?.[firstNameField?.id] ? formData?.[firstNameField?.id] + " " : ""}${formData?.[lastNameField?.id] ? formData?.[lastNameField?.id] + ", " : ""}
          ${formData?.[addressField?.id] ? formData?.[addressField?.id] + ", " : ""}${formData?.[cityField?.id] ? formData?.[cityField?.id] + ", " : ""}
          ${currentState ? currentState.name + ", " : ""}${currentCountry ? currentCountry.name : ""}`}
        </span>
      </div>

      {/* Shipping Method Section */}
      <div className="sb2b__netterm-shipping-method-header w2-flex w2-items-center w2-justify-between">
        <p className="sb2b__netterm-shipping-method-title w2-text-[15px] w2-font-[550] w2-text-[#303030]">
          {getTranslatedText('shippingMethod', 'Shipping method')}
        </p>
      </div>

      <div className="sb2b__netterm-shipping-methods-list w2-flex w2-flex-col w2-gap-[6px] w2-bg-[#f9fafb] w2-p-[12px] w2-rounded-[8px] w2-border w2-border-[#e5e7eb]">
        {shippingRates.map((method) => (
          <div
            key={method.id}
            className="sb2b__netterm-shipping-method-item w2-flex w2-flex-wrap w2-items-center w2-justify-between w2-gap-[8px]"
          >
            <label className="sb2b__netterm-shipping-method-label w2-flex w2-flex-nowrap w2-items-center w2-gap-[8px] w2-cursor-pointer">
              <input
                type="radio"
                name="shippingMethod"
                value={method.code}
                checked={selectedShippingMethod === method.code}
                onChange={(e) => onShippingMethodChange?.(e.target.value)}
                className="sb2b__netterm-shipping-method-radio w2-flex w2-items-center w2-justify-center w2-flex-shrink-0 w2-relative !w2-h-[16px] !w2-w-[16px] focus-visible:!w2-outline-none w2-border-[1px] w2-border-solid w2-border-[#8f8f8f] w2-appearance-none w2-rounded-full checked:w2-bg-[#303030] checked:w2-border-[#303030] checked:after:w2-content-[''] checked:after:w2-absolute checked:after:w2-h-[8px] checked:after:w2-w-[8px] checked:after:w2-rounded-full checked:after:w2-bg-[#fff] w2-transition-all w2-duration-[200ms] !w2-cursor-pointer"
              />

              <span className="sb2b__netterm-shipping-method-name w2-text-[14px] w2-font-[450] w2-text-[#303030]">
                {method.name}
              </span>
            </label>

            <span className="sb2b__netterm-shipping-method-price w2-text-[14px] w2-font-[550] w2-text-[#303030]">
              {formatMoney(parseFloat(method.price), moneyFormat)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NetTermShippingMethod;

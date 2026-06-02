import {
  REGIONS,
  getCountriesForRegion,
  getCountryOnRegionChange,
} from "../utils/taxExemptUtils";

export const TaxExemptionForm = ({
  getTranslatedText,
  selectedRegion,
  selectedCountry,
  vatNumber,
  verifiedData,
  validationError,
  isLoading = false,
  vatExemptRequired = true,
  allowedRegions = null,
  allowedEuCountryCodes = null,
  onRegionChange,
  onCountryChange,
  onVatChange,
  formStyles,
}) => {
  const regions =
    allowedRegions && allowedRegions.length > 0 ? allowedRegions : REGIONS;

  const countries = getCountriesForRegion(
    selectedRegion,
    allowedEuCountryCodes,
  );

  const handleRegionChange = (e) => {
    const region = e.target.value;
    const nextCountries = getCountriesForRegion(region, allowedEuCountryCodes);
    onCountryChange?.(getCountryOnRegionChange(region, nextCountries));
    onRegionChange?.(region);
  };

  const containerStyle = formStyles
    ? {
        backgroundColor: formStyles.backgroundColor,
        borderColor: formStyles.borderColor,
        borderWidth: `${formStyles.borderWidthPx}px`,
        borderRadius: `${formStyles.borderRadiusPx}px`,
        borderStyle: "solid",
      }
    : undefined;

  const displayCountry = countries.some((c) => c.value === selectedCountry)
    ? selectedCountry
    : countries[0]?.value ?? selectedCountry;

  return (
    <div
      className="sb2b__tax-exemption sb2b__tw-p-[16px] sb2b__tw-border sb2b__tw-border-solid sb2b__tw-border-[#E3E3E3] sb2b__tw-rounded-[8px] sb2b__tw-bg-[#F1F1F1] sb2b__tw-flex sb2b__tw-flex-col"
      style={containerStyle}
    >
      <h3
        className="sb2b--heading sb2b__tw-text-[18px] sb2b__tw-font-[600] !sb2b__tw-mb-[4px] sb2b__tw-mt-[4px] sb2b__tw-text-start"
        style={formStyles ? { color: formStyles.titleColor } : undefined}
      >
        {getTranslatedText?.("taxExemption", "Tax Exemption") ||
          "Tax Exemption"}
      </h3>
      <span
        className="sb2b--sub-text sb2b__tw-text-[12px] sb2b__tw-text-[#616161] sb2b__tw-mb-[8px] sb2b__tw-text-start"
        style={formStyles ? { color: formStyles.subtitleColor } : undefined}
      >
        {getTranslatedText?.(
          "taxExemptionSubtitle",
          "(VAT will be deducted at the next step)",
        ) || "(VAT will be deducted at the next step)"}
      </span>

      <div className="sb2b__tax-exemption-fields sb2b__tw-flex sb2b__tw-flex-col sm:sb2b__tw-flex-row sm:sb2b__tw-flex-wrap sb2b__tw-gap-4 sm:sb2b__tw-gap-5 sb2b__tw-mb-[8px] sb2b__tw-items-end">
        <div className="sb2b__tw-grid sb2b__tw-grid-cols-2 sb2b__tw-gap-2 sm:sb2b__tw-gap-5 sb2b__tw-w-full sm:sb2b__tw-contents">
          <div className="sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-gap-[4px] sm:sb2b__tw-flex-1">
            <select
              className="sb2b__tw-px-[12px] sb2b__tw-py-[8px] sb2b__tw-border sb2b__tw-border-solid sb2b__tw-border-[#C2C2C2] sb2b__tw-rounded-[8px] sb2b__tw-bg-white sb2b__tw-text-[14px] sb2b__tw-font-[450] sb2b__tw-text-[#323232] sb2b__tw-outline-none"
              value={selectedRegion}
              onChange={handleRegionChange}
            >
              {regions.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-gap-[4px] sm:sb2b__tw-flex-1">
            <select
              className="sb2b__tw-px-[12px] sb2b__tw-py-[8px] sb2b__tw-border sb2b__tw-border-solid sb2b__tw-border-[#C2C2C2] sb2b__tw-rounded-[8px] sb2b__tw-bg-white sb2b__tw-text-[14px] sb2b__tw-font-[450] sb2b__tw-text-[#323232] sb2b__tw-outline-none"
              value={displayCountry}
              onChange={(e) => onCountryChange?.(e.target.value)}
            >
              {countries.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-gap-[4px] sb2b__tw-w-full sm:sb2b__tw-flex-1 sb2b__tw-min-w-0">
          <div className="sb2b__tw-relative">
            <input
              type="text"
              className={`sb2b__tw-w-full sb2b__tw-pl-[12px] sb2b__tw-py-[9px] sb2b__tw-border sb2b__tw-border-solid sb2b__tw-rounded-[8px] sb2b__tw-text-[14px] sb2b__tw-font-[450] sb2b__tw-text-[#323232] sb2b__tw-placeholder-gray-400 sb2b__tw-outline-none ${
                verifiedData ? "sb2b__tw-pr-[40px]" : "sb2b__tw-pr-[12px]"
              } ${
                verifiedData
                  ? "sb2b__tw-border-[#4CAF50] sb2b__tw-bg-[#E8F5E9]"
                  : validationError
                    ? "sb2b__tw-border-[#D32F2F] sb2b__tw-bg-[#FFEBEE]"
                    : "sb2b__tw-border-[#C2C2C2] sb2b__tw-bg-white"
              }`}
              placeholder={
                vatExemptRequired
                  ? (getTranslatedText?.(
                      "taxExemptionVatPlaceholder",
                      "Enter VAT Number",
                    ) || "Enter VAT Number")
                  : (getTranslatedText?.(
                      "taxExemptionVatPlaceholderOptional",
                      "Enter VAT Number",
                    ) || "Enter VAT Number")
              }
              value={vatNumber}
              onChange={(e) => onVatChange?.(e.target.value)}
              disabled={isLoading}
            />
            {(verifiedData || validationError) && (
              <span
                className={`sb2b__tw-absolute sb2b__tw-top-1/2 sb2b__tw-right-[10px] sb2b__tw-translate-y-[-50%] sb2b__tw-w-[14px] sb2b__tw-h-[14px] sb2b__tw-rounded-full sb2b__tw-flex sb2b__tw-items-center sb2b__tw-justify-center sb2b__tw-pointer-events-none ${
                  verifiedData
                    ? "sb2b__tw-bg-[#4CAF50]"
                    : "sb2b__tw-bg-[#D32F2F] sb2b__tw-opacity-100"
                }`}
                aria-hidden="true"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill={verifiedData ? "#4CAF50" : "#D32F2F"}
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M5 13l4 4L19 7"
                    stroke="white"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            )}
          </div>
        </div>
      </div>
      {(verifiedData || validationError) && (
        <p
          className={`sb2b__tw-text-[12px] sb2b__tw-mt-[2px] sb2b__tw-text-end  ${
            verifiedData ? "sb2b__tw-text-[#0C5132]" : "sb2b__tw-text-[#D32F2F]"
          }`}
          style={
            formStyles
              ? {
                  color: verifiedData
                    ? formStyles.successColor
                    : formStyles.errorColor,
                }
              : undefined
          }
        >
          {verifiedData
            ? getTranslatedText?.(
                "taxExemptionValidated",
                "Your VAT Number has been validated",
              ) || "Your VAT Number has been validated"
            : validationError}
        </p>
      )}
    </div>
  );
};

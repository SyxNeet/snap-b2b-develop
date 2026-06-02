import { getTaxPrice, isSpecialTaxShop, resolveTaxRate } from "../utils/taxDisplayUtils";
import { shopifyFormatCurrency } from "../utils/formatMoney";


const getTaxTranslatedText = (field, defaultValue) => {
  try {
    const translationData = window.sb2bGlData?.translationData
      ?.b2b_general_translations;

    if (!translationData) {
      return defaultValue;
    }

    const currentLanguage =
      window.sb2bGlData?.currentLanguage || "Default";

    if (
      !translationData.translations ||
      !translationData.translations[currentLanguage]
    ) {
      return defaultValue;
    }

    const languageData = translationData.translations[currentLanguage];

    if (
      !languageData.taxSettings ||
      !Array.isArray(languageData.taxSettings) ||
      languageData.taxSettings.length === 0
    ) {
      return defaultValue;
    }

    const sectionData = languageData.taxSettings[0];
    if (!sectionData || !sectionData[field]) {
      return defaultValue;
    }

    const template = sectionData[field];
    const match = template.match(/<price>\s*(.*?)\s*<tax display type>/);
    const result = match ? match[1] : template;

    return result;
  } catch (error) {
    return defaultValue;
  }
};

export default function TaxPriceDisplay({
  price,
  b2bProduct,
  taxDisplayConfig,
  moneyFormat,
  isOriginalPrice = false,
  showOriginalAbove = false,
  hideOriginal = false,
  hideCurrent = false,
  showPriceAsPrimary = false,
}) {
  if (!taxDisplayConfig || !getTaxPrice(b2bProduct, taxDisplayConfig)) {
    return (
      <>
        {shopifyFormatCurrency(price * 100, moneyFormat)}
      </>
    );
  }

  const taxRateData = taxDisplayConfig?.taxRate;
  const taxSetting = taxDisplayConfig?.taxDisplay;
  const taxDisplay = taxSetting?.taxDisplay || taxSetting;
  const includeTaxInPrice =
    taxSetting?.includeTaxInPrice ?? taxDisplay?.includeTaxInPrice;
  const useIncludedBasePrice = includeTaxInPrice || isSpecialTaxShop();
  const resolvedTaxRate = resolveTaxRate(taxRateData, b2bProduct);
  const priceExcludeTax = useIncludedBasePrice
    ? resolvedTaxRate > 0
      ? price / (1 + resolvedTaxRate)
      : price
    : price;
  const priceIncludeTax = useIncludedBasePrice
    ? price
    : price * (1 + resolvedTaxRate);

  const excludeText = getTaxTranslatedText(
    "priceExcludeTax",
    "exc. {taxType}"
  ).replace("{taxType}", taxDisplay?.taxType || "");
  
  const includeText = getTaxTranslatedText(
    "priceIncludeTax",
    "inc. {taxType}"
  ).replace("{taxType}", taxDisplay?.taxType || "");

  const exclColor = taxDisplay?.exclColor || "#303030";
  const incColor = taxDisplay?.incColor || "#303030";
  const exclFontSize = taxDisplay?.exclFontSize || 14;
  const incFrontSize = taxDisplay?.incFrontSize || 14;

  const BothPrices = () => (
    <div style={{ display: "flex", gap: "3px", alignItems: "center", flexWrap: "wrap", lineHeight: 1 }}>
      <span style={{ color: exclColor, fontSize: `${exclFontSize}px` }}>
        {shopifyFormatCurrency(priceExcludeTax * 100, moneyFormat)} {excludeText}
      </span>
      <span style={{ width: "1px", height: "12px", background: "#303030", margin: "0 2px" }}></span>
      <span style={{ color: incColor, fontSize: `${incFrontSize}px` }}>
        {shopifyFormatCurrency(priceIncludeTax * 100, moneyFormat)} {includeText}
      </span>
    </div>
  );

  const OnlyIncludeTax = () => (
    <div style={{ display: "flex", gap: "3px", alignItems: "center", flexWrap: "wrap", lineHeight: 1 }}>
      <span style={{ color: incColor, fontSize: `${incFrontSize}px` }}>
         {shopifyFormatCurrency(priceIncludeTax * 100, moneyFormat)} {includeText}
      </span>
    </div>
  );

  const OnlyExcludeTax = () => (
    <div style={{ display: "flex", gap: "3px", alignItems: "center", flexWrap: "wrap", lineHeight: 1 }}>
      <span style={{ color: exclColor, fontSize: `${exclFontSize}px` }}>
         {shopifyFormatCurrency(priceExcludeTax * 100, moneyFormat)} {excludeText}
      </span>
    </div>
  );

  if (showPriceAsPrimary) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
        <span>{shopifyFormatCurrency(price * 100, moneyFormat)}</span>
        {taxDisplay?.type === "only_include_tax" && <OnlyIncludeTax />}
        {taxDisplay?.type === "only_exclude_tax" && <OnlyExcludeTax />}
        {taxDisplay?.type === "both_prices" && <BothPrices />}
        {!taxDisplay?.type && <BothPrices />}
      </div>
    );
  }

  if (hideCurrent) {
    return (
      <span
        className={
          isOriginalPrice
            ? "sb2b__tw-line-through"
            : "sb2b__tw-text-[#8A8A8A] sb2b__tw-text-[12px] sb2b__tw-line-through"
        }
      >
        {shopifyFormatCurrency(price * 100, moneyFormat)}
      </span>
    );
  }

  return (
    <>
      {!hideOriginal && (isOriginalPrice || showOriginalAbove) && (
        <span
          className={
            isOriginalPrice
              ? "sb2b__tw-line-through"
              : "sb2b__tw-text-[#8A8A8A] sb2b__tw-text-[12px] sb2b__tw-line-through"
          }
        >
          {shopifyFormatCurrency(price * 100, moneyFormat)}
        </span>
      )}
      {taxDisplay?.type === "only_include_tax" && <OnlyIncludeTax />}
      {taxDisplay?.type === "only_exclude_tax" && <OnlyExcludeTax />}
      {taxDisplay?.type === "both_prices" && <BothPrices />}
      {!taxDisplay?.type && <BothPrices />}
    </>
  );
}

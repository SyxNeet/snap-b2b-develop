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

export default function CartTotalTaxDisplay({
  priceExcludeTax,
  priceIncludeTax,
  taxDisplayConfig,
  moneyFormat,
}) {
  const taxSetting = taxDisplayConfig?.taxDisplay;
  const taxDisplay = taxSetting?.taxDisplay || taxSetting;

  if (!taxDisplayConfig || !taxDisplayConfig.displayTax) {
    return (
      <>
        {shopifyFormatCurrency(priceIncludeTax * 100, moneyFormat)}
      </>
    );
  }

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

  return (
    <>
      {taxDisplay?.type === "only_include_tax" && <OnlyIncludeTax />}
      {taxDisplay?.type === "only_exclude_tax" && <OnlyExcludeTax />}
      {taxDisplay?.type === "both_prices" && <BothPrices />}
      {!taxDisplay?.type && <BothPrices />}
    </>
  );
}

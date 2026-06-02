/**
 * Tax exemption form: translations, regions, countries, and rule-based allowed lists.
 * Mirrors cart-tax-exemption/src/utils/utils.js for consistent behavior while keeping
 * quick-order-form translations separate from tax-exempt translations.
 */

export const getTaxExemptTranslatedText = (field, defaultValue) => {
  try {
    const data = window.sb2bGlData?.translationData?.b2b_general_translations;
    const lang = window.sb2bGlData?.currentLanguage || "Default";
    const t = data?.translations?.[lang] || data?.translations?.Default;
    const section = t?.taxSettings?.[0];
    return section?.[field] || defaultValue;
  } catch {
    return defaultValue;
  }
};

export const REGIONS = [
  { value: "EU", label: "EU" },
  { value: "GB", label: "UK" },
  { value: "AU", label: "Australia" },
  { value: "IN", label: "India" },
  { value: "US", label: "US" },
];

export const EU_COUNTRIES = [
  { value: "AT", label: "Austria" },
  { value: "BE", label: "Belgium" },
  { value: "BG", label: "Bulgaria" },
  { value: "HR", label: "Croatia" },
  { value: "CY", label: "Cyprus" },
  { value: "CZ", label: "Czech Republic" },
  { value: "DK", label: "Denmark" },
  { value: "EE", label: "Estonia" },
  { value: "FI", label: "Finland" },
  { value: "FR", label: "France" },
  { value: "DE", label: "Germany" },
  { value: "GR", label: "Greece" },
  { value: "HU", label: "Hungary" },
  { value: "IE", label: "Ireland" },
  { value: "IT", label: "Italy" },
  { value: "LV", label: "Latvia" },
  { value: "LT", label: "Lithuania" },
  { value: "LU", label: "Luxembourg" },
  { value: "MT", label: "Malta" },
  { value: "NL", label: "Netherlands" },
  { value: "PL", label: "Poland" },
  { value: "PT", label: "Portugal" },
  { value: "RO", label: "Romania" },
  { value: "SK", label: "Slovakia" },
  { value: "SI", label: "Slovenia" },
  { value: "ES", label: "Spain" },
  { value: "SE", label: "Sweden" },
  { value: "XI", label: "Northern Ireland" },
];

export const SINGLE_COUNTRY_REGIONS = {
  GB: [{ value: "GB", label: "United Kingdom" }],
  AU: [{ value: "AU", label: "Australia" }],
  IN: [{ value: "IN", label: "India" }],
  US: [{ value: "US", label: "United States" }],
};

export const VAT_API_TO_REGION = {
  eu_vat: { region: "EU", defaultCountry: "AT" },
  uk_vat: { region: "GB", defaultCountry: "GB" },
  abn_vat: { region: "AU", defaultCountry: "AU" },
  india_gst: { region: "IN", defaultCountry: "IN" },
  us_ein: { region: "US", defaultCountry: "US" },
};

export const REGION_LABELS = {
  EU: "EU",
  GB: "UK",
  AU: "Australia",
  IN: "India",
  US: "US",
};

/**
 * From rule config (vatApis, euCountries) build allowed regions and EU country codes.
 */
export function getAllowedRegionsAndEuCountries(config) {
  const vatApis = config?.vatApis ?? [];
  const euCountries = config?.euCountries ?? [];

  const regions = [];
  const euCountryCodes = euCountries.length > 0 ? euCountries : null;

  if (vatApis.length === 0) {
    return { regions: null, euCountryCodes: null };
  }

  const seen = new Set();
  for (const api of vatApis) {
    const r = VAT_API_TO_REGION[api];
    if (r && !seen.has(r.region)) {
      seen.add(r.region);
      regions.push(r);
    }
  }

  return {
    regions: regions.length ? regions : null,
    euCountryCodes,
  };
}

/**
 * Default region and country from first allowed (from config).
 */
export function getDefaultRegionAndCountry(allowedRegions, euCountryCodes) {
  const first = allowedRegions?.[0];
  if (!first) return { region: "EU", country: "AT" };
  const country =
    first.region === "EU"
      ? (euCountryCodes && euCountryCodes[0]) || "AT"
      : first.defaultCountry;
  return { region: first.region, country };
}

/**
 * Get countries list for a selected region, optionally filtered by allowed EU country codes.
 */
export function getCountriesForRegion(
  selectedRegion,
  allowedEuCountryCodes = null,
) {
  const euCountriesFiltered =
    selectedRegion === "EU" &&
    Array.isArray(allowedEuCountryCodes) &&
    allowedEuCountryCodes.length > 0
      ? EU_COUNTRIES.filter((c) => allowedEuCountryCodes.includes(c.value))
      : EU_COUNTRIES;

  return selectedRegion === "EU"
    ? euCountriesFiltered
    : SINGLE_COUNTRY_REGIONS[selectedRegion] || EU_COUNTRIES;
}

/**
 * Get the country value to set when region changes.
 */
export function getCountryOnRegionChange(region, countries) {
  if (region === "EU") {
    return countries.length ? countries[0]?.value : "AT";
  }
  return SINGLE_COUNTRY_REGIONS[region]?.[0]?.value || region;
}

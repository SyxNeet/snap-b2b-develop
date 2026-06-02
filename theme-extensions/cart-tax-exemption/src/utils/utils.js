// --- Translation ---

export function getTranslatedText(field, defaultValue) {
  try {
    const data = window.sb2bGlData?.translationData?.b2b_general_translations;
    const lang = window.sb2bGlData?.currentLanguage || "Default";
    const t = data?.translations?.[lang] || data?.translations?.Default;
    const section = t?.taxSettings?.[0];
    return section?.[field] || defaultValue;
  } catch {
    return defaultValue;
  }
}

// --- Form constants (regions & countries) ---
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

// --- VAT API & region config ---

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

// --- Rule resolution ---

/**
 * Returns the first tax exempt rule that applies to the current customer.
 * Rules are evaluated by ascending priority (matching metafield ordering).
 */
export function getApplicableRule(settings, customer, customerTags) {
  if (!Array.isArray(settings) || settings.length === 0) return null;
  const tags = Array.isArray(customerTags) ? customerTags : [];
  const customerId = customer?.id ? String(customer.id) : null;

  // Defensive sort by priority in case the array is not already ordered
  const orderedSettings = [...settings].sort((a, b) => {
    const pa =
      typeof a?.priority === "number" ? a.priority : Number.MAX_SAFE_INTEGER;
    const pb =
      typeof b?.priority === "number" ? b.priority : Number.MAX_SAFE_INTEGER;
    return pa - pb;
  });

  for (const rule of orderedSettings) {
    if (rule.status === false) continue;

    const apply = rule.applyCustomers ?? {};
    const type = apply.type?.[0];
    const excludeEnabled = apply.excludeEnabled === true;
    const excludeIds = (apply.excludeCustomers ?? [])
      .map((c) => String(c?.id))
      .filter(Boolean);

    if (excludeEnabled && customerId && excludeIds.includes(customerId))
      continue;

    if (type === "all_customers") {
      return rule;
    }
    if (type === "logged_in_customers") {
      if (customerId) return rule;
      continue;
    }
    if (type === "customer_tags") {
      const tagValue = apply.tagValue ?? [];
      if (tagValue.length === 0) return rule;
      const hasTag = tagValue.some((tag) => tags.includes(tag));
      if (hasTag) return rule;
      continue;
    }
    if (type === "specific_customers") {
      const customerValue = apply.customerValue ?? [];
      const ids = customerValue.map((c) => String(c?.id)).filter(Boolean);
      if (customerId && ids.includes(customerId)) return rule;
      continue;
    }

    return rule;
  }
  return null;
}

/**
 * From rule config (vatApis, euCountries) build allowed regions and EU countries for the form.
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

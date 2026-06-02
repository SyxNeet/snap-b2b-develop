// EU member state codes (VIES)
export const EU_COUNTRY_CODES = new Set([
  "AT",
  "BE",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "ES",
  "SE",
]);

export type VerifyVatResult = {
  valid: boolean;
  name?: string;
  address?: string;
  countryIso?: string;
  tin?: string;
  raw?: unknown;
  error?: string;
};

export type VerifyVatInput = {
  countryIso: string;
  tin: string;
};

export const DEFAULT_TIMEOUT_MS = 12_000;

export function timeoutSignal(ms: number): AbortSignal {
  if (typeof AbortSignal?.timeout === "function") {
    return AbortSignal.timeout(ms);
  }
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
}

export function normalizeCountry(countryIso: string): string {
  const u = countryIso?.trim().toUpperCase() || "";
  return u === "UK" ? "GB" : u;
}

export function normalizeTin(tin: string): string {
  return (tin || "").trim().replace(/\s+/g, "");
}

export type ValidateFormatResult =
  | { valid: true }
  | { valid: false; error: string };

/**
 * Validate TIN/VAT format per country before calling external APIs.
 * Returns { valid: true } or { valid: false, error }.
 */
export function validateTinFormat(
  countryIso: string,
  tin: string,
): ValidateFormatResult {
  const country = normalizeCountry(countryIso);
  const raw = normalizeTin(tin);
  if (!country || !raw) {
    return { valid: false, error: "Missing country_iso or tin" };
  }

  if (EU_COUNTRY_CODES.has(country)) {
    return validateEuFormat(country, raw);
  }
  switch (country) {
    case "GB":
      return validateUkFormat(raw);
    case "AU":
      return validateAuFormat(raw);
    case "IN":
      return validateInFormat(raw);
    case "US":
      return validateUsFormat(raw);
    default:
      return { valid: true };
  }
}

// EU: country-specific regex (major countries) + generic length/char fallback
const EU_VAT_PATTERNS: Record<string, RegExp> = {
  AT: /^ATU?\d{8}$/i,
  BE: /^BE0?\d{9}$/,
  BG: /^BG\d{9,10}$/,
  CY: /^CY\d{8}[A-Z]$/i,
  CZ: /^CZ\d{8,10}$/i,
  DE: /^DE\d{9}$/i,
  DK: /^DK\d{8}$/i,
  EE: /^EE\d{9}$/i,
  ES: /^ES[A-Z0-9]\d{7}[A-Z0-9]$/i,
  FI: /^FI\d{8}$/i,
  FR: /^FR[A-HJ-NP-Z0-9]{2}\d{9}$/i,
  GR: /^EL?\d{9}$/i,
  HR: /^HR\d{11}$/i,
  HU: /^HU\d{8}$/i,
  IE: /^IE\d[A-Z0-9]\d{5}[A-Z]$/i,
  IT: /^IT\d{11}$/i,
  LT: /^LT\d{9}(\d{3})?$/i,
  LU: /^LU\d{8}$/i,
  LV: /^LV\d{11}$/i,
  MT: /^MT\d{8}$/i,
  NL: /^NL\d{9}B\d{2}$/i,
  PL: /^PL\d{10}$/i,
  PT: /^PT\d{9}$/i,
  RO: /^RO\d{2,10}$/i,
  SE: /^SE\d{12}$/i,
  SI: /^SI\d{8}$/i,
  SK: /^SK\d{10}$/i,
};

function validateEuFormat(country: string, tin: string): ValidateFormatResult {
  const withPrefix = tin.toUpperCase().startsWith(country)
    ? tin
    : `${country}${tin}`;
  const pattern = EU_VAT_PATTERNS[country];
  if (pattern && !pattern.test(withPrefix)) {
    return { valid: false, error: `Invalid EU VAT format for ${country}` };
  }
  if (!pattern && (withPrefix.length < 8 || withPrefix.length > 15)) {
    return {
      valid: false,
      error: `EU VAT length must be 8–15 characters for ${country}`,
    };
  }
  if (!/^[A-Z]{2}[A-Z0-9]{4,13}$/i.test(withPrefix)) {
    return { valid: false, error: `Invalid EU VAT characters for ${country}` };
  }
  return { valid: true };
}

// UK: 9 digits (optional GB prefix)
function validateUkFormat(tin: string): ValidateFormatResult {
  const digits = tin.replace(/\D/g, "");
  const onlyDigits = digits.length === 9;
  const withGb = /^GB?\d{9}$/i.test(tin.replace(/\s/g, ""));
  if (!onlyDigits && !withGb) {
    return {
      valid: false,
      error: "UK VAT must be 9 digits (with optional GB prefix)",
    };
  }
  if (digits.length !== 9) {
    return { valid: false, error: "UK VAT must be 9 digits" };
  }
  return { valid: true };
}

// AU: ABN 11 digits
function validateAuFormat(tin: string): ValidateFormatResult {
  const digits = tin.replace(/\D/g, "");
  if (digits.length !== 11) {
    return { valid: false, error: "Australian ABN must be 11 digits" };
  }
  return { valid: true };
}

// IN: GSTIN 15 chars – state(2) + PAN(5 letters + 4 digits + 1 letter) + entity(1) + Z + check(1)
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i;

function validateInFormat(tin: string): ValidateFormatResult {
  const normalized = tin.toUpperCase().replace(/\s/g, "");
  if (normalized.length !== 15) {
    return { valid: false, error: "Indian GSTIN must be 15 characters" };
  }
  if (!GSTIN_REGEX.test(normalized)) {
    return {
      valid: false,
      error: "Invalid Indian GSTIN format (e.g. 27AABCU9603R1ZN)",
    };
  }
  return { valid: true };
}

// US: EIN 9 digits (XX-XXXXXXX or plain)
function validateUsFormat(tin: string): ValidateFormatResult {
  const digits = tin.replace(/\D/g, "");
  if (digits.length !== 9) {
    return { valid: false, error: "US EIN must be 9 digits" };
  }
  return { valid: true };
}

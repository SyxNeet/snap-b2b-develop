import {
  DEFAULT_TIMEOUT_MS,
  EU_COUNTRY_CODES,
  normalizeCountry,
  normalizeTin,
  timeoutSignal,
  validateTinFormat,
  VerifyVatInput,
  VerifyVatResult,
} from "~/utils/valicate-format";
import prisma from "./db.server";

/**
 * Get canonical cache key (countryIso, vatNumber) for lookup and storage.
 * Must match the format returned in VerifyVatResult.tin from each verifier.
 */
function getCacheKey(
  countryIso: string,
  tin: string,
): {
  countryIso: string;
  vatNumber: string;
} {
  const c = countryIso.toUpperCase();
  const t = tin.trim();

  if (EU_COUNTRY_CODES.has(c)) {
    const vat = t.startsWith(c) ? t : `${c}${t}`;
    return { countryIso: c, vatNumber: vat };
  }
  if (c === "GB" || c === "UK") {
    const vat = t.replace(/\D/g, "").slice(-9) || t;
    return { countryIso: "GB", vatNumber: vat };
  }
  if (c === "AU") {
    const vat = t.replace(/\D/g, "").slice(0, 11) || t;
    return { countryIso: "AU", vatNumber: vat };
  }
  if (c === "IN") {
    const vat = t.toUpperCase().replace(/\s/g, "");
    return { countryIso: "IN", vatNumber: vat };
  }
  return { countryIso: c, vatNumber: t };
}

/**
 * Single entry point: verify VAT/Tax ID by country.
 * Validates format first, checks cache, then dispatches to EU / UK / AU / IN / US handlers.
 */
export async function verifyVat(
  input: VerifyVatInput,
): Promise<VerifyVatResult> {
  const country = normalizeCountry(input.countryIso);
  const tin = normalizeTin(input.tin);

  if (!country || !tin) {
    return { valid: false, error: "Missing country_iso or tin" };
  }

  const formatCheck = validateTinFormat(country, tin);
  if (!formatCheck.valid) {
    return { valid: false, error: formatCheck.error, countryIso: country, tin };
  }

  // Check cache first
  const cacheKey = getCacheKey(country, tin);

  try {
    const cached = await prisma.vatVerificationCache.findUnique({
      where: {
        vatNumber_countryIso: {
          vatNumber: cacheKey.vatNumber,
          countryIso: cacheKey.countryIso,
        },
      },
    });

    if (cached) {
      const now = new Date();
      const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

      /*
        If invalid and less than 3 days old, return the result
      */
      if (!cached.valid && cached.createdAt >= threeDaysAgo) {
        return {
          valid: false,
          countryIso: cacheKey.countryIso,
          tin: cacheKey.vatNumber,
        };
      }

      /**
       * If valid, return the result
       */
      if (cached.valid) {
        return {
          valid: true,
          countryIso: cacheKey.countryIso,
          tin: cacheKey.vatNumber,
        };
      }
    }
  } catch {
    // If cache fails, proceed with third-party verification
  }

  const signal = timeoutSignal(DEFAULT_TIMEOUT_MS);

  try {
    let result: VerifyVatResult;
    if (EU_COUNTRY_CODES.has(country)) {
      result = await verifyEu(country, tin, signal);
    } else {
      switch (country) {
        case "GB":
        case "UK":
          result = await verifyUk(tin, signal);
          break;
        case "AU":
          result = await verifyAu(tin, signal);
          break;
        case "IN":
          result = await verifyIn(tin, signal);
          break;
        case "US":
          result = await verifyUs(tin, signal);
          break;
        default:
          result = await verifyLookupTax(country, tin, signal);
      }
    }

    // Save to cache (use canonical key from result)
    const resultCountry = result.countryIso ?? country;
    const resultTin = result.tin ?? cacheKey.vatNumber;
    const saveKey = getCacheKey(resultCountry, resultTin);
    try {
      await prisma.vatVerificationCache.upsert({
        where: {
          vatNumber_countryIso: {
            vatNumber: saveKey.vatNumber,
            countryIso: saveKey.countryIso,
          },
        },
        create: {
          vatNumber: saveKey.vatNumber,
          countryIso: saveKey.countryIso,
          valid: result.valid,
        },
        update: {
          valid: result.valid,
        },
      });
    } catch {
      // Ignore cache write errors
    }

    return result;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Verification failed";
    return { valid: false, error: message, countryIso: country, tin };
  }
}

// —— EU: VatComply (free) then VIES REST fallback ——
async function verifyEu(
  countryIso: string,
  vatNumber: string,
  signal?: AbortSignal,
  retryCount = 0,
): Promise<VerifyVatResult> {
  const MAX_RETRY = 4;
  const RETRY_DELAY_MS = 1500;

  const vat = vatNumber.startsWith(countryIso)
    ? vatNumber
    : `${countryIso}${vatNumber}`;

  try {
    const ms = countryIso.toUpperCase();
    const url = `https://ec.europa.eu/taxation_customs/vies/rest-api/ms/${ms}/vat/${vat}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
      },
      signal,
    });

    if (!res.ok) {
      const text = await res.text();
      return {
        valid: false,
        error: text || `VIES returned ${res.status}`,
        countryIso,
        tin: vat,
      };
    }

    const data = (await res.json()) as {
      isValid?: boolean;
      name?: string;
      address?: string;
      userError?: string;
    };

    // ✅ Retry nếu bị giới hạn concurrent request
    if (data?.userError === "MS_MAX_CONCURRENT_REQ") {
      if (retryCount < MAX_RETRY) {
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(resolve, RETRY_DELAY_MS);

          if (signal) {
            signal.addEventListener("abort", () => {
              clearTimeout(timeout);
              reject(new Error("Aborted"));
            });
          }
        });

        return verifyEu(countryIso, vatNumber, signal, retryCount + 1);
      }

      // return {
      //   valid: false,
      //   error: "VIES concurrency limit reached after retries",
      //   countryIso,
      //   tin: vat,
      //   raw: data,
      // };
    }
    if (data?.userError === "VALID") {
      return {
        valid: Boolean(data?.isValid),
        name: data?.name,
        address: data?.address,
        countryIso,
        tin: vat,
        raw: data,
      };
    }
  } catch (e) {
    // const message = e instanceof Error ? e.message : "EU verification failed";
    // return { valid: false, error: message, countryIso, tin: vat };
  }

  return verifyLookupTax(countryIso, vat, signal);
}

// —— UK: HMRC (if credentials) else LookupTax demo ——
async function verifyUk(
  tin: string,
  signal?: AbortSignal,
): Promise<VerifyVatResult> {
  const clientId = process.env.HMRC_CLIENT_ID || "cmbsuNtgCIEthRyZ61PPTK3WGZGH";
  const clientSecret =
    process.env.HMRC_CLIENT_SECRET || "83b61e58-7325-4901-9b6a-87155675408d";
  const useTest = process.env.HMRC_DEVELOPMENT_MODE === "true" || true;

  if (clientId && clientSecret) {
    try {
      const token = await getHmrcToken(clientId, clientSecret, useTest, signal);
      const base = useTest
        ? "https://test-api.service.hmrc.gov.uk"
        : "https://api.service.hmrc.gov.uk";
      const vatDigits = tin.replace(/\D/g, "").slice(-9) || tin;
      const res = await fetch(
        `${base}/organisations/vat/check-vat-number/lookup/${vatDigits}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.hmrc.2.0+json",
          },
          signal,
        },
      );
      if (res.ok) {
        const data = (await res.json()) as {
          target?: { name?: string; address?: string };
        };

        const t = data?.target;
        return {
          valid: true,
          name: t?.name,
          address:
            typeof t?.address === "object"
              ? formatHmrcAddress(t.address)
              : undefined,
          countryIso: "GB",
          tin,
          raw: data,
        };
      }
      const errText = await res.text();
      return {
        valid: false,
        error: errText || `HMRC ${res.status}`,
        countryIso: "GB",
        tin,
      };
    } catch (e) {
      // const msg = e instanceof Error ? e.message : "HMRC check failed";
      // return { valid: false, error: msg, countryIso: "GB", tin };
    }
  }

  return verifyLookupTax("GB", tin, signal);
}

function formatHmrcAddress(addr: Record<string, string>): string {
  const parts = [
    addr.line1,
    addr.line2,
    addr.postCode,
    addr.countryCode,
  ].filter(Boolean);
  return parts.join(", ");
}

async function getHmrcToken(
  clientId: string,
  clientSecret: string,
  useTest: boolean,
  signal?: AbortSignal,
): Promise<string> {
  const url = useTest
    ? "https://test-api.service.hmrc.gov.uk/oauth/token"
    : "https://api.service.hmrc.gov.uk/oauth/token";
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    }),
    signal,
  });
  if (!res.ok) throw new Error(`HMRC token failed: ${res.status}`);
  const data = (await res.json()) as { access_token?: string };
  if (!data?.access_token) throw new Error("No HMRC access_token");
  return data.access_token;
}

// —— AU: ABR (official, free with GUID) ——
async function verifyAu(
  tin: string,
  signal?: AbortSignal,
): Promise<VerifyVatResult> {
  const guid = process.env.ABR_GUID || "00101706-8e0b-412a-b78e-a7093205ca58";
  const abn = tin.replace(/\D/g, "").slice(0, 11) || tin;
  const url = `https://abr.business.gov.au/json/AbnDetails.aspx?abn=${abn}&guid=${guid}`;

  try {
    const res = await fetch(url, { signal });
    if (!res.ok) {
      return {
        valid: false,
        error: `ABR returned ${res.status}`,
        countryIso: "AU",
        tin,
      };
    }
    const text = await res.text();
    // JSONP response: callback({...}) or empty
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const data = jsonMatch
      ? (JSON.parse(jsonMatch[0]) as Record<string, unknown>)
      : null;
    const message = data?.Message as string[] | undefined;
    const isError = Array.isArray(message) && message.length > 0;
    const valid = !!data && !isError;
    return {
      valid,
      name: valid ? (data?.EntityName as string) : undefined,
      address: valid ? (data?.BusinessAddress as string) : undefined,
      countryIso: "AU",
      tin: abn,
      raw: data,
      error: isError ? message.join(" ") : undefined,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "ABR check failed";
    return { valid: false, error: msg, countryIso: "AU", tin };
  }
}

// —— IN: chain LookupTax → bulkpe → Razorpay → ClearTax → SignalX (unofficial APIs) ——
async function verifyIn(
  tin: string,
  signal?: AbortSignal,
): Promise<VerifyVatResult> {
  const gstin = tin.toUpperCase().replace(/\s/g, "");
  const providers: Array<() => Promise<VerifyVatResult>> = [
    () => verifyLookupTax("IN", gstin, signal),
    () => verifyInBulkpe(gstin, signal),
    () => verifyInRazorpay(gstin, signal),
    () => verifyInClearTax(gstin, signal),
    () => verifyInSignalX(gstin, signal),
  ];

  let lastResult: VerifyVatResult = {
    valid: false,
    error: "All IN GST providers failed",
    countryIso: "IN",
    tin: gstin,
  };

  for (const tryProvider of providers) {
    try {
      const result = await tryProvider();
      if (result.valid) return result;
      lastResult = result;
    } catch {
      // continue to next provider
    }
  }

  return lastResult;
}

// TODO: Implement Bulkpe API
async function verifyInBulkpe(
  gstin: string,
  signal?: AbortSignal,
): Promise<VerifyVatResult> {
  const res = await fetch("https://api.bulkpe.in/api/checkGST", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gstIn: gstin }),
    signal,
  });
  if (!res.ok) {
    return {
      valid: false,
      error: `bulkpe ${res.status}`,
      countryIso: "IN",
      tin: gstin,
    };
  }
  const data = (await res.json()) as {
    valid?: boolean;
    data?: { legalName?: string };
  };
  const valid = Boolean(data?.valid ?? data?.data);
  return {
    valid,
    name: data?.data?.legalName,
    countryIso: "IN",
    tin: gstin,
    raw: data,
  };
}

// TODO: Implement Razorpay API
async function verifyInRazorpay(
  gstin: string,
  signal?: AbortSignal,
): Promise<VerifyVatResult> {
  const res = await fetch(
    `https://razorpay.com/api/gstin/${encodeURIComponent(gstin)}`,
    { signal, headers: { Accept: "application/json" } },
  );
  if (!res.ok) {
    return {
      valid: false,
      error: `Razorpay ${res.status}`,
      countryIso: "IN",
      tin: gstin,
    };
  }
  const data = (await res.json()) as { legal_name?: string; valid?: boolean };
  const valid = Boolean(data?.valid ?? data?.legal_name);
  return {
    valid,
    name: data?.legal_name,
    countryIso: "IN",
    tin: gstin,
    raw: data,
  };
}

// TODO: Implement ClearTax API
async function verifyInClearTax(
  gstin: string,
  signal?: AbortSignal,
): Promise<VerifyVatResult> {
  const res = await fetch(
    `https://cleartax.in/f/compliance-report/${encodeURIComponent(gstin)}`,
    { signal, headers: { Accept: "application/json" } },
  );
  if (!res.ok) {
    return {
      valid: false,
      error: `ClearTax ${res.status}`,
      countryIso: "IN",
      tin: gstin,
    };
  }
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return {
      valid: false,
      error: "ClearTax returned non-JSON",
      countryIso: "IN",
      tin: gstin,
    };
  }
  const data = (await res.json()) as {
    legal_name?: string;
    valid?: boolean;
    status?: string;
  };
  const valid = Boolean(
    data?.valid ?? data?.legal_name ?? data?.status === "Active",
  );
  return {
    valid,
    name: data?.legal_name,
    countryIso: "IN",
    tin: gstin,
    raw: data,
  };
}

// TODO: Implement SignalX API
async function verifyInSignalX(
  gstin: string,
  signal?: AbortSignal,
): Promise<VerifyVatResult> {
  const res = await fetch(
    `https://tools.signalx.ai/apps/gst-verification/gstin-overview/${encodeURIComponent(gstin)}`,
    { signal, headers: { Accept: "application/json" } },
  );
  if (!res.ok) {
    return {
      valid: false,
      error: `SignalX ${res.status}`,
      countryIso: "IN",
      tin: gstin,
    };
  }
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return {
      valid: false,
      error: "SignalX returned non-JSON",
      countryIso: "IN",
      tin: gstin,
    };
  }
  const data = (await res.json()) as {
    legalName?: string;
    valid?: boolean;
    status?: string;
  };
  const valid = Boolean(
    data?.valid ?? data?.legalName ?? data?.status === "Active",
  );
  return {
    valid,
    name: data?.legalName,
    countryIso: "IN",
    tin: gstin,
    raw: data,
  };
}

// —— US: LookupTax demo only (no free official API) ——
async function verifyUs(
  tin: string,
  signal?: AbortSignal,
): Promise<VerifyVatResult> {
  return verifyLookupTax("US", tin, signal);
}

// —— LookupTax demo (unofficial, multiple countries) ——
async function verifyLookupTax(
  countryIso: string,
  tin: string,
  signal?: AbortSignal,
): Promise<VerifyVatResult> {
  const url = `https://demo.lookuptax.com/validate?country_iso=${encodeURIComponent(countryIso)}&tin=${encodeURIComponent(tin)}`;
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) {
      return {
        valid: false,
        error: `LookupTax returned ${res.status}`,
        countryIso,
        tin,
      };
    }
    const data = (await res.json()) as {
      entity: {
        name?: string;
        address?: string;
      };
      validation: {
        source: {
          isValid: boolean;
        };
      };
    };
    return {
      valid: Boolean(data?.validation?.source?.isValid),
      name: data?.entity?.name,
      address: data?.entity?.address,
      countryIso,
      tin,
      raw: data,
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : "LookupTax request failed";
    return { valid: false, error: message, countryIso, tin };
  }
}

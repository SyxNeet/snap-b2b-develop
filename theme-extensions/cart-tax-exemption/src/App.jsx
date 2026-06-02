import { useState, useRef, useMemo } from "react";
import { TaxExemptionForm } from "./components/TaxExemptionForm";
import {
  getTranslatedText,
  REGION_LABELS,
  getApplicableRule,
  getAllowedRegionsAndEuCountries,
  getDefaultRegionAndCountry,
} from "./utils/utils";
import {
  verifyVat,
  applyTaxExemption,
  setCartVatAttributes,
} from "./utils/apiProxy";

export function CartTaxExemptionApp({
  originalButtonClassName,
  originalButtonText,
  checkoutUrl,
}) {
  const glData = typeof window !== "undefined" ? window.sb2bGlData : {};
  const rawTaxExemptSettings = glData?.taxExemptSettings;
  let taxExemptSettings = [];
  let taxExemptGlobalConfig = null;

  if (Array.isArray(rawTaxExemptSettings)) {
    taxExemptSettings = rawTaxExemptSettings;
  } else if (rawTaxExemptSettings && typeof rawTaxExemptSettings === "object") {
    if (Array.isArray(rawTaxExemptSettings.rules)) {
      taxExemptSettings = rawTaxExemptSettings.rules;
    }
    if (
      rawTaxExemptSettings.global &&
      typeof rawTaxExemptSettings.global === "object"
    ) {
      taxExemptGlobalConfig = rawTaxExemptSettings.global;
    }
  }
  const defaultFormStyles = {
    enabled: true,
    errorColor: "#D32F2F",
    successColor: "#0C5132",
    titleColor: "#323232",
    subtitleColor: "#616161",
    backgroundColor: "#F1F1F1",
    borderColor: "#C2C2C2",
    borderRadiusPx: 10,
    borderWidthPx: 0,
  };
  const mergedFormStyles = {
    ...defaultFormStyles,
    ...(glData?.taxExemptFormStyles || {}),
  };
  const formStyles =
    typeof mergedFormStyles.enabled === "boolean" &&
    mergedFormStyles.enabled === false
      ? defaultFormStyles
      : mergedFormStyles;
  const customer = glData?.customer ?? null;
  const customerTags = customer?.tags ?? [];

  const applicableRule = useMemo(
    () => getApplicableRule(taxExemptSettings, customer, customerTags),
    [taxExemptSettings, customer, customerTags],
  );

  const { regions: allowedRegionsRaw, euCountryCodes } = useMemo(
    () => getAllowedRegionsAndEuCountries(applicableRule?.config ?? {}),
    [applicableRule?.config],
  );

  const allowedRegions = useMemo(() => {
    if (!allowedRegionsRaw || allowedRegionsRaw.length === 0) return null;
    return allowedRegionsRaw.map((r) => ({
      value: r.region,
      label: REGION_LABELS[r.region] || r.region,
    }));
  }, [allowedRegionsRaw]);

  const defaultRegionCountry = useMemo(
    () => getDefaultRegionAndCountry(allowedRegionsRaw, euCountryCodes),
    [allowedRegionsRaw, euCountryCodes],
  );

  const [taxRegion, setTaxRegion] = useState(defaultRegionCountry.region);
  const [taxCountry, setTaxCountry] = useState(defaultRegionCountry.country);
  const [taxVatNumber, setTaxVatNumber] = useState("");
  const [taxVerifiedData, setTaxVerifiedData] = useState(null);
  const [taxValidationError, setTaxValidationError] = useState(null);
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const stateRef = useRef({});
  stateRef.current = { taxVatNumber, taxCountry };

  const config = applicableRule?.config ?? {};
  // VAT exempt required: when true, customer MUST enter a valid tax ID to proceed; when false, any text (or empty) still allows checkout.
  const vatExemptRequired = config.vatExemptRequired === true;
  // Auto exempt for valid VAT: when true, valid VAT ID → apply tax exemption; when false, VAT is only recorded in Order Details (no exemption).
  const isGlobalAutoExemptAllowed =
    !taxExemptGlobalConfig ||
    typeof taxExemptGlobalConfig.taxesIncluded !== "boolean" ||
    taxExemptGlobalConfig.taxesIncluded === true;

  const autoExemptForValidVat = config.autoExemptForValidVat === true;
  const addDiscountToExcludeTax =
    config.addDiscountToExcludeTax === true &&
    isGlobalAutoExemptAllowed &&
    autoExemptForValidVat;

  async function updateSnapB2bTaxExemption(taxExemptionPayload) {
    try {
      const cartResponse = await fetch("/cart.js");
      const cart = await cartResponse.json();
      const existingAttributes = cart.attributes || {};
      let snapData = {};

      const rawSnap = existingAttributes.snap_b2b_data;
      if (typeof rawSnap === "string" && rawSnap.trim()) {
        try {
          snapData = {
            ...JSON.parse(rawSnap),
          };
        } catch (e) {
          console.warn("Failed to parse existing snap_b2b_data", e);
        }
      }

      const mergedSnap = {
        ...snapData,
        taxExemption: taxExemptionPayload,
        messageTaxExempt: applicableRule?.name || null,
      };

      const root =
        typeof window !== "undefined" && window.Shopify?.routes?.root
          ? window.Shopify.routes.root.replace(/\/?$/, "/")
          : "/";

      const payload = {
        attributes: {
          ...existingAttributes,
          snap_b2b_data: JSON.stringify(mergedSnap),
        },
      };

      try {
        const noteElements = document.querySelectorAll('textarea[name="note"]');
        let noteValue = undefined;
        noteElements.forEach((el) => {
          if (el.value) noteValue = el.value;
        });
        if (noteValue === undefined && noteElements.length > 0) {
          noteValue = noteElements[0].value;
        }
        if (noteValue !== undefined) {
          payload.note = noteValue;
        }
      } catch (e) {
        console.warn("Failed to extract cart note", e);
      }

      await fetch(`${root}cart/update.js`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.warn("Failed to update snap_b2b_data.taxExemption", err);
    }
  }

  const handleCheckoutClick = async () => {
    if (isCheckingOut) return;

    const { taxVatNumber: vat, taxCountry: country } = stateRef.current;
    const tin = (vat ?? "").trim();

    setIsCheckingOut(true);
    setTaxValidationError(null);

    try {
      // 1) VAT required but empty → block checkout
      if (vatExemptRequired && !tin) {
        setTaxValidationError(
          getTranslatedText(
            "taxExemptionVatRequired",
            "Please enter a valid tax ID number to proceed to checkout.",
          ),
        );
        setIsCheckingOut(false);
        return;
      }

      let vatValid = false;
      let shouldApplyExempt = false;
      /** When valid VAT but not auto-exempting, save to cart so it appears in Order Details */
      let vatCartAttributes = null;

      if (tin) {
        const vatResult = await verifyVat(country, tin);
        vatValid = vatResult?.valid === true;
        if (vatValid) {
          setTaxVerifiedData({
            name: vatResult.name,
            address: vatResult.address,
          });
          setTaxValidationError(null);
          shouldApplyExempt = autoExemptForValidVat;
          if (!autoExemptForValidVat) {
            vatCartAttributes = {
              vat_number: tin,
              vat_country: country,
            };
          }
        } else {
          setTaxVerifiedData(null);
          setTaxValidationError(
            getTranslatedText(
              "taxExemptionInvalidVat",
              "Invalid VAT number. Please check and try again.",
            ),
          );
          // VAT required + invalid → block checkout
          if (vatExemptRequired) {
            setIsCheckingOut(false);
            return;
          }
        }
      }
      // When !vatExemptRequired and no tin or invalid tin: allow checkout, do not apply exemption

      const autoAddTags =
        Array.isArray(config.autoAddTags) && config.autoAddTags.length > 0
          ? config.autoAddTags
          : null;

      if (shouldApplyExempt) {
        await applyTaxExemption(
          glData?.customer?.id,
          true,
          autoAddTags ?? undefined,
        );
      } else {
        await applyTaxExemption(
          glData?.customer?.id,
          false,
          autoAddTags ?? undefined,
        );
      }

      if (vatCartAttributes) {
        await setCartVatAttributes(vatCartAttributes);
      }

      if (vatValid && addDiscountToExcludeTax) {
        let vatRatePercent = 0;
        try {
          const taxRateSetting =
            typeof window !== "undefined" &&
            window.taxDisplaySetting?.taxRate?.countries;

          if (Array.isArray(taxRateSetting) && country) {
            const countryTax = taxRateSetting.find(
              (c) =>
                String(c?.code || "").toUpperCase() ===
                String(country).toUpperCase(),
            );
            if (
              countryTax != null &&
              typeof countryTax.tax_rates === "number"
            ) {
              vatRatePercent = countryTax.tax_rates;
            }
          }
        } catch (e) {
          console.log("error getting vat rate percent", e);
        }

        const taxExemptionPayload = {
          vatNumber: tin,
          countryIso: country,
          valid: true,
          shouldApplyDiscount: true,
          ...(vatRatePercent > 0 && { vatRatePercent }),
          ...(Array.isArray(autoAddTags) &&
            autoAddTags.length > 0 && { autoAddTags }),
        };

        await updateSnapB2bTaxExemption(taxExemptionPayload);
      } else {
        const taxExemptionPayload = {
          vatNumber: tin,
          countryIso: country,
          valid: vatValid,
          ...(Array.isArray(autoAddTags) &&
            autoAddTags.length > 0 && { autoAddTags }),
        };

        await updateSnapB2bTaxExemption(taxExemptionPayload);
      }

      window.location.href =
        checkoutUrl ||
        `${(window.Shopify?.routes?.root || "/").replace(/\/?$/, "/")}checkout`;
    } catch (err) {
      console.error("Checkout error:", err);
      setTaxValidationError(
        getTranslatedText(
          "taxExemptionError",
          "Something went wrong. Please try again.",
        ),
      );
    } finally {
      setIsCheckingOut(false);
    }
  };

  // When no rule applies, still render the checkout button (original was hidden by main.jsx)
  if (!applicableRule) {
    const goToCheckout = () => {
      // If SnapB2B main script is active, let it handle the checkout click (saving notes, etc).
      if (typeof window !== "undefined" && window.isSnapB2bEnabled) {
        return;
      }
      window.location.href =
        checkoutUrl ||
        `${(window.Shopify?.routes?.root || "/").replace(/\/?$/, "/")}checkout`;
    };
    return (
      <div className="sb2b__cart-tax-exemption-wrapper">
        <button
          type="button"
          className={`sb2b__checkout-button ${originalButtonClassName || "cart__checkout-button button"}`}
          onClick={goToCheckout}
          style={{
            marginTop: "0",
            width: "100%",
            cursor: "pointer",
          }}
        >
          {originalButtonText}
        </button>
      </div>
    );
  }

  return (
    <div className="sb2b__cart-tax-exemption-wrapper">
      <TaxExemptionForm
        getTranslatedText={getTranslatedText}
        selectedRegion={taxRegion}
        selectedCountry={taxCountry}
        vatNumber={taxVatNumber}
        verifiedData={taxVerifiedData}
        validationError={taxValidationError}
        isLoading={isCheckingOut}
        vatExemptRequired={vatExemptRequired}
        allowedRegions={allowedRegions}
        allowedEuCountryCodes={euCountryCodes}
        formStyles={formStyles}
        onRegionChange={(r) => {
          setTaxRegion(r);
          setTaxVerifiedData(null);
          setTaxValidationError(null);
        }}
        onCountryChange={(c) => {
          setTaxCountry(c);
          setTaxVerifiedData(null);
          setTaxValidationError(null);
        }}
        onVatChange={(v) => {
          setTaxVatNumber(v);
          setTaxVerifiedData(null);
          setTaxValidationError(null);
        }}
      />
      <button
        type="button"
        className={`sb2b__checkout-button ${originalButtonClassName || "cart__checkout-button button"}`}
        onClick={handleCheckoutClick}
        disabled={isCheckingOut}
        style={{
          marginTop: "12px",
          width: "100%",
          cursor: isCheckingOut ? "wait" : "pointer",
        }}
      >
        {isCheckingOut ? (
          <span className="sb2b__tw-flex sb2b__tw-items-center sb2b__tw-justify-center sb2b__tw-gap-2">
            <span className="sb2b__tw-h-5 sb2b__tw-w-5 sb2b__tw-animate-spin sb2b__tw-rounded-full sb2b__tw-border-2 sb2b__tw-border-white/40 sb2b__tw-border-t-white"></span>
          </span>
        ) : (
          originalButtonText
        )}
      </button>
    </div>
  );
}

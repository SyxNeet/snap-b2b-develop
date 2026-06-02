import { useState, useMemo, useEffect } from "react";
import { CartIcon } from "./components/CartIcon";
import { CheckoutIcon } from "./components/CheckoutIcon";
import { CollectionSelect } from "./components/CollectionSelect";
import CopyRight from "./components/Copyright";
import EmptyStateTable from "./components/EmptyStateTable";
import { PaginationQuickOrderFormTableProduct } from "./components/PaginationQuickOrderFormTableProduct";
import ProductList from "./components/ProductList";
import { ProductVariantModal } from "./components/ProductVariantModal";
import { SpinLoading } from "./components/SpinLoading";
import { TaxExemptionForm } from "./components/TaxExemptionForm";
import Tooltip from "./components/Tooltip";
import { QuickOrderFormContext } from "./contexts/quickOrderForm";
import { useToast } from "./contexts/toast-provider";
import CheckoutBtn4Walkers from "./customs/CheckOutBtn4Walkers.jsx";
import { isShowCustomBtn } from "./customs/helper.js";
import { useOrderLimitModal } from "./hooks/useOrderLimitModal";
import { usePaginationProducts } from "./hooks/useProducts";
import { validateOrderLimitAtCheckOut } from "./lib/order-limit";
import { createCart } from "./utils/data";
import { shopifyFormatCurrency } from "./utils/formatMoney";
import { filterVariantsForDisplay } from "./utils/b2b";
import {
  isDisplayColumn,
  validateAmount,
  validateCartItems,
} from "./utils/utils";
import { getTaxDisplaySetting, calculateCartTotalWithTax } from "./utils/taxDisplayUtils";
import CartTotalTaxDisplay from "./components/CartTotalTaxDisplay";
import {
  getAllowedRegionsAndEuCountries,
  getDefaultRegionAndCountry,
  REGION_LABELS,
  getTaxExemptTranslatedText,
} from "./utils/taxExemptUtils";

// Helper function to create Map from custom settings for O(1) lookup
const createProductSettingsMap = (customSettings = []) => {
  return new Map(customSettings.map((setting) => [setting.id, setting]));
};

// Helper function to get product quantity settings with fallback to global config
const getProductQuantitySettings = (productId, settingsMap, globalConfig) => {
  const customSetting = settingsMap.get(productId);

  if (customSetting) {
    const maxQty = Number(customSetting.maxQuantity);
    const maxOrderVal = Number(customSetting.minOrderValue);

    return {
      increment: Number(customSetting.increment) || 1,
      minQuantity: Number(customSetting.minQuantity) || 1,
      maxQuantity: maxQty > 0 ? maxQty : Infinity,
      minOrderValue: maxOrderVal || 0,
      isCustom: true,
    };
  }

  // Fallback to global settings
  const globalIncrement = Number(globalConfig?.quantityIncrement);
  return {
    increment:
      Number.isFinite(globalIncrement) && globalIncrement > 0
        ? globalIncrement
        : 1,
    minQuantity: 1,
    maxQuantity: Infinity,
    minOrderValue: 0,
    isCustom: false,
  };
};

// Tax exempt rule resolution with priority (mirrors cart tax exemption logic)
const getApplicableTaxExemptRule = (settings, customer, customerTags) => {
  if (!Array.isArray(settings) || settings.length === 0) return null;
  const tags = Array.isArray(customerTags) ? customerTags : [];
  const customerId = customer?.id ? String(customer.id) : null;

  // Ensure rules are evaluated by ascending priority, similar to metafield ordering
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

    if (excludeEnabled && customerId && excludeIds.includes(customerId)) {
      continue;
    }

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
};

const getAjaxCartElement = () => {
  if (typeof window === "undefined") return null;

  return (
    document.querySelector("cart-drawer") ||
    document.querySelector("cart-notification") ||
    document.querySelector("cart-drawer-component")
  );
};

const getAjaxCartSections = (cartElement) => {
  if (!cartElement || typeof cartElement.getSectionsToRender !== "function") {
    return [];
  }

  return cartElement.getSectionsToRender() ?? [];
};

const openAjaxCart = (cartElement) => {
  if (!cartElement) return false;

  if (typeof cartElement.open === "function") {
    cartElement.open();
    return true;
  }

  if (typeof cartElement.show === "function") {
    cartElement.show();
    return true;
  }

  if (typeof cartElement.setAttribute === "function") {
    cartElement.setAttribute("open", "");
  }

  const openTrigger =
    document.querySelector('[aria-controls="cart-drawer"]') ||
    document.querySelector("[data-cart-toggle]") ||
    document.querySelector(".header__icon--cart") ||
    document.querySelector(".cart-icon-bubble") ||
    document.querySelector(".header__icon--summary");

  if (openTrigger && typeof openTrigger.click === "function") {
    openTrigger.click();
    return true;
  }

  return false;
};

export const getTranslatedText = (field, defaultValue) => {
  try {
    const translationData = window.sb2bGlData?.translationData;
    const currentLanguage = window.sb2bGlData?.currentLanguage || "Default";

    // Try multiple sources for translation data
    let languageData = null;
    let sectionData = null;

    // Try b2b_general_translations first
    if (translationData?.b2b_general_translations?.translations) {
      languageData =
        translationData.b2b_general_translations.translations[
          currentLanguage
        ] || translationData.b2b_general_translations.translations.Default;
      if (
        languageData?.quickOrderForm &&
        Array.isArray(languageData.quickOrderForm)
      ) {
        sectionData = languageData.quickOrderForm[0];
      }
    }

    // If not found, try registration forms
    if (!sectionData && translationData) {
      const formKeys = Object.keys(translationData).filter((key) =>
        key.includes("_registration_form"),
      );
      for (const formKey of formKeys) {
        const formData = translationData[formKey];
        if (formData?.translations) {
          languageData =
            formData.translations[currentLanguage] ||
            formData.translations.Default;
          if (
            languageData?.quickOrderForm &&
            Array.isArray(languageData.quickOrderForm)
          ) {
            sectionData = languageData.quickOrderForm[0];
            break;
          }
        }
      }
    }

    if (!sectionData) {
      return defaultValue;
    }

    return sectionData?.[field] || defaultValue;
  } catch (error) {
    console.warn("Error getting translated text:", error);
    return defaultValue;
  }
};

export default function QuickOrderForm({
  quickOrderFormConfig,
  moneyFormat,
  b2bPricingConfig,
}) {
  const [isShowProductModal, setIsShowProductModal] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [resolvedCatalog] = useState(() =>
    typeof window !== "undefined"
      ? (window.snapB2bQuickOrderFormData?.qofResolvedCatalog ?? null)
      : null,
  );
  const {
    collections,
    products,
    isFetchingProducts,
    pageInfo,
    nextPage,
    prevPage,
    setSelectedCollection,
    setSearchValue,
    searchCollection,
    selectedCollection,
  } = usePaginationProducts({
    applyProductType: quickOrderFormConfig.applyProductType,
    applyProductValue: quickOrderFormConfig.applyProductValue,
    productsPerPage: quickOrderFormConfig.productsPerPage,
    b2bPricingConfig,
    resolvedCatalog,
  });
  const [product, setProduct] = useState({});
  const [productQuantitySettings, setProductQuantitySettings] = useState({});
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  // Create Map once for O(1) lookup of custom product settings
  const productSettingsMap = useMemo(() => {
    const customSettings = quickOrderFormConfig?.selectedProductCustom || [];
    return createProductSettingsMap(customSettings);
  }, [quickOrderFormConfig?.selectedProductCustom]);

  const taxDisplayConfig = useMemo(() => {
    if (typeof window === "undefined" || !window.taxDisplaySetting) {
      return null;
    }
    const country = String(
      window.Shopify?.country ||
        window.sb2bGlData?.localization?.country?.iso_code ||
        window.sb2bGlData?.shopifyData?.country ||
        "US",
    ).toUpperCase();
    return getTaxDisplaySetting(
      window.taxDisplaySetting,
      country,
      "quick_order_form",
    );
  }, []);

  // Cache shipping rules check to avoid repeated calls
  const [shippingRulesCache, setShippingRulesCache] = useState(new Map());
  const [searchText, setSearchText] = useState("");
  const showToast = useToast();

  // Tax exemption state (verify on Checkout)
  const [taxRegion, setTaxRegion] = useState("EU");
  const [taxCountry, setTaxCountry] = useState("AT");
  const [taxVatNumber, setTaxVatNumber] = useState("");
  const [taxVerifiedData, setTaxVerifiedData] = useState(null);
  const [taxValidationError, setTaxValidationError] = useState(null);

  // Tax exempt config from metafield (same rules as cart tax exemption)
  const glData = typeof window !== "undefined" ? window.sb2bGlData || {} : {};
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

  const customer = glData?.customer ?? null;
  const customerTags = customer?.tags ?? [];

  const applicableTaxExemptRule = useMemo(
    () => getApplicableTaxExemptRule(taxExemptSettings, customer, customerTags),
    [taxExemptSettings, customer, customerTags],
  );

  const taxConfig = applicableTaxExemptRule?.config ?? {};
  const vatExemptRequired = taxConfig.vatExemptRequired === true;
  // Global gate for auto-exempt behavior: only allow automatic tax exemption
  // when the shop's tax configuration is compatible (e.g. prices include tax).
  const isGlobalAutoExemptAllowed =
    !taxExemptGlobalConfig ||
    typeof taxExemptGlobalConfig.taxesIncluded !== "boolean" ||
    taxExemptGlobalConfig.taxesIncluded === true;

  const autoExemptForValidVat = taxConfig.autoExemptForValidVat === true;
  const addDiscountToExcludeTax =
    taxConfig.addDiscountToExcludeTax === true && isGlobalAutoExemptAllowed;
  const autoAddTags =
    Array.isArray(taxConfig.autoAddTags) && taxConfig.autoAddTags.length > 0
      ? taxConfig.autoAddTags
      : null;

  const { regions: allowedRegionsRaw, euCountryCodes } = useMemo(
    () => getAllowedRegionsAndEuCountries(taxConfig),
    [taxConfig],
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

  // Sync region/country when tax exempt rule or allowed list changes
  useEffect(() => {
    if (applicableTaxExemptRule) {
      setTaxRegion(defaultRegionCountry.region);
      setTaxCountry(defaultRegionCountry.country);
    }
  }, [
    applicableTaxExemptRule,
    defaultRegionCountry.region,
    defaultRegionCountry.country,
  ]);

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
  // Hook to control Order Limit modal
  const { showOrderLimitModal, OrderLimitModalRenderer } = useOrderLimitModal();

  const cartErrors = validateCartItems(cartItems, productSettingsMap);

  // Get translations from global data or fallback to config
  const getTranslatedText = (field, defaultValue) => {
    try {
      const translationData = window.sb2bGlData?.translationData;
      const currentLanguage = window.sb2bGlData?.currentLanguage || "Default";

      // Try multiple sources for translation data
      let languageData = null;
      let sectionData = null;

      // Try b2b_general_translations first
      if (translationData?.b2b_general_translations?.translations) {
        languageData =
          translationData.b2b_general_translations.translations[
            currentLanguage
          ] || translationData.b2b_general_translations.translations.Default;
        if (
          languageData?.quickOrderForm &&
          Array.isArray(languageData.quickOrderForm)
        ) {
          sectionData = languageData.quickOrderForm[0];
        }
      }

      // If not found, try registration forms
      if (!sectionData && translationData) {
        const formKeys = Object.keys(translationData).filter((key) =>
          key.includes("_registration_form"),
        );
        for (const formKey of formKeys) {
          const formData = translationData[formKey];
          if (formData?.translations) {
            languageData =
              formData.translations[currentLanguage] ||
              formData.translations.Default;
            if (
              languageData?.quickOrderForm &&
              Array.isArray(languageData.quickOrderForm)
            ) {
              sectionData = languageData.quickOrderForm[0];
              break;
            }
          }
        }
      }

      if (!sectionData) {
        return defaultValue;
      }

      return sectionData?.[field] || defaultValue;
    } catch (error) {
      console.warn("Error getting translated text:", error);
      return defaultValue;
    }
  };

  const {
    displayedElements,
    configCheckoutBtn,
    configAddToCartBtn,
    configChooseVariantBtn,
  } = quickOrderFormConfig;

  function calculateTotalPrice(cartItems, target) {
    return cartItems.reduce((total, product) => {
      product.variants.forEach((variant) => {
        total += parseFloat(variant.price[target]) * variant.quantity;
      });
      return total;
    }, 0);
  }

  const totalAmount = calculateTotalPrice(cartItems, "amount");
  const totalOriginalAmount = calculateTotalPrice(cartItems, "originalAmount");
  const { excTotal, incTotal } = calculateCartTotalWithTax(cartItems, productSettingsMap, taxDisplayConfig);

  const verifyVat = async () => {
    const tin = taxVatNumber?.trim();
    if (!tin) return { valid: true };

    const res = await fetch("/apps/snap-b2b/verify-vat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        country_iso: taxCountry,
        tin,
      }),
    });
    const data = await res.json();
    return data;
  };

  const applyTaxExemption = async (taxExempt) => {
    const customerId = window.sb2bGlData?.customer?.id;
    if (!customerId) return;

    const body = { customerId, taxExempt };
    if (Array.isArray(autoAddTags) && autoAddTags.length > 0) {
      body.tags = autoAddTags.map((t) => String(t).trim()).filter(Boolean);
    }

    try {
      await fetch("/apps/snap-b2b/apply-tax-exemption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch (err) {
      // Ignore apply error – do not block checkout
      console.warn("apply-tax-exemption failed", err);
    }
  };

  const handleCheckout = async () => {
    const errorMessage = validateAmount(
      totalAmount,
      getTranslatedText,
      cartItems,
      productSettingsMap,
    );
    if (errorMessage) {
      showToast(errorMessage, "error", "bottom-center", 6000);
      return;
    }

    const validateOrderLimitResult =
      await validateOrderLimitAtCheckOut(cartItems);

    if (!validateOrderLimitResult.success) {
      showOrderLimitModal(validateOrderLimitResult.modalData);
      return;
    }

    // VAT validation & tax exemption (mirror cart-tax-exemption behavior)
    const tin = taxVatNumber?.trim();

    // When VAT is required but empty -> block checkout
    if (vatExemptRequired && !tin) {
      setTaxValidationError(
        getTaxExemptTranslatedText(
          "taxExemptionVatRequired",
          "Please enter a valid tax ID number to proceed to checkout.",
        ),
      );
      return;
    }

    let vatValid = false;
    let shouldApplyExempt = false;

    if (tin) {
      const vatResult = await verifyVat();
      vatValid = vatResult?.valid === true;

      if (vatValid) {
        setTaxVerifiedData({
          vatNumber: tin,
          countryIso: taxCountry,
          valid: vatValid,
          name: vatResult.name,
          address: vatResult.address,
        });
        setTaxValidationError(null);

        shouldApplyExempt = autoExemptForValidVat;
      } else {
        setTaxVerifiedData(null);
        setTaxValidationError(
          getTaxExemptTranslatedText(
            "taxExemptionInvalidVat",
            "Invalid VAT number. Please check and try again.",
          ),
        );

        // VAT required + invalid -> block checkout
        if (vatExemptRequired) {
          return;
        }
      }
    }

    // When !vatExemptRequired and no/invalid VAT -> allow checkout, but do not exempt
    await applyTaxExemption(shouldApplyExempt);

    setIsAddingToCart(true);

    try {
      const items = cartItems.flatMap((item) =>
        item.variants.map((variant) => ({
          merchandiseId: variant.id,
          quantity: variant.quantity,
        })),
      );

      // Helper function to find pricing setting by ID
      const findPricingSettingById = (ruleId) => {
        if (!b2bPricingConfig || !Array.isArray(b2bPricingConfig)) {
          return null;
        }
        return b2bPricingConfig.find((setting) => setting.id === ruleId);
      };

      // Helper function to calculate discount info from pricing setting
      const calculateDiscountInfo = (variant, pricingSetting) => {
        const originalAmount = parseFloat(
          variant.price.originalAmount || variant.price.amount,
        );
        const discountedAmount = parseFloat(variant.price.amount);
        const discountAmount = originalAmount - discountedAmount;

        // If no pricing setting, calculate percentage from amounts
        if (!pricingSetting) {
          const discountPercentage =
            originalAmount > 0
              ? ((discountAmount / originalAmount) * 100).toFixed(2)
              : 0;
          return {
            discountType: "PERCENTAGE",
            discountValue: parseFloat(discountPercentage),
            discountAmount: discountAmount,
            message: null,
          };
        }

        // Get discount message/description - prioritize description, then message, then name
        const discountMessage =
          pricingSetting.description ||
          pricingSetting.message ||
          pricingSetting.name ||
          null;

        // For PRICE_RULE type
        if (pricingSetting.b2bPricingType === "PRICE_RULE") {
          const b2bPricingSetting = pricingSetting.b2bPricingSetting;
          if (b2bPricingSetting && b2bPricingSetting.second) {
            return {
              discountType: b2bPricingSetting.second, // "PERCENTAGE" or "AMOUNT"
              discountValue: parseFloat(b2bPricingSetting.third || 0),
              discountAmount: discountAmount,
              message: discountMessage,
            };
          }
        }

        // For PRICE_LIST type or fallback
        // Calculate percentage from discount amount
        const discountPercentage =
          originalAmount > 0
            ? ((discountAmount / originalAmount) * 100).toFixed(2)
            : 0;
        return {
          discountType: "PERCENTAGE",
          discountValue: parseFloat(discountPercentage),
          discountAmount: discountAmount,
          message: discountMessage,
        };
      };
      // Get VAT rate % for selected country from Taxes and duties (setting-tax-rate)
      // Support per-product rate via collectionData (e.g. digital goods with different VAT %)
      let vatRatePercent = 0;
      let countryTax = null;
      try {
        const taxRateSetting =
          typeof window !== "undefined" &&
          window.taxDisplaySetting?.taxRate?.countries;

        if (Array.isArray(taxRateSetting) && taxCountry) {
          countryTax = taxRateSetting.find(
            (c) =>
              String(c?.code || "").toUpperCase() ===
              String(taxCountry).toUpperCase(),
          );
          if (countryTax != null && typeof countryTax.tax_rates === "number") {
            vatRatePercent = countryTax.tax_rates;
          }
        } else {
          console.log("taxRateSetting not found");
        }
      } catch (_) {
        console.log("error getting vat rate percent", _);
      }

      const snapB2bData = {
        variants: cartItems.flatMap(
          (item) =>
            (item?.variants ?? [])
              .filter((v) => v.price?.ruleId)
              ?.map((v) => {
                const pricingSetting = findPricingSettingById(v.price.ruleId);
                const discountInfo = calculateDiscountInfo(v, pricingSetting);
                return {
                  id: v.id.split("/").pop(),
                  pricingSettingId: v.price.ruleId,
                  discountType: discountInfo.discountType,
                  discountValue: discountInfo.discountValue,
                  discountAmount: discountInfo.discountAmount,
                  message: discountInfo.message,
                };
              }) || [],
        ),
        currencyRate: +window.Shopify.currency.rate,
        updatedAt: new Date().toISOString(),
        ...(taxVatNumber?.trim() && {
          taxExemption: {
            vatNumber: taxVatNumber?.trim(),
            countryIso: taxCountry,
            valid: vatValid,

            ...(vatValid &&
              taxVatNumber?.trim() &&
              addDiscountToExcludeTax &&
              autoExemptForValidVat && {
                shouldApplyDiscount: true,
                ...(vatRatePercent > 0 && {
                  vatRatePercent,
                }),
              }),
            ...(Array.isArray(autoAddTags) &&
              autoAddTags.length > 0 && { autoAddTags }),
          },
          ...(applicableTaxExemptRule && {
            messageTaxExempt: applicableTaxExemptRule?.name || null,
          }),
        }),
      };
      const checkoutUrl = await createCart(items, [
        { key: "snap_b2b_data", value: JSON.stringify(snapB2bData) },
      ]);

      // Check shipping rules before redirecting to checkout
      if (window.sb2bGlData?.shippingRules?.length > 0) {
        try {
          // Create cache key based on cart items
          const cacheKey = JSON.stringify(
            cartItems.map((item) => ({
              id: item.id,
              variants: item.variants.map((v) => ({
                id: v.id,
                quantity: v.quantity,
              })),
            })),
          );

          // Check cache first
          if (shippingRulesCache.has(cacheKey)) {
            const cachedResult = shippingRulesCache.get(cacheKey);
            if (cachedResult.invoiceUrl) {
              window.location.href = cachedResult.invoiceUrl;
              return;
            }
          } else {
            // Parallel API calls for better performance
            const [cartResponse, shippingCheckPromise] =
              await Promise.allSettled([
                fetch("/cart.js"),
                // Pre-calculate shipping data from current cartItems to avoid waiting for cart.js
                (async () => {
                  const shippingItems = cartItems.flatMap((item) =>
                    item.variants.map((variant) => {
                      const originalPrice =
                        (variant.price.originalAmount || variant.price.amount) *
                        variant.quantity *
                        100;
                      const discountedPrice =
                        variant.price.amount * variant.quantity * 100;

                      // Check if variant has discount
                      const hasDiscount =
                        variant.price?.ruleId &&
                        variant.price.originalAmount &&
                        variant.price.originalAmount !== variant.price.amount;
                      // Get discount title from pricing setting
                      let discountTitle = null;
                      if (hasDiscount) {
                        const pricingSetting = findPricingSettingById(
                          variant.price.ruleId,
                        );
                        if (pricingSetting) {
                          discountTitle =
                            pricingSetting.description ||
                            pricingSetting.message ||
                            pricingSetting.name ||
                            null;
                        }
                      }
                      return {
                        id: +variant.id.split("/").pop(),
                        quantity: variant.quantity,
                        discounts:
                          hasDiscount && discountTitle
                            ? [{ title: discountTitle }]
                            : [],
                        discounted_price: discountedPrice,
                        original_price: originalPrice,
                      };
                    }),
                  );

                  const totalWeight = shippingItems.reduce(
                    (sum, item) => sum + (item.weight || 0),
                    0,
                  );
                  const totalPrice = shippingItems.reduce(
                    (sum, item) => sum + item.discounted_price,
                    0,
                  );
                  return fetch("/apps/snap-b2b/shipping-rules", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      items: shippingItems,
                      currency: window.Shopify?.currency?.active || "USD",
                      shopifyCurrencyRate: +window.Shopify.currency.rate,
                      customer: window.sb2bGlData.customer,
                      item_count: shippingItems.reduce(
                        (sum, item) => sum + item.quantity,
                        0,
                      ),
                      total_weight: totalWeight,
                      total_price: totalPrice,
                    }),
                  });
                })(),
              ]);
            if (
              cartResponse.status === "fulfilled" &&
              shippingCheckPromise.status === "fulfilled"
            ) {
              const shippingRulesData = await shippingCheckPromise.value.json();

              // Cache the result (with 30s TTL)
              setShippingRulesCache((prev) => {
                const newCache = new Map(prev);
                newCache.set(cacheKey, {
                  ...shippingRulesData,
                  timestamp: Date.now(),
                });

                // Clean old cache entries (older than 30s)
                for (const [key, value] of newCache.entries()) {
                  if (Date.now() - value.timestamp > 30000) {
                    newCache.delete(key);
                  }
                }
                return newCache;
              });

              if (!shippingRulesData.error && shippingRulesData.invoiceUrl) {
                // Redirect to invoice URL if shipping rule applies
                window.location.href = shippingRulesData.invoiceUrl;
                return;
              }
            }
          }
        } catch (shippingError) {
          console.warn("SnapB2B: Shipping rules check failed", shippingError);
        }
      }
      window.location.href = checkoutUrl;
    } catch (error) {
      console.log("SnapB2B: Checkout error", error);
    } finally {
      setIsAddingToCart(false);
      setCartItems([]);
    }
  };

  const handleAddToShopifyCart = async () => {
    const errorMessage = validateAmount(
      totalAmount,
      getTranslatedText,
      cartItems,
      productSettingsMap,
    );

    if (errorMessage) {
      showToast(errorMessage, "error", "bottom-center", 6000);
      return;
    }
    setIsAddingToCart(true);

    let formData = {
      items: cartItems.flatMap((item) =>
        item.variants.map((variant) => ({
          id: +variant.id.split("/").pop(),
          quantity: variant.quantity,
        })),
      ),
    };

    const cartDrawer = getAjaxCartElement();
    const sections = getAjaxCartSections(cartDrawer);
    const hasSectionIdMismatch = sections.some((section) => section.section && section.section !== section.id);
    if (cartDrawer && sections.length > 0) {
      const sectionsToRender = hasSectionIdMismatch
        ? [
            ...new Set(
              sections
                .flatMap((section) => [section.section, section.id])
                .filter((sectionId) => typeof sectionId === "string" && sectionId.trim().length > 0),
            ),
          ]
        : sections.map((section) => section.section || section.id);

      formData.sections = sectionsToRender;
      formData.sections_url = window.location.pathname;
    }

    fetch("/cart/add.js", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(formData),
    })
      .then((res) => res.json())
      .then(async (data) => {
        if (cartDrawer && typeof cartDrawer.renderContents === "function") {
          cartDrawer.renderContents(data);
        }

        const cartResponse = await fetch("/cart.js");
        const cart = await cartResponse.json();

        if (hasSectionIdMismatch) {
          const count = cart?.item_count ?? 0;
          document
            .querySelectorAll("[data-cart-count], .cart--count")
            .forEach((el) => {
              el.textContent = count;
              if (count > 0) el.classList.remove("hidden");
            });
        }

        const sectionsPayload = data?.sections && typeof data.sections === "object" ? data.sections : {};
        const eventsToDispatch = [
          "cart:add",
          "cart:refresh",
          "cart:change",
          "cart:update",
          "cart:request",
          "ajaxCart.afterCartLoad",
        ];

        eventsToDispatch.forEach((eventName) => {
          const eventDetail = {
            item: data,
            cart,
            sections: sectionsPayload,
            data: {
              item: data,
              cart,
              itemCount: cart?.item_count ?? 0,
              source: "product-form-component",
              sections: sectionsPayload,
            },
          };
          document.dispatchEvent(
            new CustomEvent(eventName, {
              detail: eventDetail,
              bubbles: true,
            }),
          );
          window.dispatchEvent(
            new CustomEvent(eventName, {
              detail: eventDetail,
              bubbles: true,
            }),
          );
        });

        if (window.Shopify?.onItemAdded) {
          window.Shopify.onItemAdded(data);
        }

        openAjaxCart(cartDrawer);
      })
      .catch((error) => {
        console.error(error);
      })
      .finally(() => {
        if (cartDrawer && cartDrawer.classList?.contains("is-empty")) {
          cartDrawer.classList.remove("is-empty");
        }

        if (!cartDrawer) {
          window.location.href = `${window.Shopify.routes.root}cart`;
          return;
        }

        setIsAddingToCart(false);
        setCartItems([]);
      });
  };

  function handleAddToCart(item) {
    if (item.variants.length === 0) {
      setCartItems((prev) => prev.filter((e) => e.id !== item.id));
      return;
    }

    setCartItems((prev) => {
      const existItem = prev.find((e) => e.id === item.id);

      if (existItem) {
        // replace exist item with new item
        return prev.map((e) => (e.id === item.id ? item : e));
      } else {
        return [...prev, item];
      }
    });
  }

  return (
    <QuickOrderFormContext.Provider
      value={{
        displayedElements,
        configChooseVariantBtn,
      }}
    >
      <div className="sb2b__quick-order-form-container">
        <div className="sb2b__quick-order-form-general sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-gap-[16px]">
          {/** Tax Exemption **/}
          {applicableTaxExemptRule && (
            <TaxExemptionForm
              getTranslatedText={getTaxExemptTranslatedText}
              selectedRegion={taxRegion}
              selectedCountry={taxCountry}
              vatNumber={taxVatNumber}
              verifiedData={taxVerifiedData}
              validationError={taxValidationError}
              allowedRegions={allowedRegions}
              allowedEuCountryCodes={euCountryCodes}
              vatExemptRequired={vatExemptRequired}
              formStyles={formStyles}
              isLoading={isAddingToCart}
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
          )}

          {/** Header **/}
          <h2 className="sb2b__page-title-tablet sb2b__tw-hidden sb2b--heading sb2b__tw-text-nowrap">
            {quickOrderFormConfig.title}
          </h2>

          <div className="sb2b__quick-order-form-header sb2b__tw-flex sb2b__tw-justify-between sb2b__tw-items-center sb2b__tw-gap-[16px] sb2b__tw-overflow-hidden">
            <h2 className="sb2b__page-title-desktop sb2b--heading sb2b__tw-text-nowrap">
              {quickOrderFormConfig.title}
            </h2>

            <div className="sb2b__group-action sb2b__tw-flex sb2b__tw-items-center sb2b__tw-justify-between sb2b__tw-gap-[16px]">
              <div className="sb2b__block-total-cart sb2b__tw-flex sb2b__tw-justify-between sb2b__tw-items-center sb2b__tw-gap-[16px]">
                <div className="sb2b__block-total-item-selected sb2b__tw-flex sb2b__tw-gap-[4px] sb2b__tw-text-nowrap sb2b__tw-px-[8px] sb2b__tw-py-[2px] sb2b__tw-rounded-[8px] sb2b__tw-bg-[#E0F0FF] sb2b__tw-text-[#00527C]">
                  <p className="sb2b__tw-text-[12px] sb2b__tw-font-[550] sb2b__tw-leading-[16px]">
                    {(() => {
                      const totalQuantity = cartItems
                        .flatMap((item) => item.variants)
                        .reduce(
                          (total, variant) => total + variant.quantity,
                          0,
                        );
                      return (
                        <>
                          {/* {totalQuantity} */}
                          <span className="sb2b__tw-ml-[2px]">
                            {(() => {
                              const template = getTranslatedText(
                                "itemsSelected",
                                "{count} item(s) selected",
                              );
                              return template
                                .replaceAll("{count}", totalQuantity)
                                .replaceAll("{Count}", totalQuantity);
                            })()}
                          </span>
                        </>
                      );
                    })()}
                  </p>
                </div>

                <hr className="sb2b__hr sb2b__tw-w-[1px] sb2b__tw-h-[24px] sb2b__tw-bg-[#C2C2C2]" />

                <div className="sb2b__block-cart-total sb2b__tw-flex sb2b__tw-items-center sb2b__tw-align-center sb2b__tw-gap-[16px]">
                  <p className="sb2b__title-cart-total sb2b--sub-text sb2b__tw-text-nowrap">
                    {getTranslatedText("cartTotal", "Cart total")}:
                  </p>
                  <p className="sb2b__price-cart-total sb2b--heading">
                    <CartTotalTaxDisplay
                      priceExcludeTax={excTotal}
                      priceIncludeTax={incTotal}
                      taxDisplayConfig={taxDisplayConfig}
                      moneyFormat={moneyFormat}
                    />
                  </p>
                  <Tooltip
                    content={`The order limitation will be based on the original total price ( ${shopifyFormatCurrency(totalOriginalAmount * 100, moneyFormat)}).`}
                    position="top"
                  >
                    <img src={window.snapB2bQuickOrderFormData.infoIconUrl} />
                  </Tooltip>
                </div>
              </div>

              <div className="sb2b__block-cart-checkout sb2b__tw-flex sb2b__tw-items-center sb2b__tw-justify-between sb2b__tw-gap-[8px]">
                <button
                  className="sb2b__btn-add-to-cart sb2b__tw-flex sb2b__tw-justify-center sb2b__tw-items-center hover:sb2b__tw-contrast-[0.9] disabled:sb2b__tw-opacity-50 disabled:sb2b__tw-cursor-not-allowed active:sb2b__tw-scale-[0.95] active:sb2b__tw-shadow-inner sb2b__tw-ml-[1px] sb2b__tw-overflow-hidden"
                  disabled={
                    isAddingToCart ||
                    cartItems
                      .flatMap((item) => item.variants)
                      .reduce(
                        (total, variant) => total + variant.quantity,
                        0,
                      ) === 0 ||
                    cartErrors.length > 0
                  }
                  style={{
                    backgroundColor: configAddToCartBtn.buttonColor,
                    color: configAddToCartBtn.textColor,
                    borderRadius: configAddToCartBtn.buttonRadius,
                  }}
                  onClick={handleAddToShopifyCart}
                >
                  <span className="sb2b__tw-inline-flex">
                    <CartIcon />
                  </span>

                  <p className="sb2b--sub-heading" style={{ color: "inherit" }}>
                    {isAddingToCart
                      ? getTranslatedText("adding", "Adding...")
                      : getTranslatedText("addToCart", "Add to cart")}
                  </p>
                </button>

                {isDisplayColumn("checkoutBtn") && !isShowCustomBtn() && (
                  <button
                    className="sb2b__btn-checkout sb2b__tw-flex sb2b__tw-justify-center sb2b__tw-items-center hover:sb2b__tw-contrast-[0.9] disabled:sb2b__tw-opacity-50 disabled:sb2b__tw-cursor-not-allowed active:sb2b__tw-scale-[0.95] active:sb2b__tw-shadow-inner sb2b__tw-overflow-hidden"
                    disabled={
                      isAddingToCart ||
                      cartItems
                        .flatMap((item) => item.variants)
                        .reduce(
                          (total, variant) => total + variant.quantity,
                          0,
                        ) === 0 ||
                      cartErrors.length > 0
                    }
                    style={{
                      backgroundColor: configCheckoutBtn.buttonColor,
                      color: configCheckoutBtn.textColor,
                      borderRadius: configCheckoutBtn.buttonRadius,
                    }}
                    onClick={handleCheckout}
                  >
                    <span className="sb2b__tw-inline-flex">
                      <CheckoutIcon />
                    </span>
                    <span
                      className="sb2b--sub-heading"
                      style={{ color: "inherit" }}
                    >
                      {getTranslatedText("checkout", "Checkout")}
                    </span>
                  </button>
                )}

                {isShowCustomBtn() && isDisplayColumn("checkoutBtn") && (
                  <CheckoutBtn4Walkers
                    cartItems={cartItems}
                    isAddingToCart={isAddingToCart}
                    translations={{
                      checkout: getTranslatedText("checkout", "Checkout"),
                    }}
                    configCheckoutBtn={configCheckoutBtn}
                    onClick={handleCheckout}
                    moneyFormat={moneyFormat}
                  />
                )}
              </div>
            </div>
          </div>

          {/** Filter / Search Action **/}
          <div
            className={`sb2b__quick-order-form-filter-search sb2b__tw-block ${(quickOrderFormConfig.applyProductType === "SPECIFIC_COLLECTIONS" || quickOrderFormConfig.applyProductType === "ALL_PRODUCTS" || quickOrderFormConfig.applyProductType === "SPECIFIC_PRODUCTS" || quickOrderFormConfig.applyProductType === "ONLY_B2B_PRICING") && "sb2b__tw-grid md:sb2b__tw-grid-cols-[3.4fr_8.7fr] sb2b__tw-gap-[16px]"}`}
          >
            {/* Choose Collection */}
            {(quickOrderFormConfig.applyProductType ===
              "SPECIFIC_COLLECTIONS" ||
              quickOrderFormConfig.applyProductType === "ALL_PRODUCTS" ||
              quickOrderFormConfig.applyProductType === "SPECIFIC_PRODUCTS" ||
              quickOrderFormConfig.applyProductType === "ONLY_B2B_PRICING") && (
              <CollectionSelect
                collections={collections}
                selectedCollection={selectedCollection}
                onSelect={setSelectedCollection}
                onSearch={searchCollection}
                showAll={
                  quickOrderFormConfig.applyProductType !==
                  "SPECIFIC_COLLECTIONS"
                }
                allCollectionsLabel={
                  quickOrderFormConfig.applyProductType === "SPECIFIC_PRODUCTS"
                    ? getTranslatedText(
                        "allSpecificProduct",
                        "All Specific Products",
                      )
                    : getTranslatedText("allCollections", "All Products")
                }
                // placeholder={getTranslatedText(
                //   "selectCollection",
                //   "Select collection",
                // )}
                searchPlaceholder={getTranslatedText(
                  "searchCollection",
                  "Search collection",
                )}
              />
            )}

            {/* SearchBar */}
            <div className="sb2b__quick-order-form-search-product">
              <form
                className="sb2b__block-search sb2b__tw-flex sb2b__tw-flex-[2] sb2b__tw-justify-start sb2b__tw-items-center sb2b__tw-gap-[16px] sb2b__tw-px-[16px] sb2b__tw-py-[8.5px] sb2b__tw-border sb2b__tw-border-solid sb2b__tw-border-[#C2C2C2] sb2b__tw-bg-[#fdfdfd] sb2b__tw-rounded-[8px]"
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearchValue(searchText);
                }}
              >
                <button
                  className="sb2b__btn-search sb2b__tw-inline-flex sb2b__tw-w-fit sb2b__tw-bg-transparent sb2b__tw-border-none sb2b__tw-outline-0 sb2b__tw-bg-none sb2b__tw-p-0 hover:sb2b__tw-cursor-pointer"
                  type="submit"
                ></button>

                <input
                  className="sb2b__input-search sb2b--text sb2b__tw-font-[450] sb2b__tw-border-none sb2b__tw-text-[#323232] sb2b__tw-w-full"
                  type="search"
                  placeholder={getTranslatedText(
                    "searchProduct",
                    "Search product",
                  )}
                  // autoFocus
                  onChange={(e) => {
                    setSearchText(e.target.value);
                  }}
                />
              </form>
            </div>
          </div>

          {/** Table List Product **/}
          {!isFetchingProducts ? (
            <div className="sb2b__quick-order-form-table-list-product sb2b__tw-block">
              {products.length > 0 ? (
                <table className="sb2b__qof__table-list-product sb2b__tw-table sb2b__tw-m-auto sb2b__tw-w-full sb2b__tw-outline-none sb2b__tw-border-none sb2b__tw-border-collapse sb2b__tw-bg-white sb2b__tw-z-[1]">
                  <thead>
                    <tr>
                      {isDisplayColumn("productImage") && (
                        <th className="sb2b__td-small-hide">
                          <p className="sb2b--title-table">
                            {getTranslatedText("image", "Image")}
                          </p>
                        </th>
                      )}

                      <th
                        className={`sb2b__th-product-name ${!isDisplayColumn("productImage") && "sb2b__th-product-name-hide-td-image"}`}
                      >
                        <p className="sb2b--title-table">
                          {getTranslatedText("productName", "Product name")}
                        </p>
                      </th>

                      <th className="sb2b__tw-hidden sb2b__td-product-name-visible">
                        <p className="sb2b--title-table">
                          {getTranslatedText("productName", "Product")}
                        </p>
                      </th>

                      {isDisplayColumn("stock") && (
                        <th className={`sb2b__th-product-stock ${!isDisplayColumn("productImage") && "sb2b__th-product-stock-hide-td-image"}`}>
                          <p className="sb2b--title-table">
                            {getTranslatedText("stock", "Stock")}
                          </p>
                        </th>
                      )}

                      {isDisplayColumn("originalPrice") && (
                        <th
                          className={`sb2b__th-original-price ${!isDisplayColumn("productImage") && "sb2b__th-original-price-hide-td-image"} sb2b__tw-min-w-[145px] sb2b__tw-ml-auto`}
                        >
                          <p className="sb2b--title-table">
                            {getTranslatedText(
                              "originalPrice",
                              "Original price",
                            )}
                          </p>
                        </th>
                      )}

                      {isDisplayColumn("price") && (
                        <th
                          className={`sb2b__th-product-price ${!isDisplayColumn("productImage") && "sb2b__th-product-price-hide-td-image"}`}
                        >
                          <p className="sb2b--title-table">
                            {getTranslatedText("price", "Price")}
                          </p>
                        </th>
                      )}

                      {isDisplayColumn("sku") && (
                        <th
                          className={`sb2b__th-product-sku ${!isDisplayColumn("productImage") && "sb2b__th-product-sku-hide-td-image"}`}
                        >
                          <p className="sb2b--title-table">
                            {getTranslatedText("productSKU", "Product SKU")}
                          </p>
                        </th>
                      )}

                      <th
                        className={`sb2b__th-product-quantity ${!isDisplayColumn("productImage") && "sb2b__th-product-quantity-hide-td-image"}`}
                      >
                        <p className="sb2b--title-table">
                          {getTranslatedText("quantity", "Quantity")}
                        </p>
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    <ProductList
                      quickOrderFormConfig={quickOrderFormConfig}
                      b2bPricingConfig={b2bPricingConfig}
                      moneyFormat={moneyFormat}
                      taxDisplayConfig={taxDisplayConfig}
                      cartItems={cartItems}
                      products={products}
                      cartErrors={cartErrors}
                      getTranslatedText={getTranslatedText}
                      translations={{
                        chooseVariant: getTranslatedText(
                          "chooseVariant",
                          "Choose variant",
                        ),
                        outOfStock: getTranslatedText(
                          "outOfStock",
                          "Out of stock",
                        ),
                        available: getTranslatedText("available", "Available"),
                      }}
                      onAddToCart={(item) => {
                        handleAddToCart(item);
                      }}
                      onChooseVariants={(productId) => {
                        const raw = products.find(
                          ({ node }) => node.id === productId,
                        ).node;
                        const product = {
                          ...raw,
                          variants: {
                            ...raw.variants,
                            nodes: filterVariantsForDisplay(
                              raw,
                              b2bPricingConfig ?? [],
                            ),
                          },
                        };

                        setProduct(product);

                        // Get product-specific quantity settings
                        const quantitySettings = getProductQuantitySettings(
                          productId,
                          productSettingsMap,
                          quickOrderFormConfig,
                        );
                        setProductQuantitySettings(quantitySettings);

                        setIsShowProductModal(true);
                      }}
                    />
                  </tbody>
                </table>
              ) : (
                <EmptyStateTable
                  translations={{
                    noResultsTitle: getTranslatedText(
                      "noResultsTitle",
                      "No results available",
                    ),
                    noResultsSubtitle: getTranslatedText(
                      "noResultsSubtitle",
                      "No results match your search criteria",
                    ),
                  }}
                />
              )}
            </div>
          ) : (
            <SpinLoading
              translations={{
                loading: getTranslatedText("loading", "Loading..."),
              }}
            />
          )}

          {/** Pagination **/}
          <div className="sb2b__quick-order-form-pagination">
            <PaginationQuickOrderFormTableProduct
              applyProductType={quickOrderFormConfig.applyProductType}
              products={products}
              pageInfo={pageInfo}
              onNextPage={nextPage}
              onPrevPage={prevPage}
              translations={{
                previous: getTranslatedText("previous", "Previous"),
                next: getTranslatedText("next", "Next"),
              }}
            />
          </div>

          {/** Copyright **/}
          <CopyRight />
        </div>
      </div>

      {/** Product Variant Modal **/}
      {isShowProductModal && (
        <ProductVariantModal
          moneyFormat={moneyFormat}
          cartItems={cartItems}
          isModalOpen={isShowProductModal}
          product={product}
          quantitySettings={productQuantitySettings}
          taxDisplayConfig={taxDisplayConfig}
          getTranslatedText={getTranslatedText}
          onCancel={() => {
            setIsShowProductModal(false);
          }}
          onAddToCart={(item) => {
            handleAddToCart(item);
            setIsShowProductModal(false);
          }}
        />
      )}

      <OrderLimitModalRenderer />
    </QuickOrderFormContext.Provider>
  );
}

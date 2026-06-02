import {
  Bleed,
  BlockStack,
  Box,
  Card,
  Divider,
  InlineStack,
  Page,
  Spinner,
  SkeletonBodyText,
} from "@shopify/polaris";

import { useState, useEffect, useMemo, useRef } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";
import {
  getB2BTranslationData,
  upsertB2BTranslationData,
  upsertB2BMetafieldTranslate,
} from "~/services/b2b-translation.server";
import {
  useLoaderData,
  useNavigation,
  useSubmit,
  useActionData,
} from "@remix-run/react";
import { SaveBar } from "@shopify/app-bridge-react";
import { findStorePublicLanguages } from "~/services/shopify-markets.server";
import { translateTextWithPlaceholders } from "~/utils/translation-helper";
import { transformB2BData } from "./utils/transformB2BData";
import { dataDefaultB2BTranslate } from "./defaultData";
import { validateB2BData } from "./utils/validateData";
import TabButton from "./components/TabButton";
import { PopoverCustom } from "./components/PopoverCustom";
import CampaignPricing from "./components/CampaignPricing";
import NetTerms from "./components/NetTerms";
import QuickOrderForm from "./components/QuickOrderForm";
import TaxSettings from "./components/TaxSettings";
import { compareObject } from "~/lib/utils";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const [b2bTranslationData, shopLocales] = await Promise.all([
    getB2BTranslationData(session.shop),
    findStorePublicLanguages(admin),
  ]);

  const transformedData = transformB2BData(b2bTranslationData);

  return {
    transformedData,
    shopLocales,
    b2bTranslationData,
    storeName: session.shop,
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const formData = await request.formData();
  const dataForm = formData.get("data") as string;

  try {
    if (!dataForm) {
      throw new Error("No data provided");
    }
    const parsedData = JSON.parse(dataForm);
    if (!parsedData || typeof parsedData !== "object") {
      throw new Error("Invalid data format");
    }

    const dataTranslate = await upsertB2BTranslationData(
      parsedData,
      session.shop,
    );
    await upsertB2BMetafieldTranslate(
      admin.graphql,
      "b2b_translation",
      "general",
      JSON.stringify(dataTranslate),
    );

    return { success: true, message: "Translations saved successfully" };
  } catch (error) {
    console.error("Error saving translations:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to save translations",
      message: "Failed to save translations. Please try again.",
    };
  }
};

export default function B2BTranslation() {
  const { transformedData, shopLocales, b2bTranslationData, storeName } =
    useLoaderData() as {
      transformedData: any;
      shopLocales: any[];
      b2bTranslationData: any;
      storeName: string;
    };

  const navigation = useNavigation();
  const actionData = useActionData<{
    success: boolean;
    message?: string;
    error?: string;
  }>();
  const isSaving = navigation.state === "submitting";
  const [activeTab, setActiveTab] = useState<string>("campaign-pricing");
  const [activeLanguage, setActiveLanguage] = useState<string>("Default");
  const [openPopover, setOpenPopover] = useState(false);
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [translatingLanguage, setTranslatingLanguage] = useState<string>("");
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [initialSnapshot, setInitialSnapshot] = useState<string>("");
  const [defaultState, setDefaultState] = useState<any>({});

  const submit = useSubmit();

  const defaultTranslate = useMemo(
    () => ({
      campaignPricing:
        transformedData?.campaignPricing &&
        transformedData.campaignPricing.length > 0
          ? transformedData.campaignPricing
          : dataDefaultB2BTranslate.translations.Default.campaignPricing,
      netTerms:
        transformedData?.netTerms && transformedData.netTerms.length > 0
          ? transformedData.netTerms
          : dataDefaultB2BTranslate.translations.Default.netTerms,
      quickOrderForm:
        transformedData?.quickOrderForm &&
        transformedData.quickOrderForm.length > 0
          ? transformedData.quickOrderForm
          : dataDefaultB2BTranslate.translations.Default.quickOrderForm,
      taxSettings:
        transformedData?.taxSettings && transformedData.taxSettings.length > 0
          ? transformedData.taxSettings
          : dataDefaultB2BTranslate.translations.Default.taxSettings,
    }),
    [transformedData],
  );

  // Local state replacing react-hook-form
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(() => {
    const initial = Array.isArray(b2bTranslationData?.[0]?.language)
      ? b2bTranslationData[0].language.filter((locale: string) =>
          shopLocales.some((shopLocale: any) => shopLocale.locale === locale),
        )
      : [];
    return initial;
  });

  type SectionValues = {
    campaignPricing: any[];
    netTerms: any[];
    quickOrderForm: any[];
    taxSettings: any[];
    isDifferent?: boolean;
    _defaultSnapshot?: string;
  };

  type TranslationsState = Record<string, SectionValues>;

  const [translationsState, setTranslationsState] = useState<TranslationsState>(
    () => {
      const existing = b2bTranslationData?.[0]?.translations || {};
      const existingLanguages = Object.keys(existing);
      const unpublishedLanguages = existingLanguages.filter(
        (locale) =>
          !shopLocales.some((shopLocale) => {
            if (shopLocale.primary && locale === "Default") {
              return true;
            }
            return shopLocale.locale === locale;
          }),
      );
      unpublishedLanguages.forEach((locale) => {
        delete existing[locale];
      });

      const start: TranslationsState = { ...existing } as any;
      start.Default = {
        ...(existing.Default
          ? JSON.parse(JSON.stringify(existing.Default))
          : defaultTranslate),
        isDifferent: false,
      } as any;
      return start;
    },
  );

  const initialSnapshotRef = useRef<string>("");

  // Map translation section keys to tab ids (kept for validator compatibility)
  // const sectionKeyToTab: Record<string, string> = {
  //   campaignPricing: "campaign-pricing",
  //   netTerms: "net-terms",
  //   quickOrderForm: "quick-order-form",
  //   taxSettings: "tax-settings",
  // };

  // Keep active language consistent with selection
  useEffect(() => {
    if (selectedLanguages.length <= 0) {
      setActiveLanguage("Default");
      return;
    }
    if (
      activeLanguage !== "Default" &&
      !selectedLanguages.includes(activeLanguage)
    ) {
      setActiveLanguage("Default");
    }
  }, [selectedLanguages, activeLanguage]);

  useEffect(() => {
    setDefaultState({
      selectedLanguages: (() => {
        const initial = Array.isArray(b2bTranslationData?.[0]?.language)
          ? b2bTranslationData[0].language
          : [];
        return JSON.parse(JSON.stringify(initial));
      })(),
      translationsState: (() => {
        const existing = b2bTranslationData?.[0]?.translations || {};

        const start: TranslationsState = { ...existing } as any;
        start.Default = {
          ...(existing.Default
            ? JSON.parse(JSON.stringify(existing.Default))
            : defaultTranslate),
          isDifferent: false,
        } as any;

        return JSON.parse(JSON.stringify(start));
      })(),
    });
  }, []);
  useEffect(() => {
    // Don't modify translationsState if we've just completed a save
    if (justCompletedSave.current) {
      return;
    }

    try {
      const savedDefault = b2bTranslationData?.[0]?.translations?.Default;
      let isDefaultDifferent = false;

      if (savedDefault) {
        try {
          const savedData = {
            campaignPricing: Array.isArray(savedDefault.campaignPricing)
              ? savedDefault.campaignPricing
              : [],
            netTerms: Array.isArray(savedDefault.netTerms)
              ? savedDefault.netTerms
              : [],
            quickOrderForm: Array.isArray(savedDefault.quickOrderForm)
              ? savedDefault.quickOrderForm
              : [],
            taxSettings: Array.isArray(savedDefault.taxSettings)
              ? savedDefault.taxSettings
              : [],
          };

          const defaultData = {
            campaignPricing: defaultTranslate.campaignPricing || [],
            netTerms: defaultTranslate.netTerms || [],
            quickOrderForm: defaultTranslate.quickOrderForm || [],
            taxSettings: defaultTranslate.taxSettings || [],
          };

          isDefaultDifferent =
            JSON.stringify(savedData) !== JSON.stringify(defaultData);
        } catch (jsonError) {
          console.warn("Failed to compare translation data:", jsonError);
          isDefaultDifferent = true;
        }
      }

      setTranslationsState((prev) => {
        const updated: TranslationsState = { ...prev };
        Object.keys(updated || {}).forEach((lang) => {
          if (lang === "Default") return;
          if (isDefaultDifferent && updated[lang]) {
            updated[lang] = { ...updated[lang], isDifferent: true };
          }
        });
        updated.Default = { ...defaultTranslate, isDifferent: false } as any;
        return updated;
      });

      setSelectedLanguages(
        Array.isArray(b2bTranslationData?.[0]?.language)
          ? b2bTranslationData[0].language.filter((locale: string) =>
              shopLocales.some(
                (shopLocale: any) => shopLocale.locale === locale,
              ),
            )
          : [],
      );
    } catch (error) {
      console.error("Error processing translation data:", error);
      setTranslationsState({
        Default: { ...defaultTranslate, isDifferent: false } as any,
      });
      setSelectedLanguages([]);
    }
  }, [b2bTranslationData, defaultTranslate]);

  const scrollToErrorField = (fieldName: string, errorInfo: any) => {
    setTimeout(() => {
      if (errorInfo?.section !== undefined) {
        const event = new CustomEvent("forceOpenSection", {
          detail: { tab: errorInfo.tab, section: errorInfo.section },
        });
        window.dispatchEvent(event);
      }

      setTimeout(() => {
        const fieldId = fieldName
          .replace("translations.", "field-")
          .replace(/\./g, "-");
        const fieldWrapper = document.getElementById(fieldId);

        if (fieldWrapper) {
          fieldWrapper.scrollIntoView({ behavior: "smooth", block: "center" });

          const input = fieldWrapper.querySelector(
            "input, textarea",
          ) as HTMLElement;
          if (input) {
            setTimeout(() => input.focus(), 100);
          }
        }
      }, 200);
    }, 300);
  };

  const onSubmit = (data: any) => {
    try {
      if (!data || !data.translations) {
        throw new Error("No translation data to save");
      }

      const validationResult = validateB2BData(data);
      if (!validationResult.success && validationResult.allErrors) {
        const allErrors = validationResult.allErrors;
        const firstError = validationResult.firstError!;

        // Structured logging for validation
        try {
          console.warn("[Translation Save] Validation failed");
          console.info("[Translation Save] First error:", firstError);
          if (Array.isArray(allErrors) && allErrors.length > 0) {
            console.table(
              allErrors.map((e) => ({
                field: e.field,
                message: e.message,
                language: e.language,
                tab: e.tab,
                section: e.section ?? "-",
              })),
            );
          }
        } catch {
          console.error("Failed to log validation errors:", allErrors);
        }

        const errorMap: Record<string, string> = {};
        allErrors.forEach((error) => {
          errorMap[error.field] = error.message;
        });
        setValidationErrors(errorMap);
        setActiveLanguage(firstError.language);
        setActiveTab(firstError.tab);
        scrollToErrorField(firstError.field, firstError);
        return;
      }

      setValidationErrors({});

      setDefaultState({
        selectedLanguages: JSON.parse(JSON.stringify(selectedLanguages)),
        translationsState: JSON.parse(JSON.stringify(translationsState)),
      });

      const formData = new FormData();
      formData.append("action", "save");
      // Include isDifferent and _defaultSnapshot so backend can retain change markers
      formData.append("data", JSON.stringify(data));

      // Set flag to indicate we're about to save
      justCompletedSave.current = true;

      submit(formData, {
        method: "post",
      });

      setInitialSnapshot(
        JSON.stringify({
          language: selectedLanguages,
          translations: translationsState,
        }),
      );
    } catch (error) {
      console.error("Submit error: ", error);
      if (typeof window !== "undefined" && (window as any).shopify?.toast) {
        (window as any).shopify.toast.show(
          "Save failed! Please check your data and try again.",
          { isError: true },
        );
      }
    }
  };

  const handleDiscard = () => {
    // Reset to initial loader state
    setTranslationsState(
      JSON.parse(JSON.stringify(defaultState.translationsState)),
    );
    setSelectedLanguages(
      JSON.parse(JSON.stringify(defaultState.selectedLanguages)),
    );
    setActiveTab("campaign-pricing");
    setActiveLanguage("Default");
    setValidationErrors({});
    // Reset dirty state
    setIsDirty(false);
  };

  const defaultValue = translationsState.Default;

  // Keep a serialized snapshot of current Default for comparisons
  const serializeDefault = (d: any) => {
    try {
      const data = {
        campaignPricing: Array.isArray(d?.campaignPricing)
          ? d.campaignPricing
          : [],
        netTerms: Array.isArray(d?.netTerms) ? d.netTerms : [],
        quickOrderForm: Array.isArray(d?.quickOrderForm)
          ? d.quickOrderForm
          : [],
        taxSettings: Array.isArray(d?.taxSettings) ? d.taxSettings : [],
      };
      const result = JSON.stringify(data);
      return result;
    } catch (error) {
      console.error("serializeDefault error:", error);
      return "";
    }
  };

  const deepEqual = (a: any, b: any) => {
    try {
      return JSON.stringify(a) === JSON.stringify(b);
    } catch {
      return false;
    }
  };

  const hasCompleteTranslation = (languageData: any) => {
    if (!languageData || typeof languageData !== "object") return false;

    // Check if any section has meaningful translations
    const sections = [
      "campaignPricing",
      "netTerms",
      "quickOrderForm",
      "taxSettings",
    ];

    for (const section of sections) {
      const items = languageData[section];
      if (Array.isArray(items) && items.length > 0) {
        // Check if at least one item in this section has non-empty translations
        const hasContent = items.some((item: any) => {
          if (!item || typeof item !== "object") return false;

          // For each section, check relevant fields
          switch (section) {
            case "campaignPricing":
              return item.discountRange || item.unitPrice || item.discount;
            case "netTerms":
              return (
                item.contactInformation || item.shippingAddress || item.subtotal
              );
            case "quickOrderForm":
              return item.searchProduct || item.productName || item.addToCart;
            case "taxSettings":
              return item.priceExcludeTax || item.priceIncludeTax;
            default:
              return false;
          }
        });

        if (hasContent) return true;
      }
    }

    return false;
  };

  const stripLocalMeta = (langObj: any) => {
    if (!langObj || typeof langObj !== "object") return langObj;
    const {
      isDifferent: _omitIsDifferent,
      _defaultSnapshot: _omitSnapshot,
      ...rest
    } = langObj;
    return rest;
  };

  const setTranslationIfChanged = (lang: string, nextPayload: any) => {
    const current = translationsState[lang];
    const changed = !deepEqual(
      stripLocalMeta(current),
      stripLocalMeta(nextPayload),
    );
    if (!changed) return;
    setTranslationsState((prev) => ({ ...prev, [lang]: nextPayload }));
  };

  const currentDefaultSnapshotRef = useRef<string>("");
  useEffect(() => {
    currentDefaultSnapshotRef.current = serializeDefault(defaultValue);
  }, [defaultValue]);

  const getTranslateByLanguage = async (
    targetLanguage: string,
    defaultValue: any,
  ) => {
    try {
      if (!targetLanguage || targetLanguage === "Default") {
        return null;
      }

      // Set loading state
      setIsTranslating(true);
      setTranslatingLanguage(targetLanguage);

      if (!defaultValue || typeof defaultValue !== "object") {
        throw new Error(
          `Invalid defaultValue structure for language: ${targetLanguage}`,
        );
      }

      // Translate Campaign Pricing
      let campaignPricing = [];
      try {
        const campaignPricingArray = Array.isArray(defaultValue.campaignPricing)
          ? defaultValue.campaignPricing
          : [];
        const campaignPricingPromises = campaignPricingArray.map(
          async (value: any) => {
            try {
              if (!value || typeof value !== "object") {
                console.warn("Invalid campaign pricing item:", value);
                return null;
              }

              const translatePromises = [];
              if (
                value.discountRange &&
                typeof value.discountRange === "string"
              ) {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.discountRange,
                    targetLanguage,
                  ),
                );
              }
              if (value.unitPrice && typeof value.unitPrice === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.unitPrice,
                    targetLanguage,
                  ),
                );
              }
              if (value.discount && typeof value.discount === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(value.discount, targetLanguage),
                );
              }

              const results = await Promise.all(translatePromises);
              let resultIndex = 0;

              return {
                ...value,
                discountRange: value.discountRange
                  ? results[resultIndex++] || value.discountRange
                  : value.discountRange,
                unitPrice: value.unitPrice
                  ? results[resultIndex++] || value.unitPrice
                  : value.unitPrice,
                discount: value.discount
                  ? results[resultIndex++] || value.discount
                  : value.discount,
              };
            } catch (itemError) {
              console.error(
                `Failed to translate campaign pricing item:`,
                itemError,
              );
              return value;
            }
          },
        );

        const results = await Promise.all(campaignPricingPromises);
        campaignPricing = results.filter((item) => item !== null);
      } catch (campaignPricingError) {
        console.error(
          "Failed to translate campaign pricing:",
          campaignPricingError,
        );
        campaignPricing = Array.isArray(defaultValue.campaignPricing)
          ? defaultValue.campaignPricing
          : [];
      }

      // Translate Net Terms
      let netTerms = [];
      try {
        const netTermsArray = Array.isArray(defaultValue.netTerms)
          ? defaultValue.netTerms
          : [];
        const netTermsPromises = netTermsArray.map(async (value: any) => {
          try {
            if (!value || typeof value !== "object") {
              console.warn("Invalid net terms item:", value);
              return null;
            }

            const fieldsToTranslate = [
              "contactInformation",
              "shippingAddress",
              "shippingMethod",
              "subtotal",
              "discounts",
              "shipping",
              "calculatedAtNextStep",
              "tax",
              "total",
              "confirmationHeading",
              "orderNumberLabel",
              "confirmationMessage",
              "payLater",
              "continue",
              "back",
              "confirm",
              "paymentDueOn",
            ];

            let translatePromises = fieldsToTranslate
              .filter(
                (field) => value[field] && typeof value[field] === "string",
              )
              .map((field) =>
                translateTextWithPlaceholders(value[field], targetLanguage),
              );
            // translatePromises.push(
            //   translateTextWithPlaceholders("A file is too large. Max size is 20MB.", targetLanguage),
            // );
            // translatePromises.push(
            //   translateTextWithPlaceholders("The total size of the files is too large. Max size is 50MB.", targetLanguage),
            // );
            // translatePromises.push(
            //   translateTextWithPlaceholders("Click to upload or drag and drop", targetLanguage),
            // );
            const results = await Promise.all(translatePromises);
            let resultIndex = 0;

            const translatedItem = { ...value };
            fieldsToTranslate.forEach((field) => {
              if (value[field] && typeof value[field] === "string") {
                translatedItem[field] = results[resultIndex++] || value[field];
              }
            });

            return translatedItem;
          } catch (itemError) {
            console.error(`Failed to translate net terms item:`, itemError);
            return value;
          }
        });

        const results = await Promise.all(netTermsPromises);
        netTerms = results.filter((item) => item !== null);
      } catch (netTermsError) {
        console.error("Failed to translate net terms:", netTermsError);
        netTerms = Array.isArray(defaultValue.netTerms)
          ? defaultValue.netTerms
          : [];
      }

      // Translate Quick Order Form
      let quickOrderForm = [];
      try {
        const quickOrderFormArray = Array.isArray(defaultValue.quickOrderForm)
          ? defaultValue.quickOrderForm
          : [];
        const quickOrderFormPromises = quickOrderFormArray.map(
          async (value: any) => {
            try {
              if (!value || typeof value !== "object") {
                console.warn("Invalid quick order form item:", value);
                return null;
              }

              const translatePromises = [];
              // Search fields
              if (
                value.searchProduct &&
                typeof value.searchProduct === "string"
              ) {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.searchProduct,
                    targetLanguage,
                  ),
                );
              }
              if (
                value.noResultsTitle &&
                typeof value.noResultsTitle === "string"
              ) {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.noResultsTitle,
                    targetLanguage,
                  ),
                );
              }
              if (
                value.noResultsSubtitle &&
                typeof value.noResultsSubtitle === "string"
              ) {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.noResultsSubtitle,
                    targetLanguage,
                  ),
                );
              }

              // Filter Collection
              if (
                value.allSpecificProduct &&
                typeof value.allSpecificProduct === "string"
              ) {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.allSpecificProduct,
                    targetLanguage,
                  ),
                );
              }
              if (
                value.allCollections &&
                typeof value.allCollections === "string"
              ) {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.allCollections,
                    targetLanguage,
                  ),
                );
              }
              if (
                value.searchCollection &&
                typeof value.searchCollection === "string"
              ) {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.searchCollection,
                    targetLanguage,
                  ),
                );
              }

              // Product info fields
              if (value.image && typeof value.image === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(value.image, targetLanguage),
                );
              }
              if (value.productName && typeof value.productName === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.productName,
                    targetLanguage,
                  ),
                );
              }
              if (value.stock && typeof value.stock === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(value.stock, targetLanguage),
                );
              }
              if (
                value.originalPrice &&
                typeof value.originalPrice === "string"
              ) {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.originalPrice,
                    targetLanguage,
                  ),
                );
              }
              if (value.price && typeof value.price === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(value.price, targetLanguage),
                );
              }
              if (value.productSKU && typeof value.productSKU === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.productSKU,
                    targetLanguage,
                  ),
                );
              }
              if (value.quantity && typeof value.quantity === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(value.quantity, targetLanguage),
                );
              }
              if (
                value.selectVariant &&
                typeof value.selectVariant === "string"
              ) {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.selectVariant,
                    targetLanguage,
                  ),
                );
              }
              if (value.variant && typeof value.variant === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(value.variant, targetLanguage),
                );
              }
              if (value.cartTotal && typeof value.cartTotal === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.cartTotal,
                    targetLanguage,
                  ),
                );
              }
              if (value.total && typeof value.total === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(value.total, targetLanguage),
                );
              }

              // Button fields
              if (value.addToCart && typeof value.addToCart === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.addToCart,
                    targetLanguage,
                  ),
                );
              }
              if (value.checkout && typeof value.checkout === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(value.checkout, targetLanguage),
                );
              }
              if (
                value.chooseVariant &&
                typeof value.chooseVariant === "string"
              ) {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.chooseVariant,
                    targetLanguage,
                  ),
                );
              }
              if (value.confirm && typeof value.confirm === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(value.confirm, targetLanguage),
                );
              }
              if (value.cancel && typeof value.cancel === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(value.cancel, targetLanguage),
                );
              }
              if (value.removeAll && typeof value.removeAll === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.removeAll,
                    targetLanguage,
                  ),
                );
              }
              if (value.previous && typeof value.previous === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(value.previous, targetLanguage),
                );
              }
              if (value.next && typeof value.next === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(value.next, targetLanguage),
                );
              }

              // Notification fields
              if (value.available && typeof value.available === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.available,
                    targetLanguage,
                  ),
                );
              }
              if (value.outOfStock && typeof value.outOfStock === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.outOfStock,
                    targetLanguage,
                  ),
                );
              }
              if (
                value.itemsSelected &&
                typeof value.itemsSelected === "string"
              ) {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.itemsSelected,
                    targetLanguage,
                  ),
                );
              }
              if (
                value.variantsSelected &&
                typeof value.variantsSelected === "string"
              ) {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.variantsSelected,
                    targetLanguage,
                  ),
                );
              }
              if (value.loading && typeof value.loading === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(value.loading, targetLanguage),
                );
              }
              if (value.adding && typeof value.adding === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(value.adding, targetLanguage),
                );
              }

              // Message limit fields
              if (value.minQuantity && typeof value.minQuantity === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.minQuantity,
                    targetLanguage,
                  ),
                );
              }
              if (value.maxQuantity && typeof value.maxQuantity === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.maxQuantity,
                    targetLanguage,
                  ),
                );
              }
              if (value.minAmount && typeof value.minAmount === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.minAmount,
                    targetLanguage,
                  ),
                );
              }
              if (value.maxAmount && typeof value.maxAmount === "string") {
                translatePromises.push(
                  translateTextWithPlaceholders(
                    value.maxAmount,
                    targetLanguage,
                  ),
                );
              }

              const results = await Promise.all(translatePromises);
              let resultIndex = 0;

              return {
                ...value,
                // Search fields
                searchProduct: value.searchProduct
                  ? results[resultIndex++] || value.searchProduct
                  : value.searchProduct,
                noResultsTitle: value.noResultsTitle
                  ? results[resultIndex++] || value.noResultsTitle
                  : value.noResultsTitle,
                noResultsSubtitle: value.noResultsSubtitle
                  ? results[resultIndex++] || value.noResultsSubtitle
                  : value.noResultsSubtitle,

                // Filter Collection
                allSpecificProduct: value.allSpecificProduct
                  ? results[resultIndex++] || value.allSpecificProduct
                  : value.allSpecificProduct,
                allCollections: value.allCollections
                  ? results[resultIndex++] || value.allCollections
                  : value.allCollections,
                searchCollection: value.searchCollection
                  ? results[resultIndex++] || value.searchCollection
                  : value.searchCollection,

                // Product info fields
                image: value.image
                  ? results[resultIndex++] || value.image
                  : value.image,
                productName: value.productName
                  ? results[resultIndex++] || value.productName
                  : value.productName,
                stock: value.stock
                  ? results[resultIndex++] || value.stock
                  : value.stock,
                originalPrice: value.originalPrice
                  ? results[resultIndex++] || value.originalPrice
                  : value.originalPrice,
                price: value.price
                  ? results[resultIndex++] || value.price
                  : value.price,
                productSKU: value.productSKU
                  ? results[resultIndex++] || value.productSKU
                  : value.productSKU,
                quantity: value.quantity
                  ? results[resultIndex++] || value.quantity
                  : value.quantity,
                selectVariant: value.selectVariant
                  ? results[resultIndex++] || value.selectVariant
                  : value.selectVariant,
                variant: value.variant
                  ? results[resultIndex++] || value.variant
                  : value.variant,
                cartTotal: value.cartTotal
                  ? results[resultIndex++] || value.cartTotal
                  : value.cartTotal,
                total: value.total
                  ? results[resultIndex++] || value.total
                  : value.total,

                // Button fields
                addToCart: value.addToCart
                  ? results[resultIndex++] || value.addToCart
                  : value.addToCart,
                checkout: value.checkout
                  ? results[resultIndex++] || value.checkout
                  : value.checkout,
                chooseVariant: value.chooseVariant
                  ? results[resultIndex++] || value.chooseVariant
                  : value.chooseVariant,
                confirm: value.confirm
                  ? results[resultIndex++] || value.confirm
                  : value.confirm,
                cancel: value.cancel
                  ? results[resultIndex++] || value.cancel
                  : value.cancel,
                removeAll: value.removeAll
                  ? results[resultIndex++] || value.removeAll
                  : value.removeAll,
                previous: value.previous
                  ? results[resultIndex++] || value.previous
                  : value.previous,
                next: value.next
                  ? results[resultIndex++] || value.next
                  : value.next,

                // Notification fields
                available: value.available
                  ? results[resultIndex++] || value.available
                  : value.available,
                outOfStock: value.outOfStock
                  ? results[resultIndex++] || value.outOfStock
                  : value.outOfStock,
                itemsSelected: value.itemsSelected
                  ? results[resultIndex++] || value.itemsSelected
                  : value.itemsSelected,
                variantsSelected: value.variantsSelected
                  ? results[resultIndex++] || value.variantsSelected
                  : value.variantsSelected,
                loading: value.loading
                  ? results[resultIndex++] || value.loading
                  : value.loading,
                adding: value.adding
                  ? results[resultIndex++] || value.adding
                  : value.adding,
                // Message limit fields
                minQuantity: value.minQuantity
                  ? results[resultIndex++] || value.minQuantity
                  : value.minQuantity,
                maxQuantity: value.maxQuantity
                  ? results[resultIndex++] || value.maxQuantity
                  : value.maxQuantity,
                minAmount: value.minAmount
                  ? results[resultIndex++] || value.minAmount
                  : value.minAmount,
                maxAmount: value.maxAmount
                  ? results[resultIndex++] || value.maxAmount
                  : value.maxAmount,
              };
            } catch (itemError) {
              console.error(
                `Failed to translate quick order form item:`,
                itemError,
              );
              return value;
            }
          },
        );

        const results = await Promise.all(quickOrderFormPromises);
        quickOrderForm = results.filter((item) => item !== null);
      } catch (quickOrderFormError) {
        console.error(
          "Failed to translate quick order form:",
          quickOrderFormError,
        );
        quickOrderForm = Array.isArray(defaultValue.quickOrderForm)
          ? defaultValue.quickOrderForm
          : [];
      }

      // Translate Tax Settings (including tax exemption texts)
      let taxSettings = [];
      try {
        const taxSettingsArray = Array.isArray(defaultValue.taxSettings)
          ? defaultValue.taxSettings
          : [];
        const taxSettingsPromises = taxSettingsArray.map(async (value: any) => {
          try {
            if (!value || typeof value !== "object") {
              console.warn("Invalid tax settings item:", value);
              return null;
            }

            const fieldsToTranslate = [
              "priceExcludeTax",
              "priceIncludeTax",
              "taxExemption",
              "taxExemptionSubtitle",
              "taxExemptionVatPlaceholder",
              "taxExemptionVatPlaceholderOptional",
              "taxExemptionValidated",
              "taxExemptionVatRequired",
            ] as const;

            const translatePromises = fieldsToTranslate
              .filter(
                (field) => value[field] && typeof value[field] === "string",
              )
              .map((field) =>
                translateTextWithPlaceholders(value[field], targetLanguage),
              );

            const results = await Promise.all(translatePromises);
            let resultIndex = 0;

            const translatedItem = { ...value };
            fieldsToTranslate.forEach((field) => {
              if (value[field] && typeof value[field] === "string") {
                translatedItem[field] =
                  results[resultIndex++] || value[field];
              }
            });

            return translatedItem;
          } catch (itemError) {
            console.error(`Failed to translate tax settings item:`, itemError);
            return value;
          }
        });

        const results = await Promise.all(taxSettingsPromises);
        taxSettings = results.filter((item) => item !== null);
      } catch (taxSettingsError) {
        console.error("Failed to translate tax settings:", taxSettingsError);
        taxSettings = Array.isArray(defaultValue.taxSettings)
          ? defaultValue.taxSettings
          : [];
      }

      return {
        campaignPricing,
        netTerms,
        quickOrderForm,
        taxSettings,
      };
    } catch (error) {
      console.error(
        `Failed to translate to language ${targetLanguage}:`,
        error,
      );

      return {
        campaignPricing: Array.isArray(defaultValue?.campaignPricing)
          ? defaultValue.campaignPricing
          : [],
        netTerms: Array.isArray(defaultValue?.netTerms)
          ? defaultValue.netTerms
          : [],
        quickOrderForm: Array.isArray(defaultValue?.quickOrderForm)
          ? defaultValue.quickOrderForm
          : [],
        taxSettings: Array.isArray(defaultValue?.taxSettings)
          ? defaultValue.taxSettings
          : [],
      };
    } finally {
      // Clear loading state
      setIsTranslating(false);
      setTranslatingLanguage("");
      // Clear validation errors after translation
      setValidationErrors({});
    }
  };

  // const allLanguages = useMemo(() => ["Default", ...selectedLanguages], [selectedLanguages]);

  // Handle language selection changes from Popover
  const handleSelectedLanguagesChange = async (langs: string[]) => {
    const prev = selectedLanguages;

    setSelectedLanguages(langs);
    // Clear validation errors when starting translation
    setValidationErrors({});

    const newlyAdded = langs.filter(
      (l) => l !== "Default" && !prev.includes(l),
    );

    const newlyRemoved = prev.filter(
      (l) => l !== "Default" && !langs.includes(l),
    );

    if (newlyAdded.length > 0) {
      try {
        // Filter to only translate languages that don't have complete translations
        const languagesToTranslate = newlyAdded.filter((lang) => {
          const existingLangData = translationsState[lang];
          return !hasCompleteTranslation(existingLangData);
        });

        if (languagesToTranslate.length === 0) {
          return;
        }

        const results = await Promise.all(
          languagesToTranslate.map(async (lang) => {
            try {
              const result = await getTranslateByLanguage(lang, defaultValue);
              return { lang, result, success: true };
            } catch (error) {
              console.error(`Translation failed for ${lang}:`, error);
              return { lang, result: null, success: false } as const;
            }
          }),
        );
        const snapshot = serializeDefault(defaultValue);
        setTranslationsState((prevState) => {
          const nextState = { ...prevState } as TranslationsState;

          // Handle newly removed languages - ensure they're deleted
          newlyRemoved.forEach((lang) => {
            delete nextState[lang];
          });

          results.forEach(({ lang, result, success }) => {
            if (success && result) {
              nextState[lang] = {
                campaignPricing: result.campaignPricing,
                netTerms: result.netTerms,
                quickOrderForm: result.quickOrderForm,
                taxSettings: result.taxSettings,
                isDifferent: false,
                _defaultSnapshot: snapshot,
              };
            } else {
              // For failed translations, create empty translation structure
              nextState[lang] = {
                campaignPricing: (defaultValue?.campaignPricing || []).map(
                  (item: any) => ({
                    ...item,
                    discountRange: "",
                    unitPrice: "",
                    discount: "",
                  }),
                ),
                netTerms: (defaultValue?.netTerms || []).map((item: any) => ({
                  ...item,
                  payLater: "",
                  continue: "",
                  back: "",
                  confirm: "",
                })),
                quickOrderForm: (defaultValue?.quickOrderForm || []).map(
                  (item: any) => ({
                    ...item,
                    addToCart: "",
                    checkout: "",
                    chooseVariant: "",
                    confirm: "",
                    outOfStock: "",
                    itemsSelected: "",
                  }),
                ),
                taxSettings: (defaultValue?.taxSettings || []).map(
                  (item: any) => ({
                    ...item,
                    priceExcludeTax: "",
                    priceIncludeTax: "",
                    taxExemption: "",
                    taxExemptionSubtitle: "",
                    taxExemptionVatPlaceholder: "",
                    taxExemptionVatPlaceholderOptional: "",
                    taxExemptionValidated: "",
                    taxExemptionVatRequired: "",
                  }),
                ),
                isDifferent: false,
                _defaultSnapshot: snapshot,
              };
            }
          });

          // Also handle languages that were in newlyAdded but already had complete translations
          newlyAdded.forEach((lang) => {
            if (!languagesToTranslate.includes(lang)) {
              // Update snapshot for existing complete translations
              if (
                nextState[lang] &&
                nextState[lang]._defaultSnapshot !== snapshot
              ) {
                nextState[lang] = {
                  ...nextState[lang],
                  _defaultSnapshot: snapshot,
                };
              }
            }
          });

          return nextState;
        });

        // Trigger dirty state check after all state changes

        if (results.some((r) => !r.success)) {
          if (typeof window !== "undefined" && (window as any).shopify?.toast) {
            (window as any).shopify.toast.show(
              "Some translations failed. Please translate manually.",
              { isError: true },
            );
          }
        }
      } catch (e) {
        console.error("Batch translation failed:", e);
        if (typeof window !== "undefined" && (window as any).shopify?.toast) {
          (window as any).shopify.toast.show(
            "Translation failed. Please try again.",
            { isError: true },
          );
        }
      }
    }
    if (newlyRemoved.length > 0) {
      setTranslationsState((prev) => {
        const next = { ...prev } as TranslationsState;
        newlyRemoved.forEach((lang) => {
          delete next[lang];
        });
        return next;
      });
    }
  };

  // Whenever Default changes, mark languages as different if their stored snapshot differs
  useEffect(() => {
    // Don't modify translationsState if we've just completed a save
    if (justCompletedSave.current) {
      return;
    }

    const snapshotNow = serializeDefault(defaultValue);
    setTranslationsState((prev) => {
      const next = { ...prev } as TranslationsState;
      Object.keys(next || {}).forEach((lang) => {
        if (lang === "Default") return;
        const langData = next[lang];
        if (!langData) return;
        const lastSnapshot = langData._defaultSnapshot as string | undefined;
        const needsUpdate = lastSnapshot !== snapshotNow;
        if (needsUpdate) {
          next[lang] = {
            ...langData,
            isDifferent: true,
          };
        }
      });
      return next;
    });
  }, [defaultValue]);

  useEffect(() => {
    if (activeLanguage !== "Default") {
      const currentLanguage = translationsState[activeLanguage];
      const snapShotDefault = currentLanguage?._defaultSnapshot;

      const isChanged = compareObject(
        currentLanguage,
        JSON.parse(snapShotDefault || "{}"),
      );

      if (isChanged) {
        // Update the current language to mark it as different from default
        handleSelectedLanguagesChange([activeLanguage]);
      }
    }
  }, [activeLanguage]);

  // Field update helper
  const setFieldValue = (
    language: string,
    fieldPath: string,
    value: string,
  ) => {
    setTranslationsState((prev) => {
      const next: any = { ...prev };
      const parts = fieldPath.split(".");
      // Ensure language exists
      if (!next[language]) return prev;
      let cursor = next[language];
      for (let i = 0; i < parts.length - 1; i++) {
        const key = parts[i];
        cursor = cursor[key];
      }
      const last = parts[parts.length - 1];
      cursor[last] = value;

      // If this is a change to Default language, mark all other languages as different
      if (language === "Default") {
        Object.keys(next).forEach((lang) => {
          if (lang !== "Default" && next[lang]) {
            next[lang] = {
              ...next[lang],
            };
          }
        });
      }

      return next;
    });
    // Trigger dirty state check after field update
  };

  // Function to strip metadata fields that shouldn't affect dirty state
  const stripMetadata = (obj: any) => {
    if (!obj || typeof obj !== "object") return obj;

    const stripped = { ...obj };
    if (stripped.translations) {
      stripped.translations = { ...stripped.translations };
      Object.keys(stripped.translations).forEach((lang) => {
        if (
          stripped.translations[lang] &&
          typeof stripped.translations[lang] === "object"
        ) {
          stripped.translations[lang] = { ...stripped.translations[lang] };
          // Remove metadata fields
          delete stripped.translations[lang]._defaultSnapshot;
          delete stripped.translations[lang].isDifferent;
        }
      });
    }
    return stripped;
  };

  // Function to check and update dirty state
  const checkAndUpdateDirtyState = () => {
    // Don't check dirty state until initialization is complete
    const current = {
      language: selectedLanguages,
      translations: translationsState,
    };

    try {
      // Strip metadata fields before comparison

      if (initialSnapshot) {
        const strippedCurrent = stripMetadata(current);
        const strippedInitial = stripMetadata(JSON.parse(initialSnapshot));
        const isCurrentlyDirty = !compareObject(
          strippedCurrent,
          strippedInitial,
        );

        setIsDirty(isCurrentlyDirty);
      }
    } catch (error) {
      console.log("Error comparing states:", error);
      setIsDirty(true);
    }
  };

  // Update dirty state whenever selectedLanguages or translationsState changes
  useEffect(() => {
    checkAndUpdateDirtyState();
  }, [selectedLanguages, translationsState, initialSnapshot]);

  // Initialize initial snapshot once after data read

  // Track if we just completed a save operation
  const justCompletedSave = useRef(false);

  // Update initial snapshot after successful save using actionData
  useEffect(() => {
    if (
      actionData?.success &&
      navigation.state === "idle" &&
      justCompletedSave.current
    ) {
      // Save completed successfully, update the initial snapshot
      const current = {
        language: selectedLanguages,
        translations: translationsState,
      };
      try {
        initialSnapshotRef.current = JSON.stringify(current);

        // Reset dirty state after successful save
        setIsDirty(false);

        // Show success toast
        if (typeof window !== "undefined" && (window as any).shopify?.toast) {
          (window as any).shopify.toast.show(
            actionData.message || "Translations saved successfully",
            { isError: false },
          );
        }

        // Reset the flag after a short delay to prevent other effects from modifying state
        setTimeout(() => {
          justCompletedSave.current = false;
        }, 100);
      } catch {
        console.error("Failed to update initial snapshot");
        justCompletedSave.current = false;
      }
    }

    // Handle save errors
    if (actionData?.success === false && navigation.state === "idle") {
      justCompletedSave.current = false;
      if (typeof window !== "undefined" && (window as any).shopify?.toast) {
        (window as any).shopify.toast.show(
          actionData.error || "Failed to save translations",
          { isError: true },
        );
      }
    }
  }, [actionData, navigation.state, selectedLanguages, translationsState]);

  useEffect(() => {
    const current = {
      language: selectedLanguages,
      translations: translationsState,
    };
    setInitialSnapshot(JSON.stringify(current));
  }, []);
  // Build data payload from local state
  const buildSavePayload = () => {
    // Filter translationsState to only include selected languages
    const filteredTranslations: any = { Default: translationsState.Default };
    selectedLanguages.forEach((lang) => {
      if (translationsState[lang]) {
        filteredTranslations[lang] = translationsState[lang];
      }
    });

    const payload = {
      language: selectedLanguages,
      translations: filteredTranslations,
    };

    return payload;
  };

  return (
    <Page title="Translations">
      <BlockStack gap="400">
        <InlineStack gap={"200"}>
          <TabButton
            label="Default"
            onChangeTab={() => {
              setActiveLanguage("Default");
            }}
            active={activeLanguage === "Default"}
            disabled={isTranslating}
          />
          {selectedLanguages?.map((i, index) => {
            return (
              <TabButton
                key={index}
                label={
                  isTranslating && translatingLanguage === i
                    ? `${String(i).toUpperCase()} (Translating...)`
                    : String(i).toUpperCase()
                }
                onChangeTab={async () => {
                  try {
                    const existLanguage = translationsState[i];
                    const lastSnapshot = existLanguage?._defaultSnapshot as
                      | string
                      | undefined;
                    const snapshotNow = serializeDefault(defaultValue);
                    const shouldRetranslate =
                      i !== "Default" && lastSnapshot !== snapshotNow;

                    if (!existLanguage && i !== "Default") {
                      setActiveLanguage(i);
                      // Clear validation errors when starting translation
                      setValidationErrors({});
                      try {
                        const result = await getTranslateByLanguage(
                          i,
                          defaultValue,
                        );
                        if (result) {
                          setTranslationIfChanged(i, {
                            campaignPricing: result.campaignPricing || [],
                            netTerms: result.netTerms || [],
                            quickOrderForm: result.quickOrderForm || [],
                            taxSettings: result.taxSettings || [],
                            isDifferent: false,
                            _defaultSnapshot: snapshotNow,
                          });
                        } else {
                          console.warn(
                            `No translation result for language: ${i}`,
                          );
                        }
                      } catch (translateError) {
                        console.error(
                          `Failed to translate for language ${i}:`,
                          translateError,
                        );
                        if (
                          typeof window !== "undefined" &&
                          (window as any).shopify?.toast
                        ) {
                          (window as any).shopify.toast.show(
                            `Failed to translate to ${i.toUpperCase()}. Please try again.`,
                            { isError: true },
                          );
                        }
                      }
                    } else if (shouldRetranslate) {
                      setActiveLanguage(i);
                      // Clear validation errors when starting re-translation
                      setValidationErrors({});
                      try {
                        const result = await getTranslateByLanguage(
                          i,
                          defaultValue,
                        );
                        if (result) {
                          setTranslationIfChanged(i, {
                            campaignPricing: result.campaignPricing || [],
                            netTerms: result.netTerms || [],
                            quickOrderForm: result.quickOrderForm || [],
                            taxSettings: result.taxSettings || [],
                            isDifferent: false,
                            _defaultSnapshot: snapshotNow,
                          });
                        } else {
                          console.warn(
                            `No re-translation result for language: ${i}`,
                          );
                        }
                      } catch (retranslateError) {
                        console.error(
                          `Failed to re-translate for language ${i}:`,
                          retranslateError,
                        );
                        if (
                          typeof window !== "undefined" &&
                          (window as any).shopify?.toast
                        ) {
                          (window as any).shopify.toast.show(
                            `Failed to update translation for ${i.toUpperCase()}. Please try again.`,
                            { isError: true },
                          );
                        }
                      }
                    } else {
                      setActiveLanguage(i);
                    }
                  } catch (error) {
                    console.error(`Tab change error for language ${i}:`, error);
                    setActiveLanguage(i);
                  }
                }}
                active={activeLanguage === i}
                disabled={isTranslating}
              />
            );
          })}
          <PopoverCustom
            locales={shopLocales}
            openPopover={openPopover}
            setOpenPopover={setOpenPopover}
            selectedLanguages={selectedLanguages}
            onChangeSelectedLanguages={async (langs) => {
              await handleSelectedLanguagesChange(langs);
              setOpenPopover(false);
            }}
            storeName={storeName}
            setActiveLanguage={setActiveLanguage}
            disabled={isTranslating}
          />
        </InlineStack>
        <SaveBar open={isDirty}>
          <button
            variant="primary"
            onClick={() => onSubmit(buildSavePayload())}
            loading={isSaving ? "true" : undefined}
          >
            Save
          </button>
          <button onClick={handleDiscard}>Discard</button>
        </SaveBar>
        <Card>
          <InlineStack gap="200">
            <TabButton
              label="Pricing"
              onChangeTab={() => {
                setActiveTab("campaign-pricing");
              }}
              active={activeTab === "campaign-pricing"}
            />
            <TabButton
              label="Net terms"
              onChangeTab={() => {
                setActiveTab("net-terms");
              }}
              active={activeTab === "net-terms"}
            />
            <TabButton
              label="Quick order form"
              onChangeTab={() => {
                setActiveTab("quick-order-form");
              }}
              active={activeTab === "quick-order-form"}
            />
            <TabButton
              label="Tax settings"
              onChangeTab={() => {
                setActiveTab("tax-settings");
              }}
              active={activeTab === "tax-settings"}
            />
          </InlineStack>
          <Bleed marginInline="400">
            <Box paddingBlockStart="400" paddingBlockEnd="400">
              <Divider />
            </Box>
          </Bleed>

          {/* Loading indicator */}
          {isTranslating && (
            <Box paddingBlockStart="400" paddingBlockEnd="400">
              <InlineStack align="center" gap="200">
                <Spinner
                  accessibilityLabel="Translating content"
                  size="small"
                />
                <span>
                  Translating to {translatingLanguage.toUpperCase()}...
                </span>
              </InlineStack>
            </Box>
          )}

          {/* Render only the active tab and active language */}
          <div
            style={{
              display: isTranslating
                ? "none"
                : activeTab === "campaign-pricing"
                  ? "block"
                  : "none",
            }}
          >
            <CampaignPricing
              language={activeLanguage}
              values={
                translationsState[activeLanguage] || {
                  campaignPricing: [],
                  netTerms: [],
                  quickOrderForm: [],
                  taxSettings: [],
                }
              }
              onChange={(fieldPath: string, value: string) =>
                setFieldValue(activeLanguage, fieldPath, value)
              }
              validationErrors={validationErrors}
              onClearError={(fieldName: string) => {
                setValidationErrors((prev) => {
                  const newErrors = { ...prev } as Record<string, string>;
                  delete newErrors[fieldName];
                  return newErrors;
                });
              }}
            />
          </div>

          <div
            style={{
              display: isTranslating
                ? "none"
                : activeTab === "net-terms"
                  ? "block"
                  : "none",
            }}
          >
            <NetTerms
              language={activeLanguage}
              values={
                translationsState[activeLanguage] || {
                  campaignPricing: [],
                  netTerms: [],
                  quickOrderForm: [],
                  taxSettings: [],
                }
              }
              onChange={(fieldPath: string, value: string) =>
                setFieldValue(activeLanguage, fieldPath, value)
              }
              validationErrors={validationErrors}
              onClearError={(fieldName: string) => {
                setValidationErrors((prev) => {
                  const newErrors = { ...prev } as Record<string, string>;
                  delete newErrors[fieldName];
                  return newErrors;
                });
              }}
            />
          </div>

          <div
            style={{
              display: isTranslating
                ? "none"
                : activeTab === "quick-order-form"
                  ? "block"
                  : "none",
            }}
          >
            <QuickOrderForm
              language={activeLanguage}
              values={
                translationsState[activeLanguage] || {
                  campaignPricing: [],
                  netTerms: [],
                  quickOrderForm: [],
                  taxSettings: [],
                }
              }
              onChange={(fieldPath: string, value: string) =>
                setFieldValue(activeLanguage, fieldPath, value)
              }
              validationErrors={validationErrors}
              onClearError={(fieldName: string) => {
                setValidationErrors((prev) => {
                  const newErrors = { ...prev } as Record<string, string>;
                  delete newErrors[fieldName];
                  return newErrors;
                });
              }}
            />
          </div>

          <div
            style={{
              display: isTranslating
                ? "none"
                : activeTab === "tax-settings"
                  ? "block"
                  : "none",
            }}
          >
            <TaxSettings
              language={activeLanguage}
              values={
                translationsState[activeLanguage] || {
                  campaignPricing: [],
                  netTerms: [],
                  quickOrderForm: [],
                  taxSettings: [],
                }
              }
              onChange={(fieldPath: string, value: string) =>
                setFieldValue(activeLanguage, fieldPath, value)
              }
              validationErrors={validationErrors}
              onClearError={(fieldName: string) => {
                setValidationErrors((prev) => {
                  const newErrors = { ...prev } as Record<string, string>;
                  delete newErrors[fieldName];
                  return newErrors;
                });
              }}
            />
          </div>

          {/* Show skeleton loading for tab content when translating */}
          {isTranslating && (
            <Box paddingBlockStart="400">
              <BlockStack gap="300">
                <SkeletonBodyText lines={3} />
                <SkeletonBodyText lines={2} />
                <SkeletonBodyText lines={4} />
              </BlockStack>
            </Box>
          )}
        </Card>
      </BlockStack>
      <br />
      <br />
    </Page>
  );
}

import { gidPrefix } from "./constants";
import type {
  B2BPricingSetting,
  B2BProduct,
  B2bVariant,
  Customer,
  CVariant,
  HidePriceSetting,
  LqProduct,
  Product,
  TaxConfiguration,
  TaxCountry,
  TaxDisplaySetting,
  TaxSetting,
  UnitPriceVariant,
} from "./interfaces";

export class Queue {
  queue: any[]; // Queue to store inputs
  processFunction: any; // Function to
  processing: boolean; // Flag to check if queue is being processed

  constructor(processFunction: (input: any, cb: any) => void) {
    this.queue = []; // Queue to store inputs
    this.processing = false; // Flag to check if queue is being processed
    this.processFunction = processFunction; // Function to process each input
  }

  // Add input to queue and trigger the queue processing
  add(input: any) {
    this.queue.push(input); // Store only the input
    this.processNext(); // Ensure processing starts when an item is added
  }

  // Process the next item in the queue
  async processNext() {
    if (this.processing) return; // Prevent processing if already running
    if (this.queue.length === 0) return; // Stop if queue is empty

    this.processing = true; // Set flag to indicate processing has started

    const input = this.queue.shift(); // Get the first input in the queue

    this.processFunction(input, () => {
      this.processing = false;
      this.processNext();
    });
  }
}

export function formatMoney(cents: number, formatString: string): string {
  const placeholderRegex = /{{\s*(\w+)\s*}}/;

  /**
   * Formats a number of cents into a currency string using the provided
   * precision, thousands separator, and decimal separator.
   * @param number - The number of cents to format.
   * @param precision - The number of decimal places to include.
   * @param thousands - The character to use as the thousands separator.
   * @param decimal - The character to use as the decimal separator.
   * @returns The formatted currency string.
   */
  function formatWithDelimiters(
    number: number,
    precision: number = 2,
    thousands: string = ",",
    decimal: string = ".",
  ): string {
    if (isNaN(number) || number == null) {
      return "0";
    }

    const numString = number.toFixed(precision);
    const parts = numString.split(".");
    const dollars = parts[0].replace(
      /(\d)(?=(\d\d\d)+(?!\d))/g,
      "$1" + thousands,
    );
    const cents = parts[1] ? decimal + parts[1] : "";
    return dollars + cents;
  }
  function escapeHTML(str: string): string {
    const div = document.createElement("div");
    div.innerText = str;
    return div.innerText;
  }

  return escapeHTML(
    formatString.replace(placeholderRegex, (match, placeholder) => {
      switch (placeholder) {
        case "amount":
          return formatWithDelimiters(cents, 2);
        case "amount_no_decimals":
          return formatWithDelimiters(cents, 0);
        case "amount_with_comma_separator":
          return formatWithDelimiters(cents, 2, ".", ",");
        case "amount_no_decimals_with_comma_separator":
          return formatWithDelimiters(cents, 0, ".", ",");
        case "amount_with_apostrophe_separator":
          return formatWithDelimiters(cents, 2, "'", ".");
        case "amount_no_decimals_with_space_separator":
          return formatWithDelimiters(cents, 0, " ");
        case "amount_with_space_separator":
          return formatWithDelimiters(cents, 2, " ", ",");
        case "amount_with_period_and_space_separator":
          return formatWithDelimiters(cents, 2, " ", ".");
        default:
          return match;
      }
    }),
  );
}

// Function to XOR encrypt/decrypt the message with the key
export function xorEncryptDecrypt(message: string, key: string): string {
  let result = "";
  for (let i = 0; i < message.length; i++) {
    // XOR each character with the corresponding character in the key
    result += String.fromCharCode(
      message.charCodeAt(i) ^ key.charCodeAt(i % key.length),
    );
  }
  return result;
}

export function parserJson(str?: string) {
  try {
    if (!str) return null;
    return JSON.parse(str.replace(/\u0026quot;/g, '"'));
  } catch (error) {
    return null;
  }
}

export const getSubset = (obj: { [key: string]: any }, ...keys: string[]) =>
  keys.reduce((a, c) => ({ ...a, [c]: obj[c] }), {});

export function filterActivePricingSettings({
  customer,
  pricingSettings,
  market,
}: {
  pricingSettings: B2BPricingSetting[];
  customer: any;
  market: string;
}) {
  return pricingSettings.filter(
    ({
      status,
      applyCustomerType,
      applyCustomerValue,
      applyMarketsType,
      applyMarketsValue,
    }) => {
      if (!status) return false;
      switch (applyCustomerType) {
        case "LOGGED_IN_CUSTOMERS":
          if (!customer) return false;
          break;
        case "NON_LOGGED_IN_CUSTOMERS":
          if (customer) return false;
          break;
        case "CUSTOMER_TAGS":
          if (
            !customer?.tags?.find((tag: string) =>
              applyCustomerValue.includes(tag),
            )
          )
            return false;
          break;
      }
      switch (applyMarketsType) {
        case "SPECIFIC_MARKETS":
          if (!applyMarketsValue.includes(market)) return false;
      }
      return true;
    },
  );
}

export function convertLqProductToProduct(lqProduct: LqProduct): Product {
  const productId = gidPrefix.product + lqProduct.id;
  return {
    id: productId,
    variants: lqProduct.variants.map((variant) => ({
      id: gidPrefix.variant + variant.id,
      price: (variant.price ?? 0) / 100,
      compareAtPrice: variant.compare_at_price
        ? variant.compare_at_price / 100
        : undefined,
      productId,
    })) as any,
    collections: lqProduct.collections.map((c) => gidPrefix.collection + c.id),
  };
}

export function calculateVariantCustomPrice(
  variant: UnitPriceVariant,
  currencyRate: number,
  pricingSetting?: B2BPricingSetting,
) {
  if (!pricingSetting) return variant.price;
  if (pricingSetting.b2bPricingType === "PRICE_LIST") {
    const b2bPrice = (pricingSetting.b2bPricingSetting as any)
      .find((item: any) => item.id === variant.productId)
      ?.variants?.find((item: any) => item.id === variant.id)?.newPrice;
    return b2bPrice
      ? Math.min(b2bPrice * currencyRate, variant.price)
      : variant.price;
  }
  if (pricingSetting.b2bPricingType === "PRICE_RULE") {
    const {
      b2bPricingSetting: { first, second, third },
    } = pricingSetting as any;
    const adjustPrice =
      (first === "INCREASE" ? 1 : -1) *
      (second === "PERCENTAGE" ? +variant.price / 100 : currencyRate) *
      +third;
    return Math.max(variant.price + adjustPrice, 0);
  }
  return variant.price;
}

export function findPricingSettingByVariantId(
  activePricingSettings: B2BPricingSetting[],
  variantId: string,
  product: Product,
) {
  try {
    const pricingSettings = activePricingSettings.filter(
      ({
        applyProductType,
        applyProductValue,
        b2bPricingType,
        b2bPricingSetting,
      }) => {
        switch (b2bPricingType) {
          case "PRICE_LIST":
            return (b2bPricingSetting as any)?.find(
              (item: any) =>
                item?.id === product.id &&
                item?.variants?.find(
                  (variant: any) => variant.id === variantId,
                ),
            );

          case "PRICE_RULE":
            switch (applyProductType) {
              case "ALL_PRODUCTS":
                return true;
              case "SPECIFIC_PRODUCTS":
                return (applyProductValue as any)?.find(
                  (item: any) =>
                    item?.id === product.id &&
                    item?.variants?.find(
                      (variant: any) => variant.id === variantId,
                    ),
                );
              case "SPECIFIC_COLLECTIONS":
                return product?.collections?.find((id: string) =>
                  applyProductValue.find((i) => i.id === id),
                );
            }
        }
        return false;
      },
    );
    if (pricingSettings?.length < 1) return null;
    return pricingSettings.reduce((max, val) =>
      val.priority < max.priority ? val : max,
    );
  } catch (error) {
    return null;
  }
}

type Item = Record<string, any>;

export function removeDuplicates<T extends Item>(
  items: T[],
  property: keyof T,
): T[] {
  return [
    ...new Map([...items].map((item) => [item[property], item])).values(),
  ];
}

export function getCVariants(b2bVariants: B2bVariant[]): CVariant[] {
  return b2bVariants
    .filter((v) => v.isB2bVariant)
    .map((v) => ({
      id: v.id.split("/").pop() as string,
      // discountPercentage: ((v.originalPrice - v.price) / v.originalPrice) * 100,
      discountAmount: v.originalPrice - v.price,
      pricingSettingId: v.pricingSetting.id,
      // price: +v.price.toFixed(2),
    }));
}

export function detectVariantChange() {
  // Listen to variant change
  if (window.ShopifyAnalytics && window.ShopifyAnalytics.meta) {
    const meta = window.ShopifyAnalytics.meta;
    window.ShopifyAnalytics.meta = new Proxy(meta, {
      set(target, key, value) {
        if (
          key === "selectedVariantId" &&
          target[key] !== value &&
          target[key]
        ) {
          document.dispatchEvent(
            new CustomEvent("sb2b-variant-change", {
              detail: { variantId: value },
            }),
          );
        }
        target[key] = value;
        return true;
      },
    });
  }
}

export function detectVariantChangeByUrl() {
  let currentVariantId = new URLSearchParams(window.location.search).get(
    "variant",
  );

  // Override pushState and replaceState to detect programmatic URL changes
  const originalPushState = history.pushState;
  const originalReplaceState = history.replaceState;

  function handleUrlChange() {
    const newVariantId = new URLSearchParams(window.location.search).get(
      "variant",
    );

    if (newVariantId !== currentVariantId) {
      const oldVariantId = currentVariantId;
      currentVariantId = newVariantId;

      // Dispatch custom event similar to detectVariantChange
      document.dispatchEvent(
        new CustomEvent("sb2b-variant-change", {
          detail: {
            variantId: newVariantId,
            oldVariantId: oldVariantId,
          },
        }),
      );
    }
  }

  // Override history methods
  history.pushState = function (...args) {
    originalPushState.apply(history, args);
    setTimeout(handleUrlChange, 0); // Use setTimeout to ensure URL is updated
  };

  history.replaceState = function (...args) {
    originalReplaceState.apply(history, args);
    setTimeout(handleUrlChange, 0);
  };

  // Listen for popstate events (browser back/forward)
  window.addEventListener("popstate", handleUrlChange);

  // Also listen for URL hash changes (in case some themes use hash routing)
  window.addEventListener("hashchange", handleUrlChange);

  // Periodically check for URL changes as fallback (some SPAs might not trigger events)
  let urlCheckInterval: NodeJS.Timeout;

  function startUrlPolling() {
    urlCheckInterval = setInterval(handleUrlChange, 500); // Check every 500ms
  }

  function stopUrlPolling() {
    if (urlCheckInterval) {
      clearInterval(urlCheckInterval);
    }
  }

  // Start polling when page becomes visible, stop when hidden (performance optimization)
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopUrlPolling();
    } else {
      startUrlPolling();
    }
  });

  // Start polling immediately
  startUrlPolling();

  // Return cleanup function
  return function cleanup() {
    history.pushState = originalPushState;
    history.replaceState = originalReplaceState;
    window.removeEventListener("popstate", handleUrlChange);
    window.removeEventListener("hashchange", handleUrlChange);
    stopUrlPolling();
  };
}

/**
 * Helper function to safely convert quantity to number
 */
function safeQuantityToNumber(quantity: any): number {
  if (quantity === null || quantity === undefined) {
    return 0;
  }

  const num = Number(quantity);
  return isNaN(num) ? 0 : Math.max(0, num);
}

/**
 * Helper function to calculate total quantity for a variant across all cart items
 */
function calculateTotalQuantityForVariant(
  variantId: number,
  items: any[],
): number {
  return items.reduce((total, item) => {
    if (item.id == variantId) {
      return total + safeQuantityToNumber(item.quantity);
    }
    return total;
  }, 0);
}

/**
 * Helper function to get variant ID from different payload formats
 */
function getVariantIdFromPayload(payload: any, items: any[]): number | null {
  // Handle string ID (cart key format)
  if (typeof payload?.id === "string") {
    if (payload.id.includes(":")) {
      // Cart key format - find by key
      const line = items.find((item: any) => item.key === payload.id);
      return line ? Number(line.id) : null;
    } else {
      // Direct variant ID string
      return Number(payload.id);
    }
  }

  // Handle number ID
  if (typeof payload?.id === "number") {
    return payload.id;
  }

  // Handle line number format
  if (payload?.line !== undefined) {
    const line = items.find(
      (item: any, index: number) => index + 1 == +payload.line,
    );
    return line ? Number(line.id) : null;
  }

  return null;
}

/**
 * Extract variant IDs and quantities from cart operations
 * Returns all variants in cart with their total quantities after the operation
 */
export function extractVariantIdsAndQuantity(
  payload: any,
  url: string,
  items: any[],
): { variantId: number; quantity: number }[] {
  // Handle empty items array
  // if (!items || items.length === 0) {
  //   console.log("No items in cart");
  //   return [];
  // }

  // Create a map to track all variants and their quantities
  const variantMap = new Map<number, number>();

  // Initialize with current cart items
  items.forEach((item: any) => {
    const variantId = Number(item.id);
    const currentQuantity = variantMap.get(variantId) || 0;
    const itemQuantity = safeQuantityToNumber(item.quantity);
    variantMap.set(variantId, currentQuantity + itemQuantity);
  });

  if (url.includes("/cart/add")) {
    // Handle array of items (bulk add)
    if (Array.isArray(payload?.items)) {
      payload.items.forEach((item: any) => {
        const variantId = Number(item.id);
        const itemQuantity = safeQuantityToNumber(item.quantity);
        const currentTotal = variantMap.get(variantId) || 0;
        variantMap.set(variantId, currentTotal + itemQuantity);
      });
    } else {
      // Handle single item add
      const variantId = getVariantIdFromPayload(payload, items);
      if (variantId !== null) {
        const payloadQuantity = safeQuantityToNumber(payload.quantity);
        const currentTotal = variantMap.get(variantId) || 0;
        variantMap.set(variantId, currentTotal + payloadQuantity);
      }
    }
  }

  if (url.includes("/cart/change")) {
    const variantId = getVariantIdFromPayload(payload, items);
    if (variantId !== null) {
      // Cart change sets the absolute quantity for the specific line item
      const newQuantity = safeQuantityToNumber(payload.quantity);
      variantMap.set(variantId, newQuantity);
    }
  }

  if (url.includes("/cart/update")) {
    if (payload?.updates && typeof payload.updates === "object") {
      Object.keys(payload.updates).forEach((key) => {
        let variantId: number;

        if (key.includes(":")) {
          // Cart key format - find by key
          const line = items.find((item: any) => item.key === key);
          variantId = line ? Number(line.id) : Number(key);
        } else {
          // Direct variant ID
          variantId = Number(key);
        }

        const newQuantity = safeQuantityToNumber(payload.updates[key]);
        variantMap.set(variantId, newQuantity);
      });
    }
  }

  // Return all variants with their quantities
  return Array.from(variantMap.entries()).map(([variantId, quantity]) => ({
    variantId,
    quantity,
  }));
}

export function mergeUniqueVariantIds(
  variantIdsToAdd: { variantId: number; quantity: number }[],
  existingProductsInCart: { variantId: number; quantity: number }[],
): { variantId: number; quantity: number }[] {
  const existingIdsSet = new Set(
    existingProductsInCart.map((item) => item.variantId),
  );

  const newItems = variantIdsToAdd
    .filter((variant) => !existingIdsSet.has(variant.variantId))
    .map((variant) => ({
      variantId: variant.variantId,
      quantity: variant.quantity,
    }));

  for (const variant of variantIdsToAdd) {
    if (existingIdsSet.has(variant.variantId)) {
      variant.quantity +=
        existingProductsInCart.find(
          (item) => item.variantId == variant.variantId,
        )?.quantity || 0;
    }
  }

  return [...existingProductsInCart, ...newItems];
}
export function getTaxDisplaySetting(
  taxDisplaySetting: TaxConfiguration,
  country: string,
  typePage: string,
) {
  if (
    !taxDisplaySetting ||
    !taxDisplaySetting.taxSetting ||
    !taxDisplaySetting.taxRate
  ) {
    return {
      displayTax: false,
      taxDisplay: null,
      taxRate: null,
    };
  }
  const customer = taxDisplaySetting.customer;
  const taxRate: TaxCountry[] = taxDisplaySetting.taxRate.countries;
  const taxSetting = taxDisplaySetting?.taxSetting;

  if (taxSetting && taxSetting.length > 0) {
    const taxDisplay = taxSetting
      .filter((i) => i.status)
      .reduce((prev, cur) => {
        return cur.priority < prev.priority ? cur : prev;
      });
    const taxRateByCountry = (taxRate as any).find(
      (item: any) => item.code === country,
    );
    const displayTax =
      isDisplayWithCustomer(taxDisplay, customer) &&
      isDisplayWithPage(taxDisplay, typePage);

    return {
      displayTax,
      taxDisplay,
      taxRate: taxRateByCountry,
    };
  }
  return {
    displayTax: false,
    taxDisplay: null,
    taxRate: null,
  };
}
export function isDisplayWithCustomer(
  { applyCustomers }: TaxSetting,
  customer: Customer,
) {
  const customerType = applyCustomers.type[0];

  switch (customerType) {
    case "all_customers":
      return true;

    case "logged_in_customers":
      return customer ? true : false;

    case "Non_logged_in_customers":
      return customer ? false : true;

    case "specific_customers":
      if (!customer) return false;
      return applyCustomers.customerValue.some((i) => {
        return i.id.split("/").pop() === customer.id.toString();
      });

    case "customers_with_tag":
      if (!customer) return false;
      return applyCustomers.tagValue.some((tag) => customer.tags.includes(tag));

    default:
      return false;
  }
}
export function isDisplayWithPage({ applyFor }: TaxSetting, page: string) {
  return applyFor.some((i) => i === page);
}

export function getTaxPrice(
  b2bProduct: B2BProduct,
  taxDisplay: TaxDisplaySetting,
) {
  if (!taxDisplay || !taxDisplay.taxDisplay) return false;
  const productType = taxDisplay?.taxDisplay?.applyProducts.type[0];
  let shouldApplyTax = false;
  switch (productType) {
    case "specific_collections":
      const applyCollectionIds =
        taxDisplay?.taxDisplay?.applyProducts?.collectionSpecific?.map(
          (item) => item.id,
        );
      shouldApplyTax = b2bProduct.collections.some((collectionId) =>
        applyCollectionIds.includes(collectionId),
      );
      break;
    case "specific_products":
      const applyProductIds =
        taxDisplay?.taxDisplay?.applyProducts?.productSpecific?.map(
          (item) => item.id,
        );
      shouldApplyTax = applyProductIds.includes(b2bProduct.id);
      break;

    case "all_products":
      shouldApplyTax = true;
      break;

    default:
      shouldApplyTax = false;
      break;
  }
  if (!shouldApplyTax || !taxDisplay?.displayTax) {
    return false;
  }
  return true;
}

// Helper function to get translated text for tax display
const getTaxTranslatedText = (field: string, defaultValue: string): string => {
  try {
    const translationData = (window as any).sb2bGlData?.translationData
      ?.b2b_general_translations;

    if (!translationData) {
      // console.log("No b2b_general_translations found in translationData");
      return defaultValue;
    }

    const currentLanguage =
      (window as any).sb2bGlData?.currentLanguage || "Default";

    // Check if translations exist and get the current language data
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

    // Extract text between <price> and <tax display type> placeholders
    const match = template.match(/<price>\s*(.*?)\s*<tax display type>/);
    const result = match ? match[1] : template;

    return result;
  } catch (error) {
    console.warn("Error getting tax translated text:", error);
    console.warn("Error details:", error);
    return defaultValue;
  }
};

export function renderTaxPriceHtml(
  price: number,
  taxDisplay: TaxDisplaySetting,
  b2bProduct: B2BProduct,
  moneyFormat: string,
) {
  const shouldShowTax = getTaxPrice(b2bProduct, taxDisplay);

  if (!shouldShowTax) {
    return "";
  }

  let taxPrice = 0;
  if (
    taxDisplay?.taxRate?.collectionData &&
    taxDisplay?.taxRate?.collectionData?.length > 0
  ) {
    if (
      taxDisplay?.taxRate?.collectionData?.some((i) =>
        b2bProduct?.collections.some((j) => j === i.id),
      )
    ) {
      taxPrice =
        price +
        (price * taxDisplay?.taxRate?.collectionData[0]?.tax_rate) / 100;
      if (
        window.Shopify.shop == "3ixkyi-c4.myshopify.com" ||
        taxDisplay?.taxDisplay?.includeTaxInPrice
      ) {
        taxPrice = price;
        price =
          price / (1 + taxDisplay?.taxRate?.collectionData[0]?.tax_rate / 100);
      }
    } else {
      taxPrice = price + price * taxDisplay?.taxRate?.tax_rates;
      if (
        window.Shopify.shop == "3ixkyi-c4.myshopify.com" ||
        taxDisplay?.taxDisplay?.includeTaxInPrice
      ) {
        taxPrice = price;
        price = price / (1 + taxDisplay?.taxRate?.tax_rates);
      }
    }
  } else {
    taxPrice = price + price * (taxDisplay?.taxRate?.tax_rates || 0);
    if (
      window.Shopify.shop == "3ixkyi-c4.myshopify.com" ||
      taxDisplay?.taxDisplay?.includeTaxInPrice
    ) {
      taxPrice = price;
      price = price / (1 + taxDisplay?.taxRate?.tax_rates);
    }
  }

  const excludeText = getTaxTranslatedText(
    "priceExcludeTax",
    "{price} exc. {tax display type}",
  );
  const includeText = getTaxTranslatedText(
    "priceIncludeTax",
    "{price} inc. {tax display type}",
  );
  let taxType = taxDisplay?.taxDisplay?.taxDisplay?.taxType || "VAT";
  if (window.Shopify.shop == "cgfn5y-eu.myshopify.com") {
    taxType = "IVA";
  }
  if (window.Shopify.shop == "11bf01-ed.myshopify.com") {
    taxType = "TVA";
  }

  let html = `<div class="snap-b2b-product-price-tax" style="display: flex !important; align-items: center; gap: 3px; font-family: inherit; visibility: visible;">`;

  if (taxDisplay?.taxDisplay?.taxDisplay?.type !== "only_include_tax") {
    html += `<span class="snap-b2b-new-product-tax-price" style="color: ${taxDisplay?.taxDisplay?.taxDisplay?.exclColor || "#303030"}; font-size: ${taxDisplay?.taxDisplay?.taxDisplay?.exclFontSize || 14}px; font-family: inherit; display: inline; visibility: visible;">
      ${excludeText.replaceAll("{price}", formatMoney(price, moneyFormat)).replaceAll("{tax display type}", taxType)}

    </span>`;
  }

  if (taxDisplay?.taxDisplay?.taxDisplay?.type === "both_prices") {
    html += `<span style="width: 1px; height: 15px; background-color: #303030; margin: 0 4px; display: inline-block; vertical-align: middle;"></span>`;
  }

  if (taxDisplay?.taxDisplay?.taxDisplay?.type !== "only_exclude_tax") {
    html += `<span class="snap-b2b-new-product-tax-price" style="color: ${taxDisplay?.taxDisplay?.taxDisplay?.incColor || "#EA916E"}; font-size: ${taxDisplay?.taxDisplay?.taxDisplay?.incFrontSize || 14}px; font-family: inherit; display: inline; visibility: visible;">
      ${includeText.replaceAll("{price}", formatMoney(taxPrice, moneyFormat)).replaceAll("{tax display type}", taxType)}

    </span>`;
  }

  html += `</div>`;

  return html;
}

export function filterActivePricingSettingsUpgrade({
  customer,
  pricingSettings,
  market,
}: {
  pricingSettings: B2BPricingSetting[];
  customer: any;
  market: string;
}) {
  return pricingSettings.filter(
    ({
      status,
      applyCustomerType,
      applyCustomerValue,
      applyMarketsType,
      applyMarketsValue,
      startDate,
      endDate,
    }) => {
      if (startDate) {
        if (
          new Date(startDate) > new Date() ||
          (endDate && new Date(endDate) < new Date())
        )
          return false;
      } else if (!status) return false;
      switch (applyCustomerType) {
        case "LOGGED_IN_CUSTOMERS":
          if (!customer) return false;
          break;
        case "NON_LOGGED_IN_CUSTOMERS":
          if (customer) return false;
          break;
        case "CUSTOMER_TAGS":
          if (
            !customer?.tags?.find((tag: string) =>
              applyCustomerValue.includes(tag),
            )
          )
            return false;
          break;
      }
      switch (applyMarketsType) {
        case "SPECIFIC_MARKETS":
          if (!applyMarketsValue.includes(market)) return false;
      }
      return true;
    },
  );
}

export function isActiveHidePriceSetting({
  customer,
  hidePriceSetting,
  market,
}: {
  hidePriceSetting: HidePriceSetting;
  customer: any;
  market: string;
}): boolean {
  if (!hidePriceSetting) return false;
  if (hidePriceSetting.logic === "do_not_hide_price") return false;
  switch (hidePriceSetting.hidePriceOnCustomer.type) {
    case "all_customers": {
      if (hidePriceSetting?.hidePriceOnCustomer?.isExcludeCustomer) {
        if (
          hidePriceSetting.hidePriceOnCustomer?.excludeCustomerOption ===
          "customer-tags"
        ) {
          return !customer?.tags?.some((tag: string) =>
            hidePriceSetting.hidePriceOnCustomer.excludeCustomersValue.includes(
              tag,
            ),
          );
        } else {
          return false;
        }
      } else {
        return true;
      }
    }
    case "non_logged_in_customers":
      return !customer;
    case "customer_tags":
      return customer?.tags?.some((tag: string) =>
        hidePriceSetting.hidePriceOnCustomer.value.includes(tag),
      );
    case "specific_markets":
      return hidePriceSetting.hidePriceOnCustomer.value.includes(market);
  }
}

export function filterActiveQuantityBreakSettings({
  customer,
  quantityBreakSettings,
}: {
  quantityBreakSettings: QuantityBreakDiscount[];
  customer: {
    tags: string[];
    id: number;
    email: string;
    name: string;
    isIncludeCustomerSegments: boolean;
  };
}) {
  return quantityBreakSettings.filter(
    (setting) =>
      checkCustomerConditions(setting, customer) &&
      checkTimeConditions(setting),
  );
}

export const checkTimeConditions = (
  setting: QuantityBreakDiscount,
): boolean => {
  const { startDate, endDate } = setting;
  const now = new Date();
  const startDateTime = new Date(startDate);
  let endDateTime = null;
  if (endDate) {
    endDateTime = new Date(endDate);
  }
  return now >= startDateTime && (endDateTime ? now <= endDateTime : true);
};
export const checkTypeConditions = (
  setting: QuantityBreakDiscount,
): boolean => {
  return setting.type === "quantity_break";
};

export interface CustomerData {
  id?: number;
  tags?: string[];
  quantityBreakSegmentMembership?: boolean;
}

/**
 * Check if a customer is excluded based on specific customer IDs
 */
export const isCustomerExcludedBySpecific = (
  excludeCustomers: ApplyCustomerValue[],
  customerData?: CustomerData,
): boolean => {
  if (!customerData?.id) {
    return false;
  }

  return excludeCustomers.some((customer) =>
    customer.id.includes(customerData.id!.toString()),
  );
};

/**
 * Check if a customer is excluded based on customer tags
 */
export const isCustomerExcludedByTags = (
  excludeCustomers: string[],
  customerData?: CustomerData,
): boolean => {
  if (!customerData?.tags) {
    return false;
  }

  return excludeCustomers.some((tag) => customerData.tags?.includes(tag));
};

/**
 * Check if a customer is excluded based on all exclusion criteria
 */
export const isCustomerExcluded = (
  setting: QuantityBreakDiscount,
  customerData?: CustomerData,
): boolean => {
  const { isExcludeCustomer, excludeCustomerOption, excludeCustomerValue } =
    setting;

  if (!isExcludeCustomer) return false;

  switch (excludeCustomerOption) {
    case "SPECIFIC_CUSTOMERS":
      return isCustomerExcludedBySpecific(excludeCustomerValue, customerData);

    // case "CUSTOMER_TAGS":
    //   return isCustomerExcludedBySegments(excludeCustomers, customerData);

    case "CUSTOMER_TAGS":
      return isCustomerExcludedByTags(excludeCustomerValue, customerData);

    default:
      return false;
  }
};

/**
 * Check if customer meets the "all customers" condition
 */
export const isAllCustomersCondition = (
  setting: QuantityBreakDiscount,
  customerData?: CustomerData,
): boolean => {
  // If not excluding customers, apply to all
  if (!setting.isExcludeCustomer) {
    return true;
  }

  // If excluding customers, check if current customer is excluded
  return !isCustomerExcluded(setting, customerData);
};

/**
 * Check if customer meets the "logged-in" condition
 */
export const isLoggedInCustomerCondition = (
  setting: QuantityBreakDiscount,
  customerData?: CustomerData,
): boolean => {
  if (setting?.applyCustomerType !== "LOGGED_IN_CUSTOMERS") {
    return false;
  }

  return !!customerData;
};

/**
 * Main function to check if customer conditions are met for a setting
 */
export const checkCustomerConditions = (
  setting: QuantityBreakDiscount,
  customerData?: CustomerData,
): boolean => {
  switch (setting.applyCustomerType) {
    case "ALL_CUSTOMERS":
      return isAllCustomersCondition(setting, customerData);

    case "LOGGED_IN_CUSTOMERS":
      return isLoggedInCustomerCondition(setting, customerData);
    case "SPECIFIC_CUSTOMERS":
      return isSpecificCustomerCondition(setting, customerData);
    case "CUSTOMER_SEGMENTS":
      return isIncludeCustomerSegmentCondition(setting, customerData);
    case "CUSTOMER_TAGS":
      return isIncludeCustomerTagsCondition(setting, customerData);
    default:
      return true; // Default to applicable for unknown types
  }
};

function isSpecificCustomerCondition(
  setting: QuantityBreakDiscount,
  customerData: CustomerData | undefined,
): boolean {
  if (!customerData) return false;

  return setting.applyCustomerValueJson.some((customerValue) =>
    customerValue?.id?.includes(customerData.id),
  );
}

function isIncludeCustomerSegmentCondition(
  setting: QuantityBreakDiscount,
  customerData: CustomerData | undefined,
) {
  if (!customerData) return false;
  const id = setting?.id;

  return customerData?.quantityBreakSegmentMembership?.[id];
}

export const getCustomerSegmentMembership = async (
  segmentIds: string[],
  customerId: string,
) => {
  const response = await fetch(
    `/apps/snap-b2b/customer-segment-membership?customerId=${customerId}&segmentIds=${segmentIds.join(",")}`,
  );
  const { isMember } = await response.json();
  return {
    isMember,
  };
};

export interface QuantityBreakDiscount {
  // General settings
  discountName: string;
  message: string;
  description: string;
  priority: number;
  shop: string;
  id: number;
  type: "quantity_break";

  // Active dates
  startDateTime: string;
  endDateTime: string;

  // Discount settings - Customer targeting
  appliesToCustomers: {
    type: "all" | "logged-in";
  };

  isExcludeCustomer: boolean;
  excludeCustomers: {
    type: "specific" | "segments" | "tags";
    specificCustomers?: { id: string }[];
    customerSegments?: { id: string }[];
    customerTags?: string[];
  };

  // Product targeting
  appliesToProducts: {
    type: "all" | "specific" | "collections";
    specificProducts?: { id: string }[];
    specificCollections?: { id: string }[];
  };

  // Discount ranges
  discountRanges: DiscountRange[];

  // Combination settings
  combination: {
    productDiscounts: boolean;
    orderDiscounts: boolean;
    shippingDiscounts: boolean;
  };
}

export interface DiscountRange {
  quantityFrom: number;
  quantityTo: number;
  discountType: "percentage" | "fixed_amount";
  value: number;
}

export interface CustomerData {
  id?: number;
  tags?: string[];
  segments?: string[];
}

function isIncludeCustomerTagsCondition(
  setting: QuantityBreakDiscount,
  customerData: CustomerData | undefined,
) {
  if (!customerData) return false;

  return setting.applyCustomerValueJson.some((tag) =>
    customerData.tags?.includes(tag),
  );
}

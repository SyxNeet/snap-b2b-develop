import debounce from "debounce";
import $ from "jquery";

import {
  gidPrefix,
  HIDE_ELEMENT_FOR_B2B_PRODUCT_SELECTOR,
  HIDE_PRICE_SELECTOR,
  CUSTOM_SHOW_ALL_PRICE,
  HIDE_SUBSCRIPTION_BLOCK_SELECTOR,
  SHOPS_HIDE_SUBSCRIPTION_BLOCK,
  SHOPS_BSS_OPTIS_INTEGRATION,
} from "./constants";
import type {
  B2BPricingSetting,
  B2BProduct,
  B2bVariant,
  HidePriceSetting,
  TaxDisplaySetting,
  UnitPriceSetting,
  UnitPriceVariant,
} from "./interfaces";
import {
  formatMoney,
  getCVariants,
  getTaxPrice,
  Queue,
  renderTaxPriceHtml,
} from "./utils";

const selectors = {
  //add to all elements that need display price of product (min price, max price, compare price, original price, variant price)
  SNAP_B2B_PRODUCT_PRICE: "[snap-b2b-product-price]",

  // add to compare price element
  SNAP_B2B_PRODUCT_COMPARE_PRICE: "[snap-b2b-product-compare-price]",

  // add to variant price element
  SNAP_B2B_VARIANT_PRICE: "[snap-b2b-variant-price]",

  SNAP_B2B_DYNAMIC_CHECKOUT_BTN:
    ".shopify-payment-button__button, .shopify-payment-button__more-options, shop-pay-wallet-button, shopify-paypal-button, [snap-b2b-dynamic-checkout]",

  SNAP_B2B_QUICK_MODAL:
    ".quick-add-modal[open], .quick-product--modal__inner, .bls__product-quickview, [snap-b2b-quick-modal]",

  SNAP_B2B_QUICK_MODAL_CHECKOUT_BTN:
    ".shopify-payment-button__button, .shopify-payment-button__more-options, shop-pay-wallet-button, [snap-b2b-quick-modal-checkout]",

  // add to price elements not product price
  SNAP_B2B_CUSTOM_PRICE: "[snap-b2b-custom-price]",
  SNAP_B2B_PRODUCT_SUB_TOTAL_PRICE: "[snap-b2b-product-sub-total-price]",
  SNAP_B2B_PRODUCT_QUANTITY_INPUT: "[snap-b2b-product-quantity-input]",

  // add for all element need hide
  SNAP_B2B_HIDE_ELEMENT: "[snap-b2b-hide-element]",

  // add to registration form button element
  SNAP_B2B_HIDE_REGISTRATION_FORM_BUTTON:
    "[snap-b2b-hide-registration-form-button]",
};

const snapB2bSelector =
  selectors.SNAP_B2B_PRODUCT_PRICE +
  "," +
  selectors.SNAP_B2B_CUSTOM_PRICE +
  "," +
  selectors.SNAP_B2B_HIDE_ELEMENT;

function observerProductsList(): void {
  const emit = debounce(() => {
    if ($(`${snapB2bSelector}:not(.snap-b2b-processed)`).length > 0)
      window.dispatchEvent(new CustomEvent("sb2bProductsListChanged"));
  }, 300);
  // Function to handle any change
  const observerCb = (mutationsList: MutationRecord[]): void => {
    if (window.sb2bProductsListPriceEditing) return;
    emit();
  };

  // Create a new observer instance linked to the callback function
  const observer = new MutationObserver(observerCb);

  // Observer configuration
  const config: MutationObserverInit = {
    childList: true, // Observe additions/removals of child elements
    // attributes: true, // Observe attribute changes
    // characterData: true, // Observe text content changes
    subtree: true, // Observe changes in all descendants
  };

  // Start observing the entire document body
  observer.observe(document.body, config);
}

function observerProductVariant(variantIds: string[]) {
  function isValidVariantId(id: string) {
    return variantIds.includes(id);
  }

  const emit = debounce((variantId: string) => {
    window.dispatchEvent(
      new CustomEvent("sb2bSelectedVariantChanged", {
        detail: {
          variantId,
        },
      }),
    );
  }, 500);

  // Wrap window.ShopifyAnalytics.meta in a Proxy to detect changes
  try {
    window.ShopifyAnalytics = window.ShopifyAnalytics || {};
    window.ShopifyAnalytics.meta = window.ShopifyAnalytics.meta || {};
    window.ShopifyAnalytics.meta = new Proxy(window.ShopifyAnalytics.meta, {
      set(target, property, value) {
        if (property === "selectedVariantId") {
          const variantFromUrl = new URLSearchParams(
            window.location.search,
          ).get("variant");
          const variantId = gidPrefix.variant + value;
          if (variantFromUrl && variantFromUrl !== variantId) {
            const variantIdUrl = gidPrefix.variant + variantFromUrl;
            if (isValidVariantId(variantIdUrl)) emit(variantIdUrl);
          } else {
            if (isValidVariantId(variantId)) emit(variantId);
          }
        }
        // Set the property as usual
        target[property] = value;
        return true;
      },
    });
  } catch (error) {
    console.error("Failed to wrap ShopifyAnalytics.meta in Proxy:", error);
  }
  //observer in url
  let previousUrl = window.location.href;
  const observer = new MutationObserver(function (mutations) {
    const newUrl = window.location.href;
    const getVariantUrl = (url: string) => {
      try {
        return new URL(url).searchParams.get("variant");
      } catch (error) {
        return "";
      }
    };

    const previousVariant = getVariantUrl(previousUrl);
    const newVariant = getVariantUrl(newUrl);
    if (
      newUrl !== previousUrl &&
      newVariant &&
      newVariant !== previousVariant
    ) {
      const variantId = gidPrefix.variant + newVariant;
      const variantFromUrl = new URLSearchParams(window.location.search).get(
        "variant",
      );
      if (variantFromUrl && variantFromUrl !== variantId) {
        const variantIdUrl = gidPrefix.variant + variantFromUrl;
        if (isValidVariantId(variantIdUrl)) emit(variantIdUrl);
      } else {
        if (isValidVariantId(variantId)) emit(variantId);
      }

      emit(variantId);
    }
    previousUrl = newUrl;
  });

  const config = { subtree: true, childList: true };
  observer.observe(document, config);

  //
  //observer in add to cart form
  try {
    const addToCartForm: HTMLElement = $('form[action*="/cart/add"]')
      .filter(function () {
        const formData = new FormData(this as HTMLFormElement);
        const pid = formData.get("product-id");
        return !!(pid && +pid === window.ShopifyAnalytics?.meta?.product?.id);
      })
      .get()
      .reduce<any>(
        (targetForm, current) =>
          current.offsetHeight >= (targetForm?.offsetHeight || 0)
            ? current
            : targetForm,
        undefined,
      );
    if (addToCartForm) {
      $(addToCartForm)
        .find('input[name="id"]')
        .on("change", function () {
          const variantId = gidPrefix.variant + $(this).val();
          if (isValidVariantId(variantId)) emit(variantId);
        });
    }
  } catch (error) {
    console.error("Failed to observe addToCartForm:", error);
  }
}

function getPriceContainerHtml({
  price,
  comparePrice,
  originalPrice,
  priceDisplayType,
  moneyFormat,
  subfix,
  variantUnitPriceSetting,
  taxDisplay,
  b2bProduct,
}: {
  price: number;
  comparePrice?: number;
  originalPrice?: number;
  priceDisplayType: B2BPricingSetting["priceDisplayType"];
  moneyFormat: string;
  subfix?: string;
  variantUnitPriceSetting?: UnitPriceVariant;
  taxDisplay?: TaxDisplaySetting;
  b2bProduct?: B2BProduct | undefined;
}) {
  // Debug logging for specific shop

  let displayComparePrice: number | undefined;
  switch (priceDisplayType) {
    case "SHOW_NEW_PRICE_AND_COMPARE_AT_PRICE":
      displayComparePrice = comparePrice;
      break;

    case "SHOW_NEW_PRICE_AND_ORIGINAL_PRICE":
      displayComparePrice = originalPrice;

      break;
    default:
      break;
  }

  const productComparePriceHtml =
    displayComparePrice && displayComparePrice > price
      ? `<span class="snap-b2b-new-product-compare-price">${formatMoney(displayComparePrice, moneyFormat)}</span>`
      : "";

  const productPriceHtml = `<span class="snap-b2b-new-product-price ${productComparePriceHtml ? "snap-b2b-price-on-sale" : ""}">${formatMoney(price, moneyFormat)}</span>`;

  let unitPriceHtml = "";
  if (variantUnitPriceSetting) {
    const unitPrice = price / variantUnitPriceSetting.numberOfUnits;

    unitPriceHtml = `<span class="snap-b2b-new-product-unit-price" style="font-size: 14px;color: #121212BF;">${variantUnitPriceSetting?.priceFormat.replace("{{price_per_unit}}", formatMoney(unitPrice, moneyFormat)).replace("{{unit_of_measurement}}", variantUnitPriceSetting?.unitOfMeasurement)}</span>`;
  }
  let taxHtml = "";
  if (taxDisplay) {
    // Use the same translation logic as renderTaxPriceHtml
    const shouldShowTax = getTaxPrice(b2bProduct!, taxDisplay);
    if (shouldShowTax) {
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
              price /
              (1 + taxDisplay?.taxRate?.collectionData[0]?.tax_rate / 100);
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

      // Use the same translation logic as renderTaxPriceHtml
      const getTaxTranslatedText = (
        field: string,
        defaultValue: string,
      ): string => {
        try {
          const translationData = (window as any).sb2bGlData?.translationData
            ?.b2b_general_translations;
          const currentLanguage =
            (window as any).sb2bGlData?.currentLanguage || "Default";

          if (!translationData || !translationData.translations) {
            return defaultValue;
          }

          const languageData =
            translationData.translations[currentLanguage] ||
            translationData.translations.Default;
          if (
            !languageData ||
            !languageData.taxSettings ||
            !Array.isArray(languageData.taxSettings)
          ) {
            return defaultValue;
          }

          const sectionData = languageData.taxSettings[0];
          if (!sectionData || !sectionData[field]) {
            return defaultValue;
          }

          const template = sectionData[field];

          return template;
        } catch (error) {
          console.warn("Error getting tax translated text:", error);
          return defaultValue;
        }
      };

      const excludeText = getTaxTranslatedText(
        "priceExcludeTax",
        "{price} exc. {tax display type}",
      );
      const includeText = getTaxTranslatedText(
        "priceIncludeTax",
        "{price} inc. {tax display type}",
      );
      let taxType = taxDisplay?.taxDisplay?.taxDisplay?.taxType || "VAT";
      // temporary fix the label @todo: remove this after the translation is updated
      if (window.Shopify.shop == "cgfn5y-eu.myshopify.com") {
        taxType = "IVA";
      }
      if (window.Shopify.shop == "11bf01-ed.myshopify.com") {
        taxType = "TVA";
      }

      taxHtml = `
      <div class="snap-b2b-product-price-tax" style="display: flex; align-items: center; gap:3px;">
        ${
          taxDisplay.taxDisplay.taxDisplay.type !== "only_include_tax"
            ? `<span class="snap-b2b-new-product-tax-price" style="color: ${taxDisplay?.taxDisplay?.taxDisplay?.exclColor}; font-size: ${taxDisplay.taxDisplay.taxDisplay.exclFontSize}px;">
                 ${excludeText.replaceAll("{price}", formatMoney(price, moneyFormat)).replaceAll("{tax display type}", taxType)}
              </span>`
            : ""
        }
        ${
          taxDisplay.taxDisplay.taxDisplay.type === "both_prices"
            ? `<span style="width: 1px; height: 15px; background-color: #303030;"></span>`
            : ""
        }
        ${
          taxDisplay.taxDisplay.taxDisplay.type !== "only_exclude_tax"
            ? `<span class="snap-b2b-new-product-tax-price" style="color: ${taxDisplay.taxDisplay.taxDisplay.incColor}; font-size: ${taxDisplay.taxDisplay.taxDisplay.incFrontSize}px;">
                ${includeText.replaceAll("{price}", formatMoney(taxPrice, moneyFormat)).replaceAll("{tax display type}", taxType)}
              </span>`
            : ""
        }
      </div>
    `;
    }
  }
  const productPriceContainerHtml = `<span class="snap-b2b-new-product-price-container" style="visibility: visible !important;display: flex;gap: 8px;justify-content: start;/* align-items: center; */flex-wrap: wrap;/* flex-direction: column; */margin-right: 10px;">${productComparePriceHtml + productPriceHtml + (subfix || "")}</span><span class="snap-b2b-new-product-unit-price-container" style="display: flex;">${unitPriceHtml}</span><span class="snap-b2b-new-product-tax-container">${taxHtml}</span>`;

  if (window.Shopify.shop === "spice-capsule.myshopify.com") {
    const spiceCapsuleHtml = `<span class="snap-b2b-new-product-price-container" style="visibility: visible !important;display: flex;gap: 8px;justify-content: ${window.sb2bGlData.request.page_type === "product" ? "start" : "center"};/* align-items: center; */flex-wrap: wrap;/* flex-direction: column; */margin-right: 10px;">${productComparePriceHtml + productPriceHtml + (subfix || "")}</span><span class="snap-b2b-new-product-unit-price-container" style="display: flex;">${unitPriceHtml}</span>`;
    return spiceCapsuleHtml;
  }
  if (
    b2bProduct?.isB2bProduct &&
    CUSTOM_SHOW_ALL_PRICE.some((item) => item.shop === window.Shopify.shop)
  ) {
    const dataShopCustom = CUSTOM_SHOW_ALL_PRICE.find(
      (item) => item.shop === window.Shopify.shop,
    );
    const customMasterPrice = `<span class="snap-b2b-new-product-price-container" style="visibility: visible !important;display: flex;gap: 8px;justify-content: ${window.sb2bGlData.request.page_type === "product" ? "start" : "center"};/* align-items: center; */flex-wrap: wrap;/* flex-direction: column; */margin-right: 10px;">
    ${comparePrice ? `<span class="snap-b2b-new-product-compare-price" style="color: ${dataShopCustom?.comparePriceColor} ">${formatMoney(comparePrice || 0, moneyFormat)}</span>` : ""}
    <span class="snap-b2b-new-product-compare-price-original" style="color: ${dataShopCustom?.priceColor} ">${formatMoney(originalPrice || 0, moneyFormat)}</span>
    <span class="snap-b2b-new-product-price ${productComparePriceHtml ? "snap-b2b-price-on-sale" : ""}" style="color: ${dataShopCustom?.priceWholesaleColor}">${formatMoney(price, moneyFormat)}</span>
    <span class="snap-b2b-new-product-unit-price-container" style="display: flex;">${unitPriceHtml}</span>
    <span class="snap-b2b-new-product-tax-container">${taxHtml}</span>`;
    return customMasterPrice;
  }
  return productPriceContainerHtml;
}

export const detectProductListUrlChanges = ({
  b2bProducts,
}: {
  b2bProducts: B2BProduct[];
}) => {
  let currentVariantId: string | null = null;

  // Function to extract variant ID from URL
  const getVariantFromUrl = (url: string): string | null => {
    try {
      return new URL(url).searchParams.get("variant");
    } catch (error) {
      console.warn("Failed to parse URL:", url, error);
      return null;
    }
  };

  // Function to find product containing the variant
  const findProductByVariant = (
    variantId: string,
  ): { product: B2BProduct; variant: B2bVariant } | null => {
    if (!variantId) return null;

    // Convert variant ID to full GID format if needed
    const fullVariantId = variantId.startsWith("gid://")
      ? variantId
      : `gid://shopify/ProductVariant/${variantId}`;

    for (const product of b2bProducts) {
      const variant = product.variants.find((v) => v.id === fullVariantId);
      if (variant) {
        return { product, variant };
      }
    }
    return null;
  };

  // Function to handle URL changes
  const handleUrlChange = () => {
    const newVariantId = getVariantFromUrl(window.location.href);

    // Only process if variant ID actually changed
    if (newVariantId !== currentVariantId) {
      const oldVariantId = currentVariantId;
      currentVariantId = newVariantId;

      // If we have a new variant, try to find the corresponding product
      if (newVariantId) {
        const result = findProductByVariant(newVariantId);

        if (result) {
          // Dispatch custom event with product ID and variant data
          const customEvent = new CustomEvent("sb2b-product-variant-change", {
            detail: {
              productId: result.product.id,
              variant: result.variant,
              oldVariantId: oldVariantId,
              newVariantId: newVariantId,
            },
          });

          document.dispatchEvent(customEvent);
        }
      }
    }
  };

  // Override history methods to detect programmatic URL changes
  const originalPushState = history.pushState;
  const originalReplaceState = history.replaceState;

  history.pushState = function (...args) {
    originalPushState.apply(history, args);
    setTimeout(handleUrlChange, 0); // Use setTimeout to ensure URL is updated
  };

  history.replaceState = function (...args) {
    originalReplaceState.apply(history, args);
    setTimeout(handleUrlChange, 0);
  };

  // Listen for browser navigation events
  window.addEventListener("popstate", handleUrlChange);
  window.addEventListener("hashchange", handleUrlChange);

  // Additional event listeners for comprehensive URL change detection
  // Listen for custom events that might be dispatched by SPA frameworks
  window.addEventListener("locationchange", handleUrlChange);

  // Create a custom URL change dispatcher for SPAs that don't use standard history methods
  const dispatchUrlChange = () => {
    window.dispatchEvent(
      new CustomEvent("locationchange", {
        detail: { url: window.location.href },
      }),
    );
  };

  // Expose the dispatcher globally for other parts of the application to use
  if (typeof window !== "undefined") {
    (window as any).sb2bDispatchUrlChange = dispatchUrlChange;
  }

  // Listen for DOM mutations that might indicate URL changes in SPAs
  let mutationTimeout: NodeJS.Timeout;
  const mutationObserver = new MutationObserver((mutations) => {
    // Clear any existing timeout to debounce the check
    if (mutationTimeout) {
      clearTimeout(mutationTimeout);
    }

    // Check if any mutation might indicate a URL change
    const hasSignificantChange = mutations.some((mutation) => {
      // Check for changes in elements that might indicate navigation
      if (mutation.type === "childList") {
        const addedNodes = Array.from(mutation.addedNodes);
        const removedNodes = Array.from(mutation.removedNodes);

        // Look for elements that might indicate page navigation
        const hasNavigationElements = [...addedNodes, ...removedNodes].some(
          (node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              const element = node as Element;
              // Check for common navigation indicators
              return (
                element.matches?.(
                  'main, [role="main"], .main-content, .page-content',
                ) ||
                element.querySelector?.(
                  'main, [role="main"], .main-content, .page-content',
                )
              );
            }
            return false;
          },
        );

        return hasNavigationElements;
      }
      return false;
    });

    if (hasSignificantChange) {
      // Debounce the check to avoid excessive calls
      mutationTimeout = setTimeout(handleUrlChange, 100);
    }
  });

  // Start observing the document body for navigation-related changes
  mutationObserver.observe(document.body, {
    childList: true,
    subtree: true,
  });

  // Initialize with current URL
  currentVariantId = getVariantFromUrl(window.location.href);

  // Return cleanup function
  return function cleanup() {
    history.pushState = originalPushState;
    history.replaceState = originalReplaceState;
    window.removeEventListener("popstate", handleUrlChange);
    window.removeEventListener("hashchange", handleUrlChange);
    window.removeEventListener("locationchange", handleUrlChange);
    mutationObserver.disconnect();
    if (mutationTimeout) {
      clearTimeout(mutationTimeout);
    }
  };
};

// Function to handle product variant change events and update prices
export const handleProductVariantChange = ({
  b2bProducts,
  moneyFormat,
  currencyRate,
  taxDisplay,
  settingUnitPrice,
}: {
  b2bProducts: B2BProduct[];
  moneyFormat: string;
  currencyRate: number;
  taxDisplay: TaxDisplaySetting;
  settingUnitPrice?: UnitPriceSetting;
}) => {
  // Track active price updates to prevent flickering
  const activePriceUpdates = new Set<string>();

  // Debounced function to handle variant changes
  const debouncedVariantChange = debounce((event: any) => {
    const { productId, variant } = event.detail;

    // Create a unique key for this update to prevent duplicates
    const updateKey = `${productId}-${variant.id}`;

    // If this update is already in progress, skip it
    if (activePriceUpdates.has(updateKey)) {
      return;
    }

    // Mark this update as active
    activePriceUpdates.add(updateKey);

    // Find the B2B product that contains this variant
    const b2bProduct = b2bProducts.find((p) =>
      p.variants.some((v) => v.id === variant.id),
    );

    if (!b2bProduct) {
      // Remove from active updates
      activePriceUpdates.delete(updateKey);
      return;
    }

    // Check if this is a B2B variant
    if (!variant.isB2bVariant) {
      // Remove from active updates
      activePriceUpdates.delete(updateKey);
      return;
    }

    // Set flag to prevent observerProductsList from triggering during variant price update
    window.sb2bProductsListPriceEditing = true;

    // Use customProductPrice to update the price
    // This will handle all the complex price update logic
    customProductPrice({
      b2bProduct: b2bProduct,
      moneyFormat: moneyFormat,
      defaultSelectedVariantId: variant.id,
      currencyRate: currencyRate,
      settingUnitPrice: settingUnitPrice,
      taxDisplay: taxDisplay,
      skipVariantChangeListener: true, // Skip duplicate event listener
    });

    // Clear the flag after a short delay to allow the price update to complete
    setTimeout(() => {
      window.sb2bProductsListPriceEditing = false;
      // Remove from active updates
      activePriceUpdates.delete(updateKey);
    }, 200);
  }, 300); // 300ms debounce delay

  // Listen for the custom variant change event
  document.addEventListener(
    "sb2b-product-variant-change",
    debouncedVariantChange,
  );

  // Return cleanup function
  return () => {
    document.removeEventListener(
      "sb2b-product-variant-change",
      debouncedVariantChange,
    );
    activePriceUpdates.clear();
  };
};

export function customProductsListPrice({
  moneyFormat,
  b2bProducts,
  updateB2bProducts,
  currencyRate,
  hidePriceSetting,
  mainB2bProduct,
  taxDisplay,
}: {
  moneyFormat: string;
  b2bProducts: B2BProduct[];
  updateB2bProducts: any;
  currencyRate: number;
  hidePriceSetting?: HidePriceSetting;
  mainB2bProduct?: B2BProduct;
  taxDisplay: TaxDisplaySetting;
}) {
  observerProductsList();
  const productsQueue = new Queue(productsQueueProcess);
  async function productsQueueProcess(_: any, cb: any) {
    const priceElements = $(`${snapB2bSelector}:not(.snap-b2b-processed)`);

    if (priceElements.length < 1) return cb();
    let completeTask = false;

    try {
      setTimeout(() => {
        if (!completeTask) {
          completeTask = true;
          cb();
        }
      }, 3000);
      const productIds = [
        ...new Set(
          priceElements.map(function () {
            return (
              gidPrefix.product +
              ($(this).attr("snap-b2b-product-id") || "7781685526617")
            );
          }),
        ),
      ];
      await updateB2bProducts(productIds);
    } catch (error) {
      console.error(error);
    } finally {
      displayPrices(priceElements, mainB2bProduct, taxDisplay);
      displayTaxPriceForAllProducts(
        priceElements,
        b2bProducts,
        taxDisplay,
        moneyFormat,
      );
      if (!completeTask) {
        completeTask = true;
        cb();
      }
    }
  }

  function hideSubscriptionBlockWhenB2B(
    mainB2bProduct: B2BProduct | undefined,
    shopAllowList: string[],
  ): void {
    const inB2BContext = mainB2bProduct?.isB2bProduct === true;
    const shopAllowed =
      shopAllowList.length === 0 ||
      shopAllowList.includes(window.Shopify?.shop ?? "");
    if (inB2BContext && shopAllowed) {
      document
        .querySelectorAll(HIDE_SUBSCRIPTION_BLOCK_SELECTOR.join(","))
        .forEach((el) => {
          (el as HTMLElement).style.display = "none";
        });
    }
  }

  function displayPrices(
    elements: JQuery<HTMLElement>,
    mainB2bProduct: B2BProduct | undefined,
    taxDisplay?: TaxDisplaySetting,
  ) {
    window.sb2bProductsListPriceEditing = true;
    hideSubscriptionBlockWhenB2B(mainB2bProduct, SHOPS_HIDE_SUBSCRIPTION_BLOCK);
    elements.each(function () {
      try {
        const productId =
          gidPrefix.product + $(this).attr("snap-b2b-product-id");
        const b2bProduct = b2bProducts.find(({ id }) => id === productId);

        if (!b2bProduct) return undefined;

        // Skip variant-specific elements that are already processed by variant change handler
        if ($(this).is(selectors.SNAP_B2B_VARIANT_PRICE)) {
          const variantId =
            gidPrefix.variant + $(this).attr("snap-b2b-variant-id");
          const variant = b2bProduct.variants.find((v) => v.id === variantId);

          // If this is a B2B variant and the element is already processed, skip it
          if (variant?.isB2bVariant && $(this).hasClass("snap-b2b-processed")) {
            return undefined;
          }
        }
        // Hide price
        if (b2bProduct.isHidden) {
          document
            .querySelectorAll(HIDE_PRICE_SELECTOR.join(","))
            .forEach((el) => {
              const element = el as HTMLElement;
              element.style.display = mainB2bProduct?.isHidden ? "none" : "";
            });

          if ($(this).is(selectors.SNAP_B2B_PRODUCT_COMPARE_PRICE)) {
            $(this).css("display", "none");
            return;
          }
          $(this).html(
            hidePriceSetting?.logic === "hide_price_only"
              ? ""
              : `<div class="snap-b2b-hide-price-replace-text">${hidePriceSetting?.replacePriceWith || ""}</div>`,
          );
          $(this).find("a").attr("target", "_self");
          $(this).on("click", function (event) {
            event.stopPropagation();
          });

          $('form[action*="/cart/add"]:visible').each(function () {
            const plainProductId = $(this).find('[name="product-id"]').val();

            const isValidForm =
              $(this).width()! > 0 &&
              $(this).height()! > 0 &&
              +$(this).css("opacity") > 0 &&
              plainProductId === productId.split("/").pop();

            if (isValidForm) {
              replaceWithRegistrationFormButton(
                $(this),
                hidePriceSetting!.isShowRegistrationFormButton,
              );
            }
          });

          if (window.Shopify.shop == "fashionistaeyewear.myshopify.com") {
            // Hide all <gp-product-quantity> elements, which may be dynamically created by GemPages.
            // GemPages uses a tag, not just a class, so we must target by tag name as well as class.
            // MutationObserver is used to ensure that any new <gp-product-quantity> elements are also hidden as they appear.
            // Function to hide all <gp-product-quantity> elements in the document
            const hideGempageQuantityElements = () => {
              // Hide all <gp-product-quantity> and <gp-button> elements in the document
              // Hide <gp-product-quantity> elements and <gp-button> elements that are type="submit"
              document.querySelectorAll('gp-product-quantity').forEach((el) => {
                (el as HTMLElement).style.display = 'none';
              });
              // Find all <gp-button> elements that are actually buttons
              document.querySelectorAll('gp-button').forEach((el) => {
                el.querySelectorAll('button[name="add"]').forEach((btn) => {
                  (btn as HTMLElement).style.display = 'none';
                });
              });                
            };

            // Hide any existing <gp-product-quantity> elements immediately
            hideGempageQuantityElements();

            // Set up MutationObserver to hide new <gp-product-quantity> elements as they are added to the DOM
            const gempageQuantityObserver = new MutationObserver(() => {
              hideGempageQuantityElements();
            });

            // Observe changes to the document body subtree to catch dynamic node insertions
            gempageQuantityObserver.observe(document.body, {
              childList: true,
              subtree: true
            });
          }

          return undefined;
        }

        const isInCart =
          $(this).closest(
            'cart-drawer, cart-notification, #cart-drawer, [id*="cart"], [class*="cart-drawer"], [class*="cart-notification"]',
          ).length > 0;

        const isInSearch =
          $(this).closest(
            '[class*="search"], [id*="search"], .search-results, [data-search-results], .predictive-search, [class*="predictive"]',
          ).length > 0;

        const isSearchPage =
          (window as any).sb2bGlData?.request?.page_type === "search";
        const isProductPage =
          (window as any).sb2bGlData?.request?.page_type === "product";

        const isMainProductContext =
          mainB2bProduct?.id === b2bProduct.id &&
          !isInCart &&
          (isProductPage || (!isInSearch && !isSearchPage));

        if (isMainProductContext) {
          let currentVariantId = new URLSearchParams(window.location.search).get("variant");
          if (!currentVariantId) {
            const formObj = document.querySelector('form[action*="/cart/add"] input[name="id"]');
            if (formObj) currentVariantId = (formObj as HTMLInputElement).value;
          }
          if (!currentVariantId && window.ShopifyAnalytics?.meta?.selectedVariantId) {
            currentVariantId = String(window.ShopifyAnalytics.meta.selectedVariantId);
          }
          if (!currentVariantId) {
            currentVariantId = b2bProduct.minPriceVariantId.split("/").pop();
          }

          if (currentVariantId) {
            const detailVariantId = gidPrefix.variant + currentVariantId;
            window.dispatchEvent(
              new CustomEvent("sb2bSelectedVariantChanged", {
                detail: { variantId: detailVariantId }
              })
            );
          }

          return undefined;
        }

        // product price
        if ($(this).is(selectors.SNAP_B2B_PRODUCT_PRICE)) {
          const settingUnitPrice = (window as any).sb2bGlData?.unitPriceSettings?.find(
            (s: UnitPriceSetting) => s.id === b2bProduct.id,
          );
          let displayedVariant: B2bVariant | undefined = undefined;

          if (b2bProduct.isB2bProduct) {
            // Custom hide element logic
            // If b2b product want to hide element such as: promotion badge, sale badge,...
            if ($(this).is(HIDE_ELEMENT_FOR_B2B_PRODUCT_SELECTOR)) {
              $(this).css("display", "none");
            }

            if ($(this).is(selectors.SNAP_B2B_PRODUCT_COMPARE_PRICE)) {
              $(this).hide();
              return undefined;
            }
            if ($(this).is(selectors.SNAP_B2B_VARIANT_PRICE)) {
              const variantId =
                gidPrefix.variant + $(this).attr("snap-b2b-variant-id");
              displayedVariant = b2bProduct.variants.find(
                (v) => v.id === variantId,
              );

              // start  quick modal
              const quickModal = $(this)
                .closest(selectors.SNAP_B2B_QUICK_MODAL)
                .first();

              if (quickModal.length > 0) {
                const cVariants = getCVariants(b2bProduct.variants);
                if (cVariants.length > 0)
                  // push pricing to cart
                  window.dispatchEvent(
                    new CustomEvent("sb2bCartPush", {
                      detail: {
                        cVariants,
                      },
                    }),
                  );

                // custom checkout
                const customQuickModalCheckout = (b2bVariant: B2bVariant) => {
                  try {
                    const btns = quickModal.find(
                      selectors.SNAP_B2B_QUICK_MODAL_CHECKOUT_BTN,
                    );
                    btns.each(function () {
                      const checkoutBtn = overrideDynamicCheckoutBtn(
                        $(this)[0],
                      );
                      checkoutBtn.onclick = (e) => {
                        handleDynamicCheckout(b2bVariant, e, currencyRate);
                      };
                    });
                  } catch (error) {
                    console.error(error);
                  }
                };

                // observer variant change
                const addToCartForm = quickModal
                  .find('form[action*="/cart/add"]')
                  .not(".snap-b2b-processed");
                if (addToCartForm) {
                  addToCartForm
                    .addClass("snap-b2b-processed")
                    .find('input[name="id"]')
                    .on("change", function () {
                      const variantId = gidPrefix.variant + $(this).val();
                      if (
                        b2bProduct.variants.map((v) => v.id).includes(variantId)
                      )
                        window.dispatchEvent(
                          new CustomEvent(
                            "sb2bQuickModalProductVariantChange",
                            {
                              detail: {
                                variantId,
                              },
                            },
                          ),
                        );
                    });
                }

                //listener variant change
                //  flag to avoid multiple listener
                try {
                  window.sb2bQuickModalAbortController?.abort();
                } catch (error) {
                  console.error(error);
                }
                const abortController = new AbortController();
                window.sb2bQuickModalAbortController = abortController;

                // handle variant change
                const handleVariantChange = debounce(async (event: Event) => {
                  try {
                    if (!document.contains(quickModal[0])) return;
                    const id = (event as CustomEvent).detail?.variantId;
                    const b2bVariant = b2bProduct.variants.find(
                      (v) => v.id === id,
                    );

                    if (!b2bVariant) return undefined;
                    const priceContainerHtml = getPriceContainerHtml({
                      price: b2bVariant.price,
                      comparePrice: b2bVariant.compareAtPrice,
                      originalPrice: (b2bVariant as any).originalPrice,
                      priceDisplayType: b2bVariant.isB2bVariant
                        ? b2bVariant.pricingSetting.priceDisplayType
                        : "SHOW_NEW_PRICE_AND_COMPARE_AT_PRICE",
                      moneyFormat,
                      taxDisplay,
                      b2bProduct,
                      // subfix: "hello",
                    });
                    quickModal
                      .find(selectors.SNAP_B2B_PRODUCT_PRICE)
                      .html(priceContainerHtml)
                      .addClass("snap-b2b-processed");
                    customQuickModalCheckout(b2bVariant);
                  } catch (error) {
                    console.error(error);
                  }
                }, 300);

                window.addEventListener(
                  "sb2bQuickModalProductVariantChange",
                  handleVariantChange,
                  { signal: abortController.signal },
                );
                customQuickModalCheckout(displayedVariant as any);
              }
              // end  quick modal
            } else {
              displayedVariant = b2bProduct.variants.find(
                (v) => v.id === b2bProduct.minPriceVariantId,
              );
            }
          }

          if (!displayedVariant) {
            displayedVariant = b2bProduct.variants.find(
              (v) => v.id === b2bProduct.minPriceVariantId,
            );
          }
          if (!displayedVariant) return undefined;

          const minPriceVariant = b2bProduct.variants.find(
            (v) => v.id === b2bProduct.minPriceVariantId,
          );
          if (!minPriceVariant) return undefined;
          const variantUnitPriceSetting = settingUnitPrice?.variants?.find(
            (v: UnitPriceVariant) => v.id === minPriceVariant.id,
          );

          const priceContainerHtml = getPriceContainerHtml({
            price: displayedVariant.price,
            comparePrice: displayedVariant.compareAtPrice,
            originalPrice: displayedVariant.originalPrice,
            priceDisplayType: displayedVariant.isB2bVariant
              ? displayedVariant.pricingSetting.priceDisplayType
              : "SHOW_NEW_PRICE_AND_COMPARE_AT_PRICE",
            moneyFormat,
            taxDisplay,
            b2bProduct,
            variantUnitPriceSetting,
            subfix:
              window.Shopify.shop === "bramart.myshopify.com"
                ? " IVA inclusa"
                : "",
          });
          $(this).html(priceContainerHtml);
          return undefined;
        }

        // hidden element ( use when need custom )
        if ($(this).is(selectors.SNAP_B2B_HIDE_ELEMENT)) {
          if (!b2bProduct.isHidden) return undefined;
          // registration form button
          if (
            hidePriceSetting?.isShowRegistrationFormButton.value === "yes" &&
            $(this).is(selectors.SNAP_B2B_HIDE_REGISTRATION_FORM_BUTTON)
          ) {
            replaceWithRegistrationFormButton(
              $(this),
              hidePriceSetting.isShowRegistrationFormButton,
            );
            return undefined;
          }
          $(this).hide();
        }

        // theme trade
        if ($(this).is(".variant-item__price ")) {
          const variantId =
            gidPrefix.variant + $(this).attr("snap-b2b-variant-id");
          const b2bVariant = b2bProduct.variants.find(
            (v) => v.id === variantId,
          );
          if (!b2bVariant?.isB2bVariant) return undefined;
          const priceContainerHtml = getPriceContainerHtml({
            // ...b2bVariant,
            price: b2bVariant.price,
            comparePrice: b2bVariant.compareAtPrice,
            originalPrice: b2bVariant.originalPrice,
            priceDisplayType: b2bVariant.pricingSetting.priceDisplayType,
            moneyFormat,
            taxDisplay,
            b2bProduct,
            subfix: " / ea",
          });
          $(this).html(priceContainerHtml);
          return undefined;
        }
        if ($(this).is(".variant-item__totals")) {
          const variantId =
            gidPrefix.variant + $(this).attr("snap-b2b-variant-id");
          const b2bVariant = b2bProduct.variants.find(
            (v) => v.id === variantId,
          );
          if (!b2bVariant?.isB2bVariant) return undefined;
          const quantity: number = +($(this)
            .closest("tr")
            .find(".quantity__input")
            .val() as any);
          const priceContainerHtml = `<span class="snap-b2b-trade-new-variant-item-total-price" >${formatMoney(quantity * b2bVariant.price, moneyFormat)}</span>`;
          $(this).html(priceContainerHtml);
          return undefined;
        }
        if ($(this).is(".totals__subtotal-value")) {
          let price = 0;
          $(this)
            .closest("quick-order-list")
            .find(".quantity__input")
            .each(function () {
              const variantId =
                gidPrefix.variant + $(this).attr("data-quantity-variant-id");
              const quantity: number = +($(this)
                .closest("tr")
                .find(".quantity__input")
                .val() as any);
              const b2bVariant = b2bProduct.variants.find(
                (v) => v.id === variantId,
              );
              if (!b2bVariant) return undefined;
              price += b2bVariant.price * quantity;
            });
          const priceContainerHtml = `<span class="snap-b2b-trade-new-product-total-price" >${formatMoney(price, moneyFormat)}</span>`;
          $(this).html(priceContainerHtml);
          return undefined;
        }
      } catch (error) {
        console.error(error);
      } finally {
        $(this).addClass("snap-b2b-processed");
      }
    });

    setTimeout(() => delete window.sb2bProductsListPriceEditing, 10);
  }

  function displayTaxPriceForAllProducts(
    elements: JQuery<HTMLElement>,
    b2bProducts: B2BProduct[],
    taxDisplay: TaxDisplaySetting,
    moneyFormat: string,
  ) {
    if (!taxDisplay) return;
    elements.each(function () {
      const productId = gidPrefix.product + $(this).attr("snap-b2b-product-id");
      const b2bProduct = b2bProducts.find(({ id }) => id === productId);
      if (!b2bProduct) return;
      const variantId = gidPrefix.variant + $(this).attr("snap-b2b-variant-id");
      const displayedVariant =
        b2bProduct.variants.find((v) => v.id === variantId) ||
        b2bProduct.variants.find((v) => v.id === b2bProduct.minPriceVariantId);

      if (mainB2bProduct?.id === b2bProduct.id) {
        return;
      }
      if (displayedVariant && !b2bProduct.isHidden) {
        let taxContainer = $(this).find(".snap-b2b-new-product-tax-container");
        if (taxContainer.length === 0) {
          taxContainer = $(
            '<span class="snap-b2b-new-product-tax-container" style="display: flex;"></span>',
          );
          $(this).append(taxContainer);
        }
        if (taxDisplay.displayTax) {
          const taxHtml = renderTaxPriceHtml(
            displayedVariant.price,
            taxDisplay,
            b2bProduct,
            moneyFormat,
          );
          if (taxHtml) {
            taxContainer.html(taxHtml);
            // Force visibility after setting HTML
            taxContainer.show();
          }
        } else {
          taxContainer.hide();
        }
      }
    });
  }

  productsQueue.add(null);

  window.addEventListener("sb2bProductsListChanged", () => {
    if (productsQueue.processing) {
      productsQueue.queue = [];
    }
    productsQueue.add(null);
  });
}
export function customProductPrice({
  b2bProduct,
  moneyFormat,
  defaultSelectedVariantId,
  currencyRate,
  settingUnitPrice,
  taxDisplay,
  skipVariantChangeListener = false,
}: {
  b2bProduct: B2BProduct;
  moneyFormat: string;
  defaultSelectedVariantId: string;
  currencyRate: number;
  settingUnitPrice?: UnitPriceSetting;
  taxDisplay: TaxDisplaySetting;
  skipVariantChangeListener?: boolean;
}) {
  // hide price
  if (b2bProduct.isHidden) {
    $(selectors.SNAP_B2B_DYNAMIC_CHECKOUT_BTN).hide();
    return;
  }

  // b2b price
  let selectedVariantId = defaultSelectedVariantId;
  let bssAddOn = 0;

  function customPrice() {
    const selectedVariant = b2bProduct.variants.find(
      (variant) => variant.id === selectedVariantId,
    );
    if (!selectedVariant) {
      return;
    }

    const variantUnitPriceSetting = settingUnitPrice?.variants.find(
      (v) => v.id === selectedVariantId,
    );

    const priceDisplayType = selectedVariant.isB2bVariant
      ? selectedVariant.pricingSetting.priceDisplayType
      : "SHOW_NEW_PRICE_AND_COMPARE_AT_PRICE";

    const priceContainerHtml = getPriceContainerHtml({
      // ...selectedVariant,
      price: selectedVariant.price + (bssAddOn * currencyRate),
      comparePrice: selectedVariant.compareAtPrice,
      originalPrice: (selectedVariant as any).originalPrice,
      priceDisplayType,
      moneyFormat,
      variantUnitPriceSetting,
      taxDisplay,
      b2bProduct,
    });
    if (
      window.Shopify.shop === "georgie-wykeham-designs.myshopify.com" ||
      window.Shopify.shop === "longbd-dev.myshopify.com"
    ) {
      const blockReload = document.querySelectorAll(
        ".no-js-hidden[id^='price-template--']",
      );

      if (blockReload.length > 0) {
        blockReload.forEach((el) => {
          el.removeAttribute("id");
        });
      }
    }

    const priceSelectors = `[snap-b2b-product-price][snap-b2b-product-id="${b2bProduct.id.split("/").pop()}"]`;
    const priceElements = $(priceSelectors);

    priceElements.each(function () {
      if ($(this).is(selectors.SNAP_B2B_PRODUCT_COMPARE_PRICE)) {
        $(this).hide();
        return;
      }

      if (
        window.Shopify.shop === "y1ukt1-zx.myshopify.com" ||
        window.Shopify.shop === "longbd-dev.myshopify.com"
      ) {
        $(this).parent().hide();
        const $container = $(this).parent().parent();
        $container
          .find(
            ".snap-b2b-new-product-price-container, .snap-b2b-new-product-unit-price-container, .snap-b2b-new-product-tax-container",
          )
          .remove();
        $container.append(priceContainerHtml);
        $(this).addClass("snap-b2b-processed");
      } else {
        $(this).html(priceContainerHtml);
        $(this).addClass("snap-b2b-processed");
      }
    });
  }

  function customProductPageDynamicCheckout() {
    const hasB2bVariants = b2bProduct.variants.some((v) => v.isB2bVariant);

    if (!hasB2bVariants) return;

    const interval = setInterval(() => {
      const checkoutButtons = document.querySelectorAll(
        selectors.SNAP_B2B_DYNAMIC_CHECKOUT_BTN,
      );

      checkoutButtons.forEach((btn) => {
        if (
          btn.classList.contains("snap-b2b-processed") ||
          !$(btn).is(":visible")
        )
          return;

        btn.classList.add("snap-b2b-processed");
        const checkoutBtn = overrideDynamicCheckoutBtn(btn as HTMLElement);
        checkoutBtn.onclick = async (e) => {
          const selectedVariant = b2bProduct.variants.find(
            (v) => v.id === selectedVariantId,
          );

          handleDynamicCheckout(selectedVariant as B2bVariant, e, currencyRate);
        };
      });
    }, 500);
    setTimeout(() => clearInterval(interval), 5000);
  }

  const windowLoadCb = () => {
    observerProductVariant(b2bProduct.variants.map((v) => v.id));
    // customProductPageDynamicCheckout();
  };

  if (document.readyState === "complete") {
    // The window is already loaded
    windowLoadCb();
  } else {
    // The window has not loaded yet, add an event listener
    window.addEventListener("load", windowLoadCb);
  }

  // Only add variant change listener if not called from handleProductVariantChange
  if (!skipVariantChangeListener) {
    window.addEventListener("sb2bSelectedVariantChanged", (event) => {
      const id = (event as CustomEvent).detail?.variantId;

      if (b2bProduct.variants.find((v) => v.id === id)) {
        const isActualVariantChange = id !== selectedVariantId;
        selectedVariantId = id;
        if (isActualVariantChange) {
          bssAddOn = 0;
        }
        customPrice();
        // showTaxPrice({ b2bProducts: [b2bProduct], taxDisplay });
      }
    });
  }

  const isBssIntegrationShop = SHOPS_BSS_OPTIS_INTEGRATION.includes(
    window.Shopify.shop,
  );

  if (window.sb2bGlData.request.page_type === "product" && isBssIntegrationShop) {
    function applyBssPriceAddOn(): void {
      bssAddOn =
        (window as any).BSS_PO?.getSelectedOptions?.getTotalPriceAddOn?.() ?? 0;
      customPrice();
    }

    (["BSSOptionSelectionChanged", "BSSchangeProductPrice"] as const).forEach(
      (eventName) => {
        document.addEventListener(eventName, applyBssPriceAddOn);
      },
    );
  }

  customPrice();
  // showTaxPrice({ b2bProducts: [b2bProduct], taxDisplay });
  customProductPageDynamicCheckout();

  // custom sub total price
  const subTotalPriceElements = $(selectors.SNAP_B2B_PRODUCT_SUB_TOTAL_PRICE);

  if (subTotalPriceElements.length > 0) {
    function customSubTotalPrice() {
      try {
        const quantityInput = $(
          selectors.SNAP_B2B_PRODUCT_QUANTITY_INPUT,
        ).first();
        if (!quantityInput) {
          return;
        }

        const quantity = +quantityInput.val()!;
        const selectedVariant = b2bProduct.variants.find(
          (variant) => variant.id === selectedVariantId,
        );
        if (!selectedVariant) {
          return;
        }

        const subtotalPrice = quantity * selectedVariant.price;
        const priceContainerHtml = `<span class="snap-b2b-new-product-subtotal-price" >${formatMoney(subtotalPrice, moneyFormat)}</span>`;

        $(selectors.SNAP_B2B_PRODUCT_SUB_TOTAL_PRICE)
          .first()
          .html(priceContainerHtml)
          .addClass("snap-b2b-processed");
      } catch (error) {
        console.error(error);
      }
    }
    $(selectors.SNAP_B2B_PRODUCT_QUANTITY_INPUT)
      .first()
      .on("change", customSubTotalPrice);
    customSubTotalPrice();
  }
}

// export function showTaxPrice({
//   b2bProducts,
//   taxDisplay,
// }: {
//   b2bProducts: B2BProduct[];
//   taxDisplay: TaxDisplaySetting;
// }) {
//   const elementPrice = $(
//     `[snap-b2b-product-price]:not(.snap-b2b-tax-processed)`,
//   );
//   if (elementPrice.length === 0) return;

//   Array.from(elementPrice).forEach((item, index) => {
//     const productId =
//       gidPrefix.product + item.getAttribute("snap-b2b-product-id");
//     const b2bProduct = b2bProducts.find(({ id }) => id === productId);
//     if (!b2bProduct) return;

//     const  = getTaxPrice(b2bProduct, taxDisplay);
//   });
// }

async function handleDynamicCheckout(
  b2bVariant: B2bVariant,
  e: MouseEvent,
  currencyRate: number,
) {
  e.preventDefault();
  e.stopImmediatePropagation();
  e.stopPropagation();
  const data = {
    updatedAt: new Date().toISOString(),
    currencyRate,
    variants: getCVariants([b2bVariant]),
  };
  window.open(
    `${(window.Shopify as any).routes.root}cart/${b2bVariant.id.split("/").pop()}:1?attributes[snap_b2b_data]=${encodeURIComponent(JSON.stringify(data))}`,
    "_self",
  );
}

function overrideDynamicCheckoutBtn(btn: HTMLElement) {
  // Find the dynamic checkout button
  let checkoutBtn = btn.querySelector(".snap-b2b-custom-dynamic-checkout");

  if (!checkoutBtn) {
    // Ensure the button has a relative position
    btn.style.position = "relative";

    // Create and append the dynamic checkout button
    const newCheckoutDiv = document.createElement("div");
    newCheckoutDiv.className = "snap-b2b-custom-dynamic-checkout";
    btn.appendChild(newCheckoutDiv);

    // Get and apply the border radius
    const borderRadius = window.getComputedStyle(btn).borderRadius;
    newCheckoutDiv.style.borderRadius = borderRadius;

    checkoutBtn = newCheckoutDiv;
  }

  return checkoutBtn as HTMLElement;
}

function replaceWithRegistrationFormButton(
  element: JQuery<HTMLElement>,
  { value, registrationForm }: HidePriceSetting["isShowRegistrationFormButton"],
) {
  if (Shopify.shop === "fashionistaeyewear.myshopify.com") {
    element = $(document.querySelector(".custom_hide_price") as HTMLElement);
    element.css("display", "block");
  }
  if (value === "no") return element.hide();

  let text = "Request to become wholesaler";

  if (window.Shopify.shop === "bqiezr-zr.myshopify.com") {
    text = "Login to see price";
  } else if (window.Shopify.shop === "jtauc4-v8.myshopify.com") {
    text = "Request for a Quotation";
  } else if (window.Shopify.shop === "packundsatt.myshopify.com") {
    text = "Login/ Registrieren";
  } else if (window.Shopify.shop === "rk3qzv-9g.myshopify.com") {
    text = "Become a provider";
  } else if (window.Shopify.shop === "Request to become wholesaler") {
    text = "Apply for a trade account";
  }

  const btn = $("<div>", {
    text,
    class: "snap-b2b-hide-registration-form-button-inner",
    id: "snap-b2b-request-to-become-wholesaler-btn",
    click: function () {
      // Attach click event directly
      window.open(`/pages/${registrationForm?.handle}`, "_self");
    },
  });
  element.empty().append(btn);
}

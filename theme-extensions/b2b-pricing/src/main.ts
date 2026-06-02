import $ from "jquery";
import { getProductByIds, updateCartAttributes } from "./api";
import { updateCartNote } from "./cart";
import { ALLOW_CHECKING_ERROR_FROM_OTHER_APPS, gidPrefix, SHOPS_DISABLE_CHECKOUT_BUTTON } from "./constants";
import type { B2BProduct, LqProduct } from "./interfaces";
import {
  findOrderLimitSettingMatchConditions,
  groupItemsByProductId,
  showModal,
  validateCheckout,
} from "./order-limit";
import {
  customProductPrice,
  customProductsListPrice,
  detectProductListUrlChanges,
  handleProductVariantChange,
} from "./product";
import {
  convertLqProductToProduct,
  detectVariantChangeByUrl,
  extractVariantIdsAndQuantity,
  filterActivePricingSettingsUpgrade,
  filterActiveQuantityBreakSettings,
  getCustomerSegmentMembership,
  getTaxDisplaySetting,
  isActiveHidePriceSetting,
  mergeUniqueVariantIds,
} from "./utils";

// Event retry mechanism for quantity-breaks communication
let eventRetryCount = 0;
let eventRetryInterval: NodeJS.Timeout | null = null;
let isEventAcknowledged = false;

function sendPriceSettingDoneEvent(isB2bProduct: boolean): void {
  // Reset state for new event sending
  eventRetryCount = 0;
  isEventAcknowledged = false;

  // Clear any existing interval
  if (eventRetryInterval) {
    clearInterval(eventRetryInterval);
  }

  // Listen for acknowledgment from quantity-breaks
  const handleAcknowledgment = (event: Event) => {
    const customEvent = event as CustomEvent;
    if (customEvent.detail?.source === "quantity-breaks") {
      isEventAcknowledged = true;
      if (eventRetryInterval) {
        clearInterval(eventRetryInterval);
        eventRetryInterval = null;
      }
      window.removeEventListener(
        "price-setting-acknowledged",
        handleAcknowledgment,
      );
    }
  };

  window.addEventListener("price-setting-acknowledged", handleAcknowledgment);

  // Function to send the event
  const sendEvent = () => {
    if (isEventAcknowledged || eventRetryCount >= 20) {
      if (eventRetryInterval) {
        clearInterval(eventRetryInterval);
        eventRetryInterval = null;
      }
      window.removeEventListener(
        "price-setting-acknowledged",
        handleAcknowledgment,
      );
      return;
    }

    eventRetryCount++;
    window.dispatchEvent(
      new CustomEvent("price-setting-done", {
        detail: {
          isB2bProduct,
          attempt: eventRetryCount,
        },
      }),
    );
  };

  // Send first event immediately
  sendEvent();

  // Set up retry interval (100ms = 0.1s)
  if (!isEventAcknowledged && eventRetryCount < 20) {
    eventRetryInterval = setInterval(sendEvent, 100);
  }
}
function waitForProductCardBadges(b2bProducts: B2BProduct[], pageType: string) {
  const elements = {
    listPage: ".product-card .product-card__info .product-card__title",
    productPage: ".product__content .product__badges",
  };
  const a = document.querySelectorAll(
    pageType === "product" ? elements.productPage : elements.listPage,
  );
  Array.from(a).map((item) => {
    const badges = item.querySelector(".product-card__badges");
    const priceB2C =
      Number(item.getAttribute("product-card__badges_price")) / 100;
    if (badges) {
      if (b2bProducts.length > 0) {
        const b2bProduct = b2bProducts.find(
          (p) =>
            p.id.split("/").pop() ===
            item.getAttribute("product-card__badges_id"),
        );
        if (b2bProduct && b2bProduct.isB2bProduct) {
          const percentage = ((priceB2C - b2bProduct.price) / priceB2C) * 100;
          const span = document.createElement("span");
          span.className =
            "product-card__badge product-card__badge--discount product-card__badge--square product-card__badge_custom";
          span.style.backgroundColor = "#2b6a9b";
          span.innerHTML = `<span class="percentage">${percentage.toFixed(0)}</span>% off`;
          badges.appendChild(span);
        }
      }
    } else {
      if (b2bProducts.length > 0) {
        const b2bProduct = b2bProducts.find(
          (p) =>
            p.id.split("/").pop() ===
            item.getAttribute("product-card__badges_id"),
        );
        if (b2bProduct && b2bProduct.isB2bProduct) {
          const percentage = ((priceB2C - b2bProduct.price) / priceB2C) * 100;
          const span = document.createElement("span");
          span.className = "product-card__badges";
          span.innerHTML = `<span class="product-card__badge product-card__badge--discount product-card__badge--square product-card__badge_custom" style="background-color: rgb(43, 106, 155);"><span class="percentage">${percentage.toFixed(0)}</span>% off</span>`;
          item.appendChild(span);
        }
      }
    }
  });
}
async function main() {
  // Debug logging for specific shop

  const {
    sb2bCpData: cpData,
    Shopify: shopifyData,
    sb2bGlData: glData,
    taxDisplaySetting,
    Shopify,
  } = window;

  const {
    customer,
    pricing_settings,
    localization: { market },
    hide_price_setting: hidePriceSetting,
    shop: { money_format, money_with_currency_format, permanent_domain },
  } = glData;
  const currencyRate = Shopify?.currency?.rate
    ? +Shopify.currency.rate || 1
    : 1;
  const quantity_breaks_settings = pricing_settings.filter(
    (setting) => setting?.settingB2BPricingType == "QUANTITY_BREAK",
  );
  const activePricingSettings = filterActivePricingSettingsUpgrade({
    customer,
    pricingSettings: pricing_settings || [],
    market: market.handle,
  });

  // Process customer segments per quantity break setting
  const quantityBreakSegmentMembership: Record<number, boolean> = {};

  // Filter settings that use customer segments (using any type to handle extended interface)
  const settingsWithCustomerSegments = quantity_breaks_settings.filter(
    (setting: any) => setting.applyCustomerType === "CUSTOMER_SEGMENTS",
  );

  if (customer && customer.id && settingsWithCustomerSegments.length > 0) {
    // Create concurrent API requests for all settings
    const segmentMembershipPromises = settingsWithCustomerSegments.map(
      async (setting: any) => {
        const segmentIds = setting.applyCustomerValueJson
          .map((segment: any) => segment.id.split("/").pop())
          .filter((id: string) => Boolean(id));

        if (segmentIds.length > 0) {
          try {
            // Make API call for this specific setting's segments
            const customerDataWithSegments = await getCustomerSegmentMembership(
              segmentIds,
              customer.id.toString(),
            );

            return {
              settingId: setting.id,
              isMember: customerDataWithSegments.isMember,
            };
          } catch (error) {
            console.error(
              `Failed to check segments for setting ${setting.id}:`,
              error,
            );
            return {
              settingId: setting.id,
              isMember: false, // Default to false on error
            };
          }
        } else {
          // No segments configured for this setting
          return {
            settingId: setting.id,
            isMember: false,
          };
        }
      },
    );

    // Execute all requests concurrently and process results
    const segmentMembershipResults = await Promise.all(
      segmentMembershipPromises,
    );

    // Map results back to the quantityBreakSegmentMembership object
    segmentMembershipResults.forEach((result) => {
      quantityBreakSegmentMembership[result.settingId] = result.isMember;
    });
  }

  // Store the per-setting segment membership results in customer object
  if (customer) {
    (customer as any).quantityBreakSegmentMembership =
      quantityBreakSegmentMembership;
    // Keep backward compatibility with existing boolean field
    customer.isIncludeCustomerSegments = Object.values(
      quantityBreakSegmentMembership,
    ).some(Boolean);
  }
  const activeQuantityBreakSettings = filterActiveQuantityBreakSettings({
    customer,
    quantityBreakSettings: quantity_breaks_settings || [],
  } as any);

  const activeSettings = [
    ...activePricingSettings,
    ...activeQuantityBreakSettings,
  ].sort((a, b) => a.priority - b.priority);

  const activeHidePriceSetting = hidePriceSetting
    ? isActiveHidePriceSetting({
        customer,
        market: market.handle,
        hidePriceSetting,
      })
      ? hidePriceSetting
      : undefined
    : undefined;

  const moneyFormat =
    permanent_domain === "perfexind.myshopify.com"
      ? money_with_currency_format
      : money_format;

  const cartLqProducts = cpData.cart.items.map((item: any) => item.product);
  const searchLqProducts = cpData.search?.products || [];
  const mainLqProducts = cpData.product ? [cpData.product] : [];
  const clLqProducts = cpData.collection?.products || [];
  const lqProducts: LqProduct[] = [
    ...new Map(
      [
        ...cartLqProducts,
        ...mainLqProducts,
        ...clLqProducts,
        ...searchLqProducts,
      ].map((p) => [p.id, p]),
    ).values(),
  ];

  const products = lqProducts.map((p) => convertLqProductToProduct(p));
  const b2bProducts: B2BProduct[] = await window.sb2bHelper.convertB2bProducts(
    products,
    activeHidePriceSetting,
    activeSettings,
    customer?.tags || [],
  );

  const mainB2bProduct = b2bProducts.find(
    (p) => p.id === gidPrefix.product + cpData.product?.id,
  );

  window.sb2bB2bProducts = b2bProducts;

  const updateB2bProducts = async (productIds: string[]) => {
    try {
      const existB2bProductIds = b2bProducts.map((p) => p.id);
      const newProductIds = productIds.filter(
        (id) => !existB2bProductIds.includes(id),
      );

      if (newProductIds?.length < 1) return;
      const newProducts = await getProductByIds(newProductIds);
      const newB2bProducts: B2BProduct[] =
        await window.sb2bHelper.convertB2bProducts(
          newProducts,
          activeHidePriceSetting,
          activeSettings,
          customer?.tags || [],
        );
      b2bProducts.push(...newB2bProducts);

      window.sb2bB2bProducts = b2bProducts;
    } catch (error) {
      console.error(error);
    }
  };
  // customCartPrice({
  //   mainB2bVariants: mainB2bProduct?.variants || [],
  //   b2bProducts,
  //   lqCart: cpData.cart,
  //   updateB2bProducts,
  //   page: glData.request.page_type,
  //   cartType: glData.settings.cart_type,
  //   currencyRate,
  // });
  const taxDisplay = getTaxDisplaySetting(
    taxDisplaySetting,
    (shopifyData as any).country,
    glData.request.page_type,
  );

  if (mainB2bProduct) {
    const settingUnitPrice = window.sb2bGlData.unitPriceSettings.find(
      (item) => item.id === mainB2bProduct.id,
    );

    const defaultSelectedVariantId =
      "gid://shopify/ProductVariant/" +
      cpData?.product?.selected_or_first_available_variant?.id;

    customProductPrice({
      b2bProduct: mainB2bProduct,
      defaultSelectedVariantId,
      moneyFormat,
      currencyRate,
      settingUnitPrice,
      taxDisplay: taxDisplay as any, // Type assertion to handle null case
    } as any);

    // Send event with retry mechanism
    sendPriceSettingDoneEvent(mainB2bProduct.isB2bProduct);
  }

  customProductsListPrice({
    taxDisplay: taxDisplay as any, // Type assertion to handle null case
    moneyFormat,
    b2bProducts,
    updateB2bProducts,
    currencyRate,
    hidePriceSetting,
    mainB2bProduct,
  } as any);
  if (Shopify.shop === "y1euyg-fy.myshopify.com") {
    if (glData.request.page_type === "index") {
      setTimeout(() => {
        waitForProductCardBadges(b2bProducts, glData.request.page_type);
      }, 800);
    } else {
      waitForProductCardBadges(b2bProducts, glData.request.page_type);
    }
  }
  // Initialize URL change detection for product list pages
  if (Shopify.shop == "771718-e2.myshopify.com") {
    const cleanupUrlDetection = detectProductListUrlChanges({
      b2bProducts,
    });

    // Initialize product variant change handler for price updates
    const settingUnitPrice = window.sb2bGlData.unitPriceSettings.find(
      (item) => {
        return b2bProducts.some((p) => p.id === item.id);
      },
    );

    const cleanupVariantChange = handleProductVariantChange({
      b2bProducts,
      moneyFormat,
      currencyRate,
      taxDisplay: taxDisplay as any, // Type assertion to handle null case
      settingUnitPrice,
    });

    // Store cleanup functions globally for potential cleanup
    if (typeof window !== "undefined") {
      (window as any).sb2bUrlDetectionCleanup = cleanupUrlDetection;
      (window as any).sb2bVariantChangeCleanup = cleanupVariantChange;
    }
  }
  setTimeout(() => {
    $("#sb2b-cp-data").remove();
  }, 1000);
}
main();

if (
  window.sb2bGlData.customSetting.reloadPageWhenVariantChange === true &&
  window.sb2bGlData.request.page_type === "product"
) {
  // detectVariantChange();
  detectVariantChangeByUrl();

  document.addEventListener("sb2b-variant-change", (e) => {
    location.reload();
  });
}

// Returns true if another app (e.g. Giftship) is blocking checkout: validation errors
// visible, a modal is open, or required fields in the cart form are empty.
function isCheckoutBlockedByOtherApp(): boolean {
  if(!ALLOW_CHECKING_ERROR_FROM_OTHER_APPS.includes(window.Shopify?.shop)) {
    return false;
  }
  const isVisible = (el: Element) => {
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };

  const visibleErrorSelectors = [
    '[role="alert"]',
    ".field-error",
    ".error-message",
    ".validation-error",
    "[data-validation-error]"
  ];
  for (const sel of visibleErrorSelectors) {
    const el = document.querySelector(sel);
    if (el && isVisible(el)) return true;
  }

  const openModalSelectors = [
    '[aria-modal="true"]',
    ".modal.open",
    "[data-modal-open='true']",
    ".checkout-modal",
  ];
  for (const sel of openModalSelectors) {
    const el = document.querySelector(sel);
    if (el && isVisible(el)) return true;
  }

  const form =
    document.querySelector('form[action*="checkout"]') ||
    document.querySelector(".cart form") ||
    document.querySelector("#cart form") ||
    document.querySelector('form[action*="cart"]');
  if (form) {
    const required = form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      "input[required], select[required], textarea[required]"
    );
    for (const el of required) {
      if (!el) continue;
      const val = "value" in el ? el.value : (el as HTMLTextAreaElement).value;
      if (val == null || String(val).trim() === "") return true;
    }
  }

  return false;
}

// Register checkout listener after load so other apps (e.g. Giftship) register first;
// we run last in bubble phase and respect defaultPrevented so their flows can run.
function registerCheckoutClickListener() {
  document.addEventListener(
    "click",
    async function (e) {
      const checkoutBtn = (e.target as HTMLElement).closest(
        'a[href="/checkout"], button[name="checkout"], .sb2b__checkout-button',
      );

      if (checkoutBtn) {
        if (e.defaultPrevented) return;
        e.preventDefault();
        checkoutBtn.setAttribute("disabled", "disabled");

        try {
          const noteElements = document.querySelectorAll<HTMLTextAreaElement>(
            'textarea[name="note"]'
          );

          let noteValue: string | undefined = undefined;

          noteElements.forEach((el) => {
            if (el.value) {
              noteValue = el.value;
            }
          });

          if (noteValue === undefined && noteElements.length > 0) {
            noteValue = noteElements[0].value;
          }

          if (noteValue) {
            await updateCartNote(noteValue);
          }

          if ((window as any).sb2bGlData?.orderLimits?.length > 0) {
            const cart = await fetch("/cart.js");
            const cartData = await cart.json();
            const itemsByProductId = groupItemsByProductId(cartData.items);
            const productIds = Object.keys(itemsByProductId);

            for (const productId of productIds) {
              const productDetail = await getProductByIds([
                "gid://shopify/Product/" + productId,
              ]);
              const productCollections = productDetail[0].collections.map(
                (item) => ({
                  id: item.split("/").pop()!,
                }),
              );

              const orderLimit = await findOrderLimitSettingMatchConditions(
                (window as any).sb2bGlData.orderLimits,
                {
                  id: +productId,
                  collections: productCollections,
                },
                window.sb2bGlData.customer,
              );

              if (orderLimit) {
                const variantItems = itemsByProductId[productId as any] as {
                  quantity: number;
                  id: number;
                  original_line_price: number;
                  product_title: string;
                  variant_title: string;
                  final_line_price: number;
                  total_discount: number;
                }[];
                const validateCheckoutResult = validateCheckout(
                  orderLimit,
                  variantItems,
                  productId,
                  cartData.items,
                );
                if (validateCheckoutResult) {
                  console.log(
                    "[SnapB2B] Validation failed, showing modal and stopping checkout",
                  );
                  showModal([validateCheckoutResult as any]);
                  checkoutBtn.removeAttribute("disabled");
                  e.stopPropagation();
                  e.stopImmediatePropagation(); // Ngăn các listener khác chạy khi có error
                  return;
                }
              }
            }
          }

          // Handle shipping rules
          if (window.sb2bGlData?.shippingRules?.length > 0) {
            const cartResponse = await fetch("/cart.js");
            const cart = await cartResponse.json();
            const { items, currency, item_count, total_weight, total_price } = cart;
            const shippingRulesResponse = await fetch(
              "/apps/snap-b2b/shipping-rules",
              {
                method: "POST",
                body: JSON.stringify({
                  items: items.map(
                    ({
                      id,
                      quantity,
                      discounts,
                      discounted_price,
                      original_price,
                    }: any) => {
                      return {
                        id,
                        quantity,
                        discounts,
                        discounted_price,
                        original_price,
                      };
                    },
                  ),
                  currency,
                  shopifyCurrencyRate: +window.Shopify.currency.rate,
                  customer: window.sb2bGlData.customer,
                  item_count,
                  total_weight, // Total weight in g
                  total_price,
                }),
              },
            );
            const shippingRulesData = await shippingRulesResponse.json();
            if (!shippingRulesData.error) {
              await new Promise((r) => requestAnimationFrame(r));
              if (isCheckoutBlockedByOtherApp()) {
                checkoutBtn.removeAttribute("disabled");
                return;
              }
              return (window.location.href = shippingRulesData.invoiceUrl);
            }
          }

          await new Promise((r) => requestAnimationFrame(r));
          if (isCheckoutBlockedByOtherApp()) {
            checkoutBtn.removeAttribute("disabled");
            return;
          }
          window.location.href = "/checkout";
        } catch (err) {
          console.error("[SnapB2B] Checkout error:", err);
          checkoutBtn.removeAttribute("disabled");
        }
      }
  },
  false
  );
}
function isB2bCustomer(): boolean {
  return Boolean((window as any).sb2bGlData?.customer);
}

if (document.readyState === "complete") {
  registerCheckoutClickListener();
} else {
  window.addEventListener("load", () => {
    registerCheckoutClickListener();
  });
}

// Helper function to check if URL is a checkout endpoint
const isCheckoutUrl = (url: string): boolean => {
  const checkoutPatterns = [
    "/checkout",
    "/cart/checkout",
    "/checkouts/",
    "checkout.shopifycs.com",
  ];
  return checkoutPatterns.some((pattern) => url.includes(pattern));
};

(function () {
    console.log("SnapB2B: Start patch fetch and XHR");

    // Shared patching state
    let isPatching = false;

    // Patch window.fetch
    const originalFetch = window.fetch;
    window.fetch = async function (input, init) {
      try {
        const url = typeof input === "string" ? input : (input as Request).url;

        // Block checkout and cart requests during patching
        if (isPatching) {
          if (isCheckoutUrl(url)) {
            // Return a resolved promise to prevent errors in calling code
            return new Response(
              JSON.stringify({ blocked: true, reason: "patching_in_progress" }),
              {
                status: 423, // Locked status
                statusText: "Patching in progress",
                headers: { "Content-Type": "application/json" },
              },
            );
          }
          return originalFetch.apply(this, arguments as any);
        }

        if (
          url.includes("/cart/add") ||
          url.includes("/cart/change") ||
          (url.includes("/cart/update") && !url.includes("cart/update.js?sb2b"))
        ) {
          // Dispatch event updating cart
          document.dispatchEvent(new CustomEvent("sb2b-cart-updating"));

          let payload: any = {};
          if (init?.body) {
            if (typeof init.body === "string") {
              try {
                payload = JSON.parse(init.body);
              } catch {
                const params = new URLSearchParams(init.body);
                params.forEach((value, key) => {
                  payload[key] = value;
                });
              }
            } else if (init.body instanceof FormData) {
              init.body.forEach((value, key) => {
                payload[key] = value;
              });
            }
          }

          const cartResponse = await originalFetch("/cart.js");
          const cartData = await cartResponse.json();

          const variantIdsAndQuantityToAdd = extractVariantIdsAndQuantity(
            payload,
            url,
            cartData?.items,
          );

          isPatching = true;
          const calculateB2bPriceResponse = await originalFetch(
            "/apps/snap-b2b/calculate-b2b-price",
            {
              method: "POST",
              body: JSON.stringify({
                customerTag: window.sb2bGlData?.customer?.tags,
                marketHandle: window.sb2bGlData?.localization?.market?.handle,
                productsInCart: variantIdsAndQuantityToAdd,
                customer: window.sb2bGlData?.customer,
              }),
            },
          );
          const calculateB2bPriceData = await calculateB2bPriceResponse.json();
          const attributes = {
            currencyRate: window.Shopify.currency.rate,
            variants: calculateB2bPriceData.cartAttributes.variants,
          };
          await updateCartAttributes({
            snap_b2b_data: JSON.stringify(attributes),
          });

          return originalFetch(input, init);
        }
      } catch (err) {
        console.error("Patch fetch error:", err);
        return originalFetch.apply(this, arguments as any);
      } finally {
        isPatching = false;
        document.dispatchEvent(new CustomEvent("sb2b-cart-updating-done"));
      }

      return originalFetch.apply(this, arguments as any);
    };

    // Patch XMLHttpRequest
    const OriginalXMLHttpRequest = window.XMLHttpRequest;
    (window as any).XMLHttpRequest = function () {
      const xhr = new OriginalXMLHttpRequest();

      const originalOpen = xhr.open;
      (xhr as any).open = function (method: string, url: string, ...args: any[]) {
        this._url = url; // Lưu URL để kiểm tra trong send
        return originalOpen.apply(this, [method, url, ...args] as any);
      };

      const originalSend = xhr.send;
      xhr.send = async function (body) {
        try {
          const url = (this as any)._url;

          // Block checkout and cart requests during patching
          if (isPatching) {
            if (isCheckoutUrl(url)) {
              // Abort the request silently
              return;
            }
          }

          if (
            url.includes("/cart/add") ||
            url.includes("/cart/change") ||
            (url.includes("/cart/update") && !url.includes("cart/update.js?sb2b"))
          ) {
            let payload: any = {};
            if (body) {
              if (typeof body === "string") {
                try {
                  payload = JSON.parse(body);
                } catch {
                  const params = new URLSearchParams(body);
                  params.forEach((value, key) => {
                    payload[key] = value;
                  });
                }
              } else if (body instanceof FormData) {
                body.forEach((value, key) => {
                  payload[key] = value;
                });
              }
            }

            const cartResponse = await originalFetch("/cart.js");
            const cartData = await cartResponse.json();

            const variantIdsToAdd = extractVariantIdsAndQuantity(
              payload,
              url,
              cartData?.items || [],
            );
            const existingProductsInCart = cartData.items.map((item: any) => ({
              variantId: item.variant_id,
              quantity: item.quantity,
            }));

            const variantIdsToCalculate = mergeUniqueVariantIds(
              variantIdsToAdd,
              existingProductsInCart,
            );

            // Set patching state to prevent concurrent requests
            isPatching = true;

            const calculateB2bPriceResponse = await originalFetch(
              "/apps/snap-b2b/calculate-b2b-price",
              {
                method: "POST",
                body: JSON.stringify({
                  customerTag: window.sb2bGlData?.customer?.tags,
                  marketHandle: window.sb2bGlData?.localization?.market?.handle,
                  productsInCart: variantIdsToCalculate,
                  customer: window.sb2bGlData?.customer,
                }),
              },
            );
            const calculateB2bPriceData = await calculateB2bPriceResponse.json();

            const attributes = {
              currencyRate: window.Shopify.currency.rate,
              variants: calculateB2bPriceData.cartAttributes.variants,
            };

            await updateCartAttributes({
              snap_b2b_data: JSON.stringify(attributes),
            });
          }
        } catch (err) {
          console.error("Patch XHR error:", err);
          if (SHOPS_DISABLE_CHECKOUT_BUTTON.includes(window?.Shopify?.shop)) {
            const checkoutBtns = document.querySelectorAll('button[name="checkout"]');
            checkoutBtns.forEach((btn) => btn.removeAttribute("disabled"));
          }
        } finally {
          // Reset patching state
          isPatching = false;
        }

        return originalSend.apply(this, [body]);
      };

      return xhr;
    };
  })();

document.addEventListener("sb2b-cart-updating", () => {
  const checkoutBtns = document.querySelectorAll('button[name="checkout"]');
  if (checkoutBtns.length > 0) {
    checkoutBtns.forEach((btn) => {
      if (!SHOPS_DISABLE_CHECKOUT_BUTTON.includes(window?.Shopify?.shop)) {
        btn.setAttribute("disabled", "true");
      }
    });
  }
});

document.addEventListener("sb2b-cart-updating-done", () => {
  const checkoutBtns = document.querySelectorAll('button[name="checkout"]');
  if (checkoutBtns.length > 0) {
    checkoutBtns.forEach((btn) => {
      if (!SHOPS_DISABLE_CHECKOUT_BUTTON.includes(window?.Shopify?.shop)) {
        btn.removeAttribute("disabled");
      }
    });
  }
});

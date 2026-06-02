import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { CartTaxExemptionApp } from "./App";
import "./index.css";
import { getApplicableRule } from "./utils/utils";

function init() {
  if (!window.sb2bGlData) return;
  if (!/\/cart/.test(window.location.pathname)) return;

  const rawTaxExemptSettings = window.sb2bGlData?.taxExemptSettings;
  let taxExemptSettings = [];
  if (Array.isArray(rawTaxExemptSettings)) {
    taxExemptSettings = rawTaxExemptSettings;
  } else if (rawTaxExemptSettings && typeof rawTaxExemptSettings === "object") {
    if (Array.isArray(rawTaxExemptSettings.rules)) {
      taxExemptSettings = rawTaxExemptSettings.rules;
    }
  }

  const customer = window.sb2bGlData?.customer ?? null;
  const customerTags = customer?.tags ?? [];
  const applicableRule = getApplicableRule(taxExemptSettings, customer, customerTags);

  if (!applicableRule) {
    return;
  }

  const selectors = [
    'button[name="checkout"]',
    'input[name="checkout"]',
    'input[type="submit"][value*="checkout" i]',
    '[name="checkout"]',
    'a[href*="/checkout"]',
    ".cart__checkout-button",
    ".checkout-button",
  ];

  let checkoutEl = null;
  for (const sel of selectors) {
    const els = document.querySelectorAll(sel);
    const visible = Array.from(els).find(
      (el) =>
        el.offsetParent !== null &&
        window.getComputedStyle(el).visibility !== "hidden" &&
        window.getComputedStyle(el).display !== "none",
    );
    if (visible) {
      checkoutEl = visible;
      break;
    }
  }

  if (!checkoutEl) return;

  // Store original button props for our custom button
  const originalClassName =
    checkoutEl.className || "cart__checkout-button button";
  const originalText =
    checkoutEl.textContent?.trim() ||
    checkoutEl.value ||
    checkoutEl.innerText ||
    "Check out";
  const checkoutUrl =
    checkoutEl.href ||
    (checkoutEl.form?.action && checkoutEl.form.action.includes("checkout")
      ? checkoutEl.form.action
      : null) ||
    `${(window.Shopify?.routes?.root || "/").replace(/\/?$/, "/")}checkout`;

  // Hide original button (don't remove - keep for theme compatibility)
  checkoutEl.style.display = "none";
  checkoutEl.setAttribute("aria-hidden", "true");

  // Create wrapper and insert our UI in place of the button
  const wrapper = document.createElement("div");
  wrapper.id = "sb2b-cart-tax-exemption";
  wrapper.className =
    "sb2b-cart-tax-exemption-root sb2b__tw-flex-1 sb2b__tw-max-w-[500px]";
  checkoutEl.parentNode.insertBefore(wrapper, checkoutEl);

  createRoot(wrapper).render(
    <StrictMode>
      <CartTaxExemptionApp
        originalButtonClassName={originalClassName}
        originalButtonText={originalText}
        checkoutUrl={checkoutUrl}
      />
    </StrictMode>,
  );
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

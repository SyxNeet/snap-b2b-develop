import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { ToastProvider } from "./contexts/toast-provider";
import "./index.css";

/**
 * App metafield may be a chunked placeholder `{ __chunked: true }`, not an array.
 * The theme app embed (`snap-b2b.liquid`) already merges `setting-b2b-pricing` into
 * `window.sb2bGlData.pricing_settings` before this module runs — reuse that when
 * the snap payload is not yet an array (no extra Liquid / JSON.parse here).
 */
function b2bPricingConfigForApp() {
  const snap = window.snapB2bQuickOrderFormData;
  const raw = snap?.b2bPricingConfig ?? window.sb2bGlData?.pricing_settings;
  if (Array.isArray(raw)) return raw;
  const merged = window.sb2bGlData?.pricing_settings;
  return Array.isArray(merged) ? merged : [];
}

const { quickOrderFormConfig, moneyFormat, formId } =
  window.snapB2bQuickOrderFormData;
if (formId && formId !== quickOrderFormConfig.id)
  quickOrderFormConfig.status = false;
const page = document.getElementById("sb2b-page-content");
if (page) {
  if (quickOrderFormConfig.status) {
    createRoot(page).render(
      <StrictMode>
        <ToastProvider>
          <App
            quickOrderFormConfig={quickOrderFormConfig}
            moneyFormat={moneyFormat}
            b2bPricingConfig={b2bPricingConfigForApp()}
          />
        </ToastProvider>
      </StrictMode>,
    );
  }
}

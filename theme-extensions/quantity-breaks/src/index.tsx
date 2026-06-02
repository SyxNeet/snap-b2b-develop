import React from "react";
import { createRoot } from "react-dom/client";
import QuantityBreaksTable from "./components/QuantityBreaksTable";
import "./styles/quantity-breaks.css";

let quantityBreaksRoot: any = null;
let priceSettingListener: ((event: Event) => void) | null = null;
let isInitialized = false; // Add initialization guard

export function initializeQuantityBreaks(): void {
  // Prevent multiple initializations
  if (isInitialized) {
    console.log("Quantity breaks already initialized, skipping...");
    return;
  }

  const container = document.getElementById("quantity-breaks-container");
  if (!container) {
    console.warn("Quantity breaks container not found");
    return;
  }

  if (!window.sb2bGlData) {
    console.warn("Global data not ready");
    return;
  }

  try {
    // Get currency from global data
    const moneyFormat = window.sb2bGlData?.shop?.money_format;

    // Clean up any existing listener before creating new one
    if (priceSettingListener) {
      window.removeEventListener("price-setting-done", priceSettingListener);
      priceSettingListener = null;
    }

    // Create root only once
    if (!quantityBreaksRoot) {
      quantityBreaksRoot = createRoot(container);
    }

    if (window.Shopify.designMode) {
      // Design mode: render immediately
      quantityBreaksRoot.render(
        <QuantityBreaksTable moneyFormat={moneyFormat} />,
      );
      isInitialized = true;
    } else {
      // Normal mode: wait for price setting event
      const handlePriceSettingDone = (event: Event) => {
        const customEvent = event as CustomEvent;
        
        // Send acknowledgment to main b2b-pricing
        window.dispatchEvent(
          new CustomEvent("price-setting-acknowledged", {
            detail: {
              source: 'quantity-breaks',
              attempt: customEvent.detail?.attempt || 1,
            },
          }),
        );

        quantityBreaksRoot.render(
          <QuantityBreaksTable moneyFormat={moneyFormat} />,
        );

        // Clean up listener after handling
        if (priceSettingListener) {
          window.removeEventListener("price-setting-done", priceSettingListener);
          priceSettingListener = null;
        }
      };

      // Store reference and add event listener
      priceSettingListener = handlePriceSettingDone;
      window.addEventListener("price-setting-done", priceSettingListener);
    }

    isInitialized = true;
    console.log("Quantity breaks initialized successfully");

  } catch (error) {
    console.error("Error initializing React quantity breaks table:", error);
    isInitialized = false; // Reset on error
  }
}

// Cleanup function for proper resource management
export function cleanupQuantityBreaks(): void {
  if (priceSettingListener) {
    window.removeEventListener("price-setting-done", priceSettingListener);
    priceSettingListener = null;
  }
  
  if (quantityBreaksRoot) {
    quantityBreaksRoot.unmount();
    quantityBreaksRoot = null;
  }
  
  isInitialized = false;
  console.log("Quantity breaks cleaned up");
}

// Initialize when DOM is ready
if (typeof window !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeQuantityBreaks);
  } else {
    // Small delay to ensure all scripts are loaded
    setTimeout(initializeQuantityBreaks, 100);
  }

  // Add cleanup on page unload
  // window.addEventListener("beforeunload", cleanupQuantityBreaks);
}

// Export for global access
if (typeof window !== "undefined") {
  (window as any).QuantityBreaksReact = {
    initializeQuantityBreaks,
    cleanupQuantityBreaks, // Export cleanup function
  };
}

export { QuantityBreaksTable };

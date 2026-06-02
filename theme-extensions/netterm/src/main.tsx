import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./assets/net-terms.css";
import "./index.css";

const { shop } = window.sb2bGlData;

let currentRoot: any = null;

let cartObserver: MutationObserver | null = null;

let reinitTimeout: NodeJS.Timeout | null = null;

function initializeNetTerm() {
  const container = document.getElementById("netterm-container");

  if (!container) {
    console.warn("Container element not found. Retrying in 100ms...");
    setTimeout(initializeNetTerm, 100);
    return;
  }

  if (!container.hasAttribute("data-netterm-initialized")) {
    try {
      if (currentRoot) {
        try {
          currentRoot.unmount();
        } catch (e) {
          console.warn("Error unmounting old root", e);
        }
      }
      currentRoot = createRoot(container);
      currentRoot.render(
        <StrictMode>
          <App moneyFormat={shop.money_format} />
        </StrictMode>,
      );
      container.setAttribute("data-netterm-initialized", "true");
    } catch (error) {
      console.error("NetTerm Error", error);
    }
  }
}

/**
 * Setup MutationObserver to watch for cart re-render
 */
function setupCartObserver() {
  if (cartObserver) {
    cartObserver.disconnect();
  }

  // Tạo observer
  cartObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "childList") {
        const container = document.getElementById("netterm-container");
        if (container && !container.hasAttribute("data-netterm-initialized")) {
          if (reinitTimeout) {
            clearTimeout(reinitTimeout);
          }
          reinitTimeout = setTimeout(() => {
            initializeNetTerm();
          }, 50);
        }
      }
    }
  });

  const cartWrappers = [
    document.querySelector("[data-cart-wrapper]"),
    document.querySelector(".cart-drawer"),
    document.querySelector("#cart-drawer"),
    document.querySelector(".cart"),
    document.body,
  ].filter(Boolean);

  cartWrappers.forEach((wrapper) => {
    if (wrapper) {
      cartObserver!.observe(wrapper, {
        childList: true,
        subtree: true,
      });
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    initializeNetTerm();
    setupCartObserver();
  });
} else {
  initializeNetTerm();
  setupCartObserver();
}

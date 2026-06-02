import { createRoot } from "react-dom/client";
import { findOrderLimitSettingMatchConditions } from "../utils/order-limit.ts";
import { DEFAULT_ORDER_LIMIT_SETTING } from "../utils/sample-data.ts";
import { validateOrderLimit } from "../utils/validate.ts";
import App from "./App.tsx";

if ((window as any).Shopify.designMode) {
  createRoot(document.getElementById("snap-b2b-order-limit-root")!).render(
    <App orderLimit={DEFAULT_ORDER_LIMIT_SETTING} />,
  );
} else {
  start((window as any).sb2bOrderLimit.currentProduct.selectedVariant);

  window.addEventListener("variant:url-change", function (e) {
    const variantId = (e as CustomEvent).detail.variantId;
    start(variantId);
  });

  (function () {
    let lastVariantId: string | null = null;

    // 🔍 Hàm lấy variant ID hiện tại từ URL
    function getVariantIdFromURL() {
      const params = new URLSearchParams(window.location.search);
      return params.get("variant");
    }

    // 🚀 Hàm xử lý khi URL thay đổi
    function handleVariantChangeFromURL() {
      const currentVariantId = getVariantIdFromURL();

      if (currentVariantId && currentVariantId !== lastVariantId) {
        lastVariantId = currentVariantId;

        // 🔥 Phát ra sự kiện tùy chỉnh toàn trang
        window.dispatchEvent(
          new CustomEvent("variant:url-change", {
            detail: { variantId: currentVariantId },
          }),
        );
      }
    }

    // 🎯 Hook lại pushState & replaceState để detect khi theme đổi variant
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = function (
      data: any,
      unused: string,
      url?: string | URL | null,
    ) {
      originalPushState.call(this, data, unused, url ?? undefined);
      handleVariantChangeFromURL();
    };
    history.replaceState = function (
      data: any,
      unused: string,
      url?: string | URL | null,
    ) {
      originalReplaceState.call(this, data, unused, url ?? undefined);
      handleVariantChangeFromURL();
    };

    // ⏪ Khi user nhấn Back / Forward
    window.addEventListener("popstate", handleVariantChangeFromURL);

    // ⚡ Gọi 1 lần khi load trang
    document.addEventListener("DOMContentLoaded", handleVariantChangeFromURL);
  })();

  function start(variantId: string) {
    findOrderLimitSettingMatchConditions(
      (window as any).sb2bOrderLimit.orderLimits,
      (window as any).sb2bOrderLimit.currentProduct,
      (window as any).sb2bOrderLimit.currentCustomer,
    )
      .then((orderLimit) => {
        if (orderLimit) {
          if (orderLimit.limitLevel === "PER_PRODUCT") {
            const addToCartForm = Array.from(
              document.querySelectorAll('form[action="/cart/add"]'),
            ).find((form) =>
              form.querySelector('button[type="submit"], input[type="submit"]'),
            ) as HTMLFormElement;
            if (!addToCartForm) return;

            const submitButton = addToCartForm.querySelector(
              'button[type="submit"], input[type="submit"]',
            ) as HTMLButtonElement;

            if (submitButton) {
              submitButton.addEventListener(
                "click",
                (e) => {
                  const qtyInput = document.querySelector(
                    'input[name="quantity"]',
                  );
                  if (!qtyInput) return;

                  const qty = parseInt(
                    (qtyInput as HTMLInputElement).value ?? "0",
                    10,
                  );
                  const isValid = validateOrderLimit(
                    orderLimit,
                    qty,
                    variantId,
                  );

                  if (!isValid) {
                    e.preventDefault(); // chỉ chặn khi invalid
                    e.stopImmediatePropagation();

                    // Gỡ class "is-added" nếu theme đã thêm
                    submitButton.classList.remove("atc-added");

                    // 🧹 Xóa fly-to-cart nếu theme đã chèn
                    document
                      .querySelectorAll("fly-to-cart")
                      .forEach((el) => el.remove());

                    createRoot(
                      document.getElementById("snap-b2b-order-limit-root")!,
                    ).render(<App orderLimit={orderLimit} />);
                    (qtyInput as HTMLInputElement).focus();
                  } else {
                    // ✅ Nếu valid → KHÔNG chặn, để theme Horizon tự xử lý AJAX
                    // Unmount app (nếu đang hiển thị)
                    createRoot(
                      document.getElementById("snap-b2b-order-limit-root")!,
                    ).unmount();
                    // KHÔNG gọi .submit() hoặc .click() lại
                    // để sự kiện gốc của Horizon tiếp tục chạy
                  }
                },
                true,
              ); // ✅ thêm `true` để handler chạy TRƯỚC listener gốc của theme
            }
          }
        }
      })
      .catch((err) => {
        console.error("🚀 ~ err:", err);
      });
  }
}

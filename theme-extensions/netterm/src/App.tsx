import { useEffect, useState } from "react";
import "./App.css";
import NetTermForm from "./components/NetTermForm";
import OrderInvalidModal, {
  type OrderError,
} from "./components/OrderLimitModal";
import type { CartData } from "./types/cart";
import { validateOrderLimit } from "./utils/order-limit";
import {
  getGeneralTranslatedText,
  getTranslatedText,
} from "./utils/translation";

interface CartItem {
  id: number;
  quantity: number;
  product_id: string;
  discounts: Array<{
    type: string;
    amount: number;
    code?: string;
  }>;
  discounted_price: number;
  original_price: number;
  handle: string;
}

const CACHE_KEY = "sb2b_netterm_visible";

function App({ moneyFormat }: { moneyFormat: string }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formFields, setFormFields] = useState<any[]>(() => {
    try {
      const cached = sessionStorage.getItem(CACHE_KEY);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [formName, setFormName] = useState("");
  const [error, setError] = useState("");
  const [displayError, setDisplayError] = useState(false);
  const [dueDate, setDueDate] = useState("");
  const [cart, setCart] = useState<CartData | null>(null);
  const [invalidProducts, setInvalidProducts] = useState<
    Array<{
      id: string;
      title: string;
      handle: string;
      reason?: string;
    }>
  >([]);
  const [shippingRates, setShippingRates] = useState<Record<string, any>[]>([]);
  const [isOpenModalOrderLimit, setOpenModalOrderLimit] = useState(false);
  const [errorsOrderLimit, setErrorsOrderLimit] = useState<OrderError[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleOpenModal = async () => {
    setIsLoading(true);
    if (error && invalidProducts?.length > 0) {
      return;
    }
    if (error) {
      setDisplayError(true);
      return;
    }

    const { isValid, errors } = await validateOrderLimit(
      window.sb2bGlData.orderLimits,
      window.sb2bGlData.customer,
    );

    if (!isValid) {
      setErrorsOrderLimit(errors);
      setOpenModalOrderLimit(true);
      setIsLoading(false);
      return;
    }

    setIsModalOpen(true);
    setIsLoading(false);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const updateCartOnApiCall = () => {
    setTimeout(() => {
      getCart();
      getFormFields();
    }, 500);
  };

  const setupCartApiListener = () => {
    const originalFetch = window.fetch;

    window.fetch = async function (...args) {
      const [url] = args;

      if (
        typeof url === "string" &&
        url.includes("/cart/") &&
        !url.includes("/cart/shipping_rates.json")
      ) {
        const response = await originalFetch.apply(this, args);

        if (response.ok) {
          updateCartOnApiCall();
        }

        return response;
      }

      return originalFetch.apply(this, args);
    };
  };

  const getFormFields = async () => {
    const cartResponse = await fetch("/cart.js");
    const cart = await cartResponse.json();
    const { items, currency, item_count, total_weight, total_price } = cart;
    setInvalidProducts([]);
    setError("");

    // Send request to create draft order
    const response = await fetch("/apps/snap-b2b/netterms/check", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        items: items.map(
          ({
            id,
            quantity,
            discounts,
            discounted_price,
            original_price,
            product_id,
            handle,
          }: CartItem) => {
            return {
              id,
              quantity,
              discounts,
              discounted_price,
              original_price,
              product_id,
              handle,
            };
          },
        ),
        currency,
        shopifyCurrencyRate: +window.Shopify.currency.rate,
        customer: window.sb2bGlData?.customer,
        item_count,
        total_weight,
        total_price,
      }),
    });
    const data = await response.json();
    if (data.error) {
      setInvalidProducts(data?.invalidProducts);
      setError(data.error);
      setFormFields([]);
      try { sessionStorage.removeItem(CACHE_KEY); } catch { }
      return;
    }
    setFormFields(data.formFields);
    setFormName(data.formName);
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(data.formFields)); } catch { }
    if (data.nettermId && window.sb2bGlData) {
      window.sb2bGlData.nettermId = data.nettermId;
    }
    const dueDate = data.dueDate.includes("fulfillment")
      ? getGeneralTranslatedText("dueDate", "fulfillment")
      : data.dueDate.includes("receipt")
        ? getGeneralTranslatedText("dueDate", "receipt")
        : data.dueDate;
    window.sb2bGlData.dueDate = dueDate;
    setDueDate(dueDate);
    if (data.shippingRule) {
      setShippingRates([data.shippingRule]);
    }
    // Store nettermId in global data for translation lookup
  };
  const getCart = async () => {
    const cartResponse = await fetch("/cart.js");
    const cart = await cartResponse.json();
    setCart(cart);
  };
  useEffect(() => {
    getFormFields();
    getCart();
    setupCartApiListener();
  }, []);

  return (
    <section className="sb2b__section--netterm">
      {formFields.length > 0 && (
        <button
          className={`sb2b__btn--netterm-open-form w2-block w2-mx-auto w2-bg-[#121212] w2-text-[#ffffff] w2-px-[24px] w2-py-[12px] w2-rounded-[0px] w2-font-medium ${window.Shopify.shop == "maverickchocolate.myshopify.com" ? "w2-text-[16px]" : "w2-text-[15px]"} hover:w2-bg-[#212121] focus:w2-outline-none focus:w2-ring-[2px] focus:w2-ring-[#111827] focus:w2-ring-opacity-20 w2-transition-all w2-duration-[200ms] w2-shadow-sm w2-w-full hover:w2-scale-[1.005]`}
          type="button"
          aria-label="Open NetTerm form"
          onClick={handleOpenModal}
          disabled={isLoading}
        >
          {/* @to-do: remove this after translation is updated */}
          {window.Shopify.shop == "maverickchocolate.myshopify.com" ? "Pay Later with Net Terms" : getTranslatedText("payLater", "Pay later")}
        </button>
      )}

      {/* <CheckoutModal isOpen={isModalOpen} onClose={handleCloseModal} /> */}
      {cart && (
        <NetTermForm
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          formFields={formFields}
          formName={formName}
          dueDate={dueDate}
          cart={cart}
          shippingRates={shippingRates}
          moneyFormat={moneyFormat}
          setShippingRates={setShippingRates}
        />
      )}

      {displayError && (
        <div className="w2-text-[#dc2626] w2-text-[15px] w2-p-[16px] w2-bg-[#fef2f2] w2-rounded-[0px] w2-mt-2">
          {error}
        </div>
      )}

      {isOpenModalOrderLimit && (
        <OrderInvalidModal
          errors={errorsOrderLimit}
          onClose={() => setOpenModalOrderLimit(false)}
        />
      )}
    </section>
  );
}

export default App;

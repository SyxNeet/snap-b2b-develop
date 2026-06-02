import type { B2BProduct, Product } from "./interfaces";
import InlineWorker from "./worker.ts?worker&inline";

const { Shopify } = window;
const currencyRate = Shopify?.currency?.rate ? +Shopify.currency.rate || 1 : 1;

function convertB2bProducts(
  products: Product[],
  activeHidePriceSetting: any,
  activeSettings: any,
  customerTags: any[],
): Promise<B2BProduct[]> {
  return new Promise((resolve, reject) => {
    const worker = new InlineWorker();
    let isResolved = false; // Track if the promise has been resolved/rejected

    worker.postMessage({
      products,
      pricingSettings: activeSettings,
      currencyRate,
      hidePriceSetting: activeHidePriceSetting,
      customerTags,
    });
    // Resolve the promise when the worker sends back the result
    worker.onmessage = function (event: any) {
      terminate(event.data);
    };

    // Reject the promise on error
    worker.onerror = function (error: any) {
      console.error(error);
      terminate([]);
    };

    function terminate(data: B2BProduct[]) {
      if (isResolved) return;
      isResolved = true;
      worker.terminate();
      clearTimeout(timer);
      resolve(data);
    }

    const timer = setTimeout(() => {
      terminate([]);
    }, 2000);
  });
}

window.sb2bHelper = {
  convertB2bProducts,
};

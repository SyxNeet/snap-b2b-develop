import debounce from "debounce";
import { getCart, updateCartAttributes } from "./api";
import { gidPrefix } from "./constants";
import type { B2BProduct, B2bVariant, CVariant, LqCart } from "./interfaces";
import { getCVariants, parserJson, Queue, removeDuplicates } from "./utils";

function observeCartChanges() {
  const emit = debounce(() => {
    window.dispatchEvent(new CustomEvent("sb2bCartChanged"));
  }, 200);
  const cartObserver = new PerformanceObserver((list) => {
    list.getEntries().forEach((entry: any) => {
      const isValidRequestType = ["xmlhttprequest", "fetch"].includes(
        entry.initiatorType,
      );
      const isCartChangeRequest = /\/cart\//.test(entry.name);
      if (
        isValidRequestType &&
        isCartChangeRequest &&
        !entry.name?.includes("sb2b")
      ) {
        emit();
      }
    });
  });
  cartObserver.observe({ entryTypes: ["resource"] });
}

export const customCartPrice = ({
  mainB2bVariants,
  b2bProducts,
  updateB2bProducts,
  lqCart,
  cartType,
  page,
  currencyRate,
}: {
  mainB2bVariants: B2bVariant[];
  b2bProducts: B2BProduct[];
  lqCart: LqCart;
  updateB2bProducts: any;
  cartType?: string;
  page: string;
  currencyRate: number;
}) => {
  const mainCVariants = getCVariants(mainB2bVariants);
  let first = true;

  const cartQueue = new Queue(handleCartChange);

  const checkNewCVariants = (o: CVariant[], n: CVariant[]) => {
    try {
      return n.find(
        (i) => !o.find((e) => JSON.stringify(e) === JSON.stringify(i)),
      );
    } catch (error) {
      return true;
    }
  };
  const getCartB2bVariants = (cart: LqCart) => {
    try {
      if (!cart?.items || cart.items.length === 0) return [];
      const unqItems = [
        ...new Map(cart.items.map((item) => [item.variant_id, item])).values(),
      ];
      const b2bVariants = unqItems
        .map((item) => {
          const b2bProduct = b2bProducts.find(
            (p) => p.id === gidPrefix.product + item.product_id,
          );
          if (!b2bProduct) return undefined;
          return b2bProduct.variants.find(
            (v) => v.id === gidPrefix.variant + item.variant_id,
          );
        })
        .filter((v): v is B2bVariant => !!v);
      return b2bVariants;
    } catch (error) {
      console.error(error);
      return [];
    }
  };
  async function handleCartChange(
    input: { type: "push"; cVariants: CVariant[] } | null,
    cb: any,
  ) {
    let completeTask = false;
    try {
      setTimeout(() => {
        if (!completeTask) {
          completeTask = true;
          cb();
        }
      }, 5000);
      let cart = first ? lqCart : await getCart();
      if (!first) {
        const productIds = [
          ...new Set(
            cart.items.map((item) => gidPrefix.product + item.product_id),
          ),
        ];
        await updateB2bProducts(productIds);
      }
      const b2bVariants = getCartB2bVariants(cart);
      let cVariants = getCVariants(b2bVariants);
      window.sb2bCVariants = cVariants;
      const cartData = parserJson(cart.attributes?.snap_b2b_data);
      const isNewCVariants = checkNewCVariants(cartData?.variants, cVariants);
      if (
        first ||
        cartData?.currencyRate !== currencyRate ||
        isNewCVariants ||
        (input?.type === "push" &&
          checkNewCVariants(cartData?.variants, input.cVariants))
      ) {
        await updateCartAttributes({
          snap_b2b_data: JSON.stringify({
            currencyRate,
            variants: removeDuplicates(
              [...mainCVariants, ...cVariants, ...(input?.cVariants || [])],
              "id",
            ),
            updatedAt: new Date().toISOString(),
          }),
        });
        if (
          // currencyRate !== cartData?.currencyRate ||
          isNewCVariants &&
          !(cartType === "notification" && page !== "cart")
        ) {
          window.location.reload();
        }
      }
    } catch (error) {
      console.error(error);
    } finally {
      first = false;
      if (!completeTask) {
        completeTask = true;
        cb();
      }
    }
  }

  if (
    window.sb2bGlData.pricing_settings?.length > 0 &&
    !window.snapB2bQuickOrderFormData
  ) {
    observeCartChanges();
  }

  cartQueue.add(null);

  window.addEventListener("sb2bCartChanged", () => {
    if (cartQueue.processing) {
      cartQueue.queue = [];
    }
    cartQueue.add(null);
  });

  const debounceCartPush = debounce((cVariants: CVariant[]) => {
    if (validateCVariants(cVariants)) {
      if (cartQueue.processing) {
        cartQueue.queue = [];
      }
      cartQueue.add({
        cVariants,
        type: "push",
      });
    }
  }, 100);

  window.addEventListener("sb2bCartPush", async (event) => {
    const cVariants = (event as CustomEvent).detail?.cVariants;
    debounceCartPush(cVariants);
  });
};

const validateCVariants = (cVariants: CVariant[]) => {
  try {
    return cVariants.every(
      (v) =>
        typeof v.id === "string" &&
        typeof v.pricingSettingId === "number" &&
        typeof v.price === "number",
    );
  } catch (error) {
    console.error(error);
    return false;
  }
};

export async function updateCartNote(note: string) {
  const res = await fetch("/cart/update.js", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
    body: JSON.stringify({
      note,
    }),
  });

  if (!res.ok) {
    console.error("Update cart note failed", await res.text());
    return;
  }

  const cart = await res.json();
  console.log("Cart updated", cart);
  return cart;
}

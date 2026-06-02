export function getTaxDisplaySetting(
  taxDisplaySetting,
  country,
  typePage,
) {
  if (
    !taxDisplaySetting ||
    !taxDisplaySetting.taxSetting ||
    !taxDisplaySetting.taxRate
  ) {
    return {
      displayTax: false,
      taxDisplay: null,
      taxRate: null,
    };
  }
  const customer = taxDisplaySetting.customer;
  const taxRate = taxDisplaySetting.taxRate?.countries || [];
  const taxSetting = taxDisplaySetting?.taxSetting;

  if (taxSetting && taxSetting.length > 0) {
    const activeSettings = taxSetting.filter((i) => i.status);
    if (activeSettings.length === 0) {
      return {
        displayTax: false,
        taxDisplay: null,
        taxRate: null,
      };
    }

    const taxDisplay = activeSettings.reduce((prev, cur) => {
      return cur.priority < prev.priority ? cur : prev;
    });
    const taxRateByCountry = taxRate.find((item) => item.code === country);
    const displayTax =
      isDisplayWithCustomer(taxDisplay, customer) &&
      isDisplayWithPage(taxDisplay, typePage);

    return {
      displayTax,
      taxDisplay,
      taxRate: taxRateByCountry,
    };
  }
  return {
    displayTax: false,
    taxDisplay: null,
    taxRate: null,
  };
}

export function isDisplayWithCustomer(
  taxDisplayItem,
  customer,
) {
  const applyCustomers = taxDisplayItem?.applyCustomers;
  if (!applyCustomers) return false;
  const customerType = applyCustomers?.type?.[0];

  switch (customerType) {
    case "all_customers":
      return true;

    case "logged_in_customers":
      return customer ? true : false;

    case "Non_logged_in_customers":
      return customer ? false : true;

    case "specific_customers":
      if (!customer) return false;
      return applyCustomers.customerValue.some((i) => {
        return i.id.split("/").pop() === customer.id.toString();
      });

    case "customers_with_tag":
      if (!customer) return false;
      return applyCustomers.tagValue.some((tag) => customer.tags?.includes(tag));

    default:
      return false;
  }
}

export function isDisplayWithPage(taxDisplayItem, page) {
  return taxDisplayItem?.applyFor?.some((i) => i === page) || false;
}

export function getTaxPrice(
  b2bProduct,
  taxDisplay,
) {
  if (!taxDisplay || !taxDisplay.taxDisplay) return false;
  const productType = taxDisplay?.taxDisplay?.applyProducts?.type?.[0];
  let shouldApplyTax = false;
  switch (productType) {
    case "specific_collections":
      const applyCollectionIds =
        taxDisplay?.taxDisplay?.applyProducts?.collectionSpecific?.map(
          (item) => item.id.split("/").pop()
        ) || [];
      const productCollectionIds = b2bProduct.collections?.map(c =>
        typeof c === 'string' ? c.split("/").pop() : c.id ? String(c.id).split("/").pop() : ""
      ) || [];
      shouldApplyTax = productCollectionIds.some((collectionId) =>
        applyCollectionIds.includes(collectionId),
      );
      break;
    case "specific_products":
      const applyProductIds =
        taxDisplay?.taxDisplay?.applyProducts?.productSpecific?.map(
          (item) => item.id.split("/").pop()
        ) || [];
      const productId = typeof b2bProduct.id === 'string' ? b2bProduct.id.split("/").pop() : String(b2bProduct.id);
      shouldApplyTax = applyProductIds.includes(productId);
      break;

    case "all_products":
      shouldApplyTax = true;
      break;

    default:
      shouldApplyTax = false;
      break;
  }
  if (!shouldApplyTax || !taxDisplay?.displayTax) {
    return false;
  }
  return true;
}

export const isSpecialTaxShop = () => window.Shopify?.shop === "3ixkyi-c4.myshopify.com";

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const normalizeTaxRate = (value) => {
  const parsed = toNumber(value);
  return parsed > 1 ? parsed / 100 : parsed;
};

export const resolveTaxRate = (taxRateData, b2bProduct) => {
  if (!taxRateData) return 0;

  const collectionRates = Array.isArray(taxRateData.collectionData)
    ? taxRateData.collectionData
    : [];
  const productCollections = Array.isArray(b2bProduct?.collections)
    ? b2bProduct.collections
    : [];

  const matchedCollectionRate = collectionRates.find((collectionRate) =>
    productCollections.some((collection) => {
      const collectionId =
        typeof collection === "string"
          ? collection.split("/").pop()
          : String(collection?.id || "").split("/").pop();
      const rateId = String(collectionRate?.id || "").split("/").pop();
      return collectionId === rateId;
    }),
  );

  if (matchedCollectionRate) {
    return normalizeTaxRate(matchedCollectionRate.tax_rate);
  }

  return normalizeTaxRate(
    taxRateData.tax_rates ?? taxRateData.tax_rate ?? 0,
  );
};

export function calculateCartTotalWithTax(cartItems, productSettingsMap, taxDisplayConfig) {
  let excTotal = 0;
  let incTotal = 0;

  cartItems.forEach(product => {
    product.variants.forEach(variant => {
      const quantity = variant.quantity || 0;
      if (quantity === 0) return;
      const price = parseFloat(variant.price.amount) || 0;

      const b2bProduct = Object.values(productSettingsMap).find(p => p.id === product.id) || product;
      if (!taxDisplayConfig || !getTaxPrice(b2bProduct, taxDisplayConfig)) {
        excTotal += price * quantity;
        incTotal += price * quantity;
        return;
      }

      const taxRateData = taxDisplayConfig?.taxRate;
      const taxSetting = taxDisplayConfig?.taxDisplay;
      const taxDisplay = taxSetting?.taxDisplay || taxSetting;
      const includeTaxInPrice = taxSetting?.includeTaxInPrice ?? taxDisplay?.includeTaxInPrice;
      const useIncludedBasePrice = includeTaxInPrice || isSpecialTaxShop();
      const resolvedTaxRate = resolveTaxRate(taxRateData, b2bProduct);

      const priceExcludeTax = useIncludedBasePrice
        ? resolvedTaxRate > 0
          ? price / (1 + resolvedTaxRate)
          : price
        : price;

      const priceIncludeTax = useIncludedBasePrice
        ? price
        : price * (1 + resolvedTaxRate);

      excTotal += priceExcludeTax * quantity;
      incTotal += priceIncludeTax * quantity;
    });
  });

  return { excTotal, incTotal };
}

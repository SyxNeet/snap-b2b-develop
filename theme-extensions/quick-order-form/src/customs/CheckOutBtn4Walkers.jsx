import { CheckoutIcon } from "../components/CheckoutIcon.jsx";
import { shopifyFormatCurrency } from "../utils/formatMoney.js";

// THIS IS CUSTOM BUTTON FOR SHOP: 4walkers.myshopify.com
export const CheckoutBtn4Walkers = ({
  isAddingToCart,
  translations,
  moneyFormat,
  cartItems,
  configCheckoutBtn,
  onClick,
}) => {
  // Helper function to get translated text
  const getTranslatedText = (field, defaultValue) => {
    try {
      const translationData = window.sb2bGlData?.translationData;
      const currentLanguage = window.sb2bGlData?.currentLanguage || 'Default';

      // Try multiple sources for translation data
      let languageData = null;
      let sectionData = null;

      // Try b2b_general_translations first
      if (translationData?.b2b_general_translations?.translations) {
        languageData = translationData.b2b_general_translations.translations[currentLanguage] || translationData.b2b_general_translations.translations.Default;
        if (languageData?.quickOrderForm && Array.isArray(languageData.quickOrderForm)) {
          sectionData = languageData.quickOrderForm[0];
        }
      }

      // If not found, try registration forms
      if (!sectionData && translationData) {
        const formKeys = Object.keys(translationData).filter(key => key.includes('_registration_form'));
        for (const formKey of formKeys) {
          const formData = translationData[formKey];
          if (formData?.translations) {
            languageData = formData.translations[currentLanguage] || formData.translations.Default;
            if (languageData?.quickOrderForm && Array.isArray(languageData.quickOrderForm)) {
              sectionData = languageData.quickOrderForm[0];
              break;
            }
          }
        }
      }

      if (!sectionData) {
        return defaultValue;
      }

      return sectionData?.[field] || defaultValue;
    } catch (error) {
      console.warn('Error getting translated text:', error);
      return defaultValue;
    }
  };
  const isShowToolTip =
    calculateTotalPrice(cartItems) < 500 * Shopify.currency.rate;

  function calculateTotalPrice(cartItems) {
    return cartItems.reduce((total, product) => {
      product.variants.forEach((variant) => {
        total += parseFloat(variant.price.amount) * variant.quantity;
      });
      return total;
    }, 0);
  }

  return (
    <div className="sb2b__tw-relative sb2b__tw-group sb2b__tw-inline-block">
      <button
        className="sb2b__btn-checkout sb2b__tw-flex sb2b__tw-justify-center sb2b__tw-items-center hover:sb2b__tw-contrast-[0.9] disabled:sb2b__tw-opacity-50 disabled:sb2b__tw-cursor-not-allowed active:sb2b__tw-scale-[0.95] active:sb2b__tw-shadow-inner sb2b__tw-overflow-hidden"
        disabled={
          isShowToolTip ||
          isAddingToCart ||
          cartItems
            .flatMap((item) => item.variants)
            .reduce((total, variant) => total + variant.quantity, 0) === 0
        }
        style={{
          backgroundColor: configCheckoutBtn.buttonColor,
          color: configCheckoutBtn.textColor,
          borderRadius: configCheckoutBtn.buttonRadius,
        }}
        onClick={onClick}
      >
        <span className="sb2b__tw-inline-flex">
          <CheckoutIcon />
        </span>
        <span className="sb2b--sub-heading" style={{ color: "inherit" }}>
          {translations?.checkout || 'Checkout'}
        </span>
      </button>

      {isShowToolTip && (
        <div
          className="sb2b__tw-absolute
        sb2b__tw-left-1/2
        sb2b__tw-transform
        -sb2b__tw-translate-x-1/2
        sb2b__tw-mt-1
        sb2b__tw-w-max
        sb2b__tw-px-3
        sb2b__tw-py-1
        sb2b__tw-bg-gray-800
        sb2b__tw-text-white
        sb2b__tw-text-sm
        sb2b__tw-rounded sb2b__tw-shadow sb2b__tw-opacity-0 group-hover:sb2b__tw-opacity-100 sb2b__tw-transition-opacity sb2b__tw-duration-300"
        >
          Minimum order amount is{" "}
          {shopifyFormatCurrency(500 * 100 * window.Shopify.currency.rate, moneyFormat)}
        </div>
      )}
    </div>
  );
};

export default CheckoutBtn4Walkers;

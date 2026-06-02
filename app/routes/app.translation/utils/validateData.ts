interface ValidationError {
  field: string;
  message: string;
  language: string;
  tab: string;
  section?: number;
}

interface ValidationResult {
  success: boolean;
  allErrors?: ValidationError[];
  firstError?: ValidationError;
}

export function validateB2BData(data: any): ValidationResult {
  const errors: ValidationError[] = [];
  
  if (!data || !data.translations) {
    return {
      success: false,
      allErrors: [{ field: 'translations', message: 'No translation data found', language: 'Default', tab: 'campaign-pricing' }],
      firstError: { field: 'translations', message: 'No translation data found', language: 'Default', tab: 'campaign-pricing' }
    };
  }

  const translations = data.translations;
  
  Object.keys(translations).forEach((language) => {
    const langData = translations[language];
    
    if (!langData) return;

    // Validate Campaign Pricing
    if (langData.campaignPricing && Array.isArray(langData.campaignPricing)) {
      langData.campaignPricing.forEach((item: any, index: number) => {
        if (language !== 'Default') {
          if (!item.discountRange || item.discountRange.trim() === '') {
            errors.push({
              field: `translations.${language}.campaignPricing.${index}.discountRange`,
              message: 'Discount range is required',
              language,
              tab: 'campaign-pricing',
              section: index
            });
          }
          if (!item.unitPrice || item.unitPrice.trim() === '') {
            errors.push({
              field: `translations.${language}.campaignPricing.${index}.unitPrice`,
              message: 'Unit price is required',
              language,
              tab: 'campaign-pricing',
              section: index
            });
          }
          if (!item.discount || item.discount.trim() === '') {
            errors.push({
              field: `translations.${language}.campaignPricing.${index}.discount`,
              message: 'Discount is required',
              language,
              tab: 'campaign-pricing',
              section: index
            });
          }
        }
      });
    }

    // Validate Net Terms
    if (langData.netTerms && Array.isArray(langData.netTerms)) {
      langData.netTerms.forEach((item: any, index: number) => {
        if (language !== 'Default') {
          const requiredFields = [
            'contactInformation', 'shippingAddress', 'shippingMethod', 'subtotal', 
            'discounts', 'shipping', 'calculatedAtNextStep', 'tax', 'total',
            'confirmationHeading', 'orderNumberLabel', 'confirmationMessage',
            'payLater', 'continue', 'back', 'confirm'
          ];
          
          requiredFields.forEach((field) => {
            if (!item[field] || item[field].trim() === '') {
              errors.push({
                field: `translations.${language}.netTerms.${index}.${field}`,
                message: `${field.replace(/([A-Z])/g, ' $1').toLowerCase()} is required`,
                language,
                tab: 'net-terms',
                section: index
              });
            }
          });
        }
      });
    }

    // Validate Quick Order Form
    if (langData.quickOrderForm && Array.isArray(langData.quickOrderForm)) {
      langData.quickOrderForm.forEach((item: any, index: number) => {
        if (language !== 'Default') {
          const requiredFields = [
            'addToCart', 'checkout', 'chooseVariant', 'confirm', 'outOfStock', 'itemsSelected'
          ];
          
          requiredFields.forEach((field) => {
            if (!item[field] || item[field].trim() === '') {
              errors.push({
                field: `translations.${language}.quickOrderForm.${index}.${field}`,
                message: `${field.replace(/([A-Z])/g, ' $1').toLowerCase()} is required`,
                language,
                tab: 'quick-order-form',
                section: index
              });
            }
          });
        }
      });
    }

    // Validate Tax Settings
    if (langData.taxSettings && Array.isArray(langData.taxSettings)) {
      langData.taxSettings.forEach((item: any, index: number) => {
        if (language !== 'Default') {
          if (!item.priceExcludeTax || item.priceExcludeTax.trim() === '') {
            errors.push({
              field: `translations.${language}.taxSettings.${index}.priceExcludeTax`,
              message: 'Price exclude tax format is required',
              language,
              tab: 'tax-settings',
              section: index
            });
          }
          if (!item.priceIncludeTax || item.priceIncludeTax.trim() === '') {
            errors.push({
              field: `translations.${language}.taxSettings.${index}.priceIncludeTax`,
              message: 'Price include tax format is required',
              language,
              tab: 'tax-settings',
              section: index
            });
          }
        }
      });
    }
  });

  if (errors.length > 0) {
    return {
      success: false,
      allErrors: errors,
      firstError: errors[0]
    };
  }

  return { success: true };
}


// Simplified B2B Pricing System - Core Logic Only
// This version removes blob creation and Web Workers, keeping only essential pricing logic

(function() {
  "use strict";
  
  // Function to filter pricing settings based on customer and market conditions
  function filterPricingSettings({customer, pricingSettings, market}) {
    return pricingSettings.filter(({
      status,
      applyCustomerType,
      applyCustomerValue,
      applyMarketsType,
      applyMarketsValue,
      startDate,
      endDate
    }) => {
      // Check date validity
      if (startDate) {
        if (new Date(startDate) > new Date() || (endDate && new Date(endDate) < new Date())) {
          return false;
        }
      } else if (!status) {
        return false;
      }
      
      // Check customer type conditions
      switch (applyCustomerType) {
        case "LOGGED_IN_CUSTOMERS":
          if (!customer) return false;
          break;
        case "NON_LOGGED_IN_CUSTOMERS":
          if (customer) return false;
          break;
        case "CUSTOMER_TAGS":
          if (!(customer?.tags?.find(tag => applyCustomerValue.includes(tag)))) {
            return false;
          }
          break;
      }
      
      // Check market conditions
      switch (applyMarketsType) {
        case "SPECIFIC_MARKETS":
          if (!applyMarketsValue.includes(market)) return false;
      }
      
      return true;
    });
  }
  
  // Function to determine if price should be hidden based on settings
  function shouldHidePrice({customer, hidePriceSetting, market}) {
    if (!hidePriceSetting || hidePriceSetting.logic === "do_not_hide_price") {
      return false;
    }
    
    switch (hidePriceSetting.hidePriceOnCustomer.type) {
      case "all_customers":
        return true;
      case "non_logged_in_customers":
        return !customer;
      case "customer_tags":
        return customer?.tags?.some(tag => hidePriceSetting.hidePriceOnCustomer.value.includes(tag));
      case "specific_markets":
        return hidePriceSetting.hidePriceOnCustomer.value.includes(market);
    }
  }
  
  // Function to calculate B2B price for a variant
  function calculateB2bPrice(variant, quantity, currencyRate, pricingSettings) {
    if (!pricingSettings) return variant.price;
    
    if (pricingSettings.b2bPricingType === "PRICE_LIST") {
      const pricingSetting = pricingSettings.b2bPricingSetting.find(setting => setting.id === productId);
      const product = pricingSetting?.variants;
      const variantData = product?.find(v => v.id === variant.id);
      const newPrice = variantData?.newPrice;
      return newPrice ? Math.min(newPrice * quantity, variant.price) : variant.price;
    }
    
    if (pricingSettings.b2bPricingType === "PRICE_RULE") {
      const {b2bPricingSetting: {first: operation, second: ruleType, third: value}} = pricingSettings;
      const adjustment = (operation === "INCREASE" ? 1 : -1) * (ruleType === "PERCENTAGE" ? +variant.price / 100 : quantity) * +value;
      return Math.max(variant.price + adjustment, 0);
    }
    
    return variant.price;
  }
  
  // Function to find applicable pricing setting for a variant
  function findApplicablePricingSetting(pricingSettings, variantId, product) {
    try {
      const applicableSettings = pricingSettings.filter(({
        applyProductType,
        applyProductValue,
        b2bPricingType,
        b2bPricingSetting
      }) => {
        switch (b2bPricingType) {
          case "PRICE_LIST":
            return b2bPricingSetting?.find(setting => {
              return setting?.id === product.id && setting.variants?.find(v => v.id === variantId);
            });
          case "PRICE_RULE":
            switch (applyProductType) {
              case "ALL_PRODUCTS":
                return true;
              case "SPECIFIC_PRODUCTS":
                return applyProductValue?.find(product => {
                  return product?.id === product.id && product.variants?.find(v => v.id === variantId);
                });
              case "SPECIFIC_COLLECTIONS":
                return product.collections?.find(collection => 
                  applyProductValue.find(product => product.id === collection)
                );
            }
        }
        return false;
      });
      
      return applicableSettings?.length < 1 ? null : 
        applicableSettings.reduce((highest, current) => current.priority < highest.priority ? current : highest);
    } catch {
      return null;
    }
  }
  
  // Function to check if product price should be hidden
  function isHiddenProduct({hidePriceSetting, product}) {
    if (!hidePriceSetting) return false;
    const {type, value} = hidePriceSetting.hidePriceOnProduct;
    try {
      switch (type) {
        case "all_products":
          return true;
        case "specific_products":
          return value.some(({id}) => id === product.id);
        case "specific_collections":
          return product.collections.some(collection => value.find(product => product.id === collection));
      }
    } catch (error) {
      console.error("Error in isHiddenProduct function", error);
      return false;
    }
  }
  
  // Main function to process products for B2B pricing
  function processB2bProducts(products, pricingSettings, currencyRate, hidePriceSetting) {
    return products.map(product => {
      // Check if product price should be hidden
      const isHidden = isHiddenProduct({hidePriceSetting, product});
      
      // Process each variant of the product
      const processedVariants = product.variants.map(variant => {
        // Find applicable pricing setting for this variant
        const applicablePricing = findApplicablePricingSetting(pricingSettings, variant.id, product);
        
        // If pricing is applicable, apply B2B pricing
        if (applicablePricing) {
          return {
            ...variant,
            ...applicablePricing,
            isB2bVariant: true,
            pricingSetting: {
              id: applicablePricing.id,
              priceDisplayType: applicablePricing.priceDisplayType,
              // Add discount percentage for percentage-based rules
              ...(applicablePricing.b2bPricingType === "PRICE_RULE" && applicablePricing.second === "PERCENTAGE" ? {
                discountPercentage: +applicablePricing.third
              } : {})
            },
            // Calculate new price
            price: +calculateB2bPrice(variant, currencyRate, product.id, applicablePricing).toFixed(2),
            originalPrice: variant.price
          };
        } else {
          // No B2B pricing applicable
          return {
            ...variant,
            isB2bVariant: false
          };
        }
      });
      
      // Calculate price ranges for the product
      const prices = processedVariants.map(variant => variant.price);
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      
      // Return processed product with B2B information
      return {
        ...product,
        variants: processedVariants,
        price: minPrice,
        minPrice: minPrice,
        maxPrice: maxPrice,
        priceVaries: minPrice !== maxPrice,
        isHidden: isHidden,
        isB2bProduct: processedVariants.some(variant => variant.isB2bVariant),
        minPriceVariantId: processedVariants.find(variant => variant.price === minPrice).id
      };
    });
  }
  
  // Extract data from window object
  const {
    Shopify,
    sb2bGlData: {
      customer,
      pricing_settings,
      localization: {market},
      hide_price_setting
    }
  } = window;
  
  // Get currency rate from Shopify
  const currencyRate = (Shopify?.currency?.rate && +Shopify.currency.rate) || 1;
  
  // Filter pricing settings based on current customer and market
  const filteredPricingSettings = filterPricingSettings({
    customer,
    pricingSettings: pricing_settings || [],
    market: market.handle
  });
  
  // Determine if price should be hidden
  const hidePriceSetting = hide_price_setting && 
    shouldHidePrice({
      customer,
      market: market.handle,
      hidePriceSetting: hide_price_setting
    }) ? hide_price_setting : undefined;
  
  // Main function to convert products to B2B pricing (simplified version)
  function convertB2bProducts(products) {
    return new Promise((resolve) => {
      try {
        const processedProducts = processB2bProducts(
          products, 
          filteredPricingSettings, 
          currencyRate, 
          hidePriceSetting
        );
        resolve(processedProducts);
      } catch (error) {
        console.error('B2B pricing error:', error);
        resolve([]);
      }
    });
  }
  
  // Expose the main function globally
  window.sb2bHelper = {
    convertB2bProducts: convertB2bProducts
  };
})(); 
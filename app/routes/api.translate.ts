import type { ActionFunctionArgs } from '@remix-run/node';
import { json } from '@remix-run/node';
import { authenticate } from '~/services/shopify.server';
import { translateTextWithPlaceholders } from '~/utils/translation-helper';

// Cache for translated texts to avoid duplicate translations
const translationCache = new Map<string, string>();

// Action: Translate B2B content for specific locales
export const action = async ({ request }: ActionFunctionArgs) => {
    try {
        const { session } = await authenticate.admin(request);
        const shop = session.shop;
        const formData = await request.formData();

        const b2bDataString = formData.get('b2bData') as string;
        const localeString = formData.get('locale') as string;
        const localesString = formData.get('locales') as string;

        if (!b2bDataString || (!localeString && !localesString)) {
            return json(
                {
                    success: false,
                    error: 'Missing b2bData or locale(s)',
                },
                { status: 400 },
            );
        }

        const b2bData = JSON.parse(b2bDataString);

        // Determine which locales to translate
        let localesToTranslate: string[] = [];
        if (localesString) {
            localesToTranslate = JSON.parse(localesString);
        } else if (localeString) {
            localesToTranslate = [localeString];
        }

        // Translate all locales in parallel for better performance
        const translationResults = await Promise.all(
            localesToTranslate.map(async (locale) => {
                const translatedData = await translateB2BDataOptimized(b2bData, locale);

                return {
                    shop,
                    locale,
                    ...translatedData,
                };
            })
        );

        return json({
            success: true,
            translations: translationResults,
        });

    } catch (error) {
        console.error('Translation API error:', error);
        return json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Translation failed',
            },
            { status: 500 },
        );
    }
};

// Optimized translation function for B2B data
async function translateB2BDataOptimized(b2bData: any, locale: string) {
    try {
        const results: any = {
            campaignPricing: [],
            netTerms: [],
            quickOrderForm: [],
            taxSettings: [],
        };

        // Translate Campaign Pricing
        if (b2bData.campaignPricing && Array.isArray(b2bData.campaignPricing)) {
            results.campaignPricing = await Promise.all(
                b2bData.campaignPricing.map(async (item: any) => {
                    const translatedItem = { ...item };
                    
                    if (item.discountRange) {
                        translatedItem.discountRange = await translateWithCache(item.discountRange, locale);
                    }
                    if (item.unitPrice) {
                        translatedItem.unitPrice = await translateWithCache(item.unitPrice, locale);
                    }
                    if (item.discount) {
                        translatedItem.discount = await translateWithCache(item.discount, locale);
                    }
                    
                    return translatedItem;
                })
            );
        }

        // Translate Net Terms
        if (b2bData.netTerms && Array.isArray(b2bData.netTerms)) {
            results.netTerms = await Promise.all(
                b2bData.netTerms.map(async (item: any) => {
                    const translatedItem = { ...item };
                    
                    const fieldsToTranslate = [
                        'contactInformation', 'shippingAddress', 'shippingMethod', 'subtotal',
                        'discounts', 'shipping', 'calculatedAtNextStep', 'tax', 'total',
                        'confirmationHeading', 'orderNumberLabel', 'confirmationMessage',
                        'payLater', 'continue', 'back', 'confirm'
                    ];

                    for (const field of fieldsToTranslate) {
                        if (item[field]) {
                            translatedItem[field] = await translateWithCache(item[field], locale);
                        }
                    }
                    
                    return translatedItem;
                })
            );
        }

        // Translate Quick Order Form
        if (b2bData.quickOrderForm && Array.isArray(b2bData.quickOrderForm)) {
            results.quickOrderForm = await Promise.all(
                b2bData.quickOrderForm.map(async (item: any) => {
                    const translatedItem = { ...item };
                    
                    const fieldsToTranslate = ['addToCart', 'checkout', 'chooseVariant', 'confirm', 'outOfStock', 'itemsSelected'];

                    for (const field of fieldsToTranslate) {
                        if (item[field]) {
                            translatedItem[field] = await translateWithCache(item[field], locale);
                        }
                    }
                    
                    return translatedItem;
                })
            );
        }

        // Translate Tax Settings (including tax exemption texts)
        if (b2bData.taxSettings && Array.isArray(b2bData.taxSettings)) {
            results.taxSettings = await Promise.all(
                b2bData.taxSettings.map(async (item: any) => {
                    const translatedItem = { ...item };
                    
                    const fieldsToTranslate = [
                        "priceExcludeTax",
                        "priceIncludeTax",
                        "taxExemption",
                        "taxExemptionSubtitle",
                        "taxExemptionVatPlaceholder",
                        "taxExemptionVatPlaceholderOptional",
                        "taxExemptionValidated",
                        "taxExemptionVatRequired",
                    ];

                    for (const field of fieldsToTranslate) {
                        if (item[field]) {
                            translatedItem[field] = await translateWithCache(
                                item[field],
                                locale,
                            );
                        }
                    }
                    
                    return translatedItem;
                })
            );
        }

        return results;

    } catch (error) {
        console.error(`Translation error for locale ${locale}:`, error);
        throw error;
    }
}

// Helper function to translate with caching
async function translateWithCache(text: string, locale: string): Promise<string> {
    if (!text || !text.trim()) {
        return text;
    }

    const cacheKey = `${text}:${locale}`;
    
    if (translationCache.has(cacheKey)) {
        return translationCache.get(cacheKey)!;
    }

    try {
        const translatedText = await translateTextWithPlaceholders(text, locale);
        translationCache.set(cacheKey, translatedText);
        return translatedText;
    } catch (error) {
        console.error(`Translation failed for "${text}" to ${locale}:`, error);
        return text; // Return original text on error
    }
}

// Helper function to clear translation cache (useful for testing or memory management)
export function clearTranslationCache() {
    translationCache.clear();
}

// Helper function to get cache stats (useful for monitoring)
export function getTranslationCacheStats() {
    return {
        size: translationCache.size,
        keys: Array.from(translationCache.keys()),
    };
}

// Translation helper for B2B app
import translate from "translate";

export async function translateTextWithPlaceholders(text: string, targetLang: string): Promise<string> {
  function getISO6391Code(locale: string) {
    return locale.split("-")[0];
  }

  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return text;
  }

  if (!targetLang || targetLang === "Default" || targetLang === "en") {
    return text;
  }

  try {

    // Mask placeholders so the translator doesn't modify them
    // We will preserve both {...} variables and <...> attributes/tags
    // Use private-use unicode markers that translators won't alter
    // Support {...}, {{...}}, and <...>
    const placeholderRegex = /(\{\{[^}]+\}\}|\{[^}]+\}|<[^>]+>)/g;
    const tokens: string[] = [];

    // Use single PUA characters as tokens to avoid digits/letters in output
    const BASE = 0xE100; // range U+E100..U+E1FF
    const masked = text.replace(placeholderRegex, (_match) => {
      const idx = tokens.length;
      const tokenChar = String.fromCharCode(BASE + idx);
      tokens.push(_match);
      return tokenChar;
    });


    // Translate the masked text
    let translatedText = await translate(masked, {
      to: getISO6391Code(targetLang),
    });


    // Reinsert tokens by replacing each PUA char back to its original placeholder
    tokens.forEach((original, index) => {
      const tokenChar = String.fromCharCode(BASE + index);
      translatedText = translatedText.split(tokenChar).join(original);
    });

    return translatedText;
  } catch (err) {
    console.error("Translation error:", err);
    return text; // Return original text on error
  }
}

export function extractPlaceholders(text: string): { text: string; placeholders: string[] } {
  const placeholderRegex = /\{[^}]+\}/g;
  const placeholders = text.match(placeholderRegex) || [];
  const textWithoutPlaceholders = text.replace(placeholderRegex, '__PLACEHOLDER__');

  return {
    text: textWithoutPlaceholders,
    placeholders,
  };
}

export function reinsertPlaceholders(translatedText: string, placeholders: string[]): string {
  let result = translatedText;
  placeholders.forEach((placeholder) => {
    result = result.replace('__PLACEHOLDER__', placeholder);
  });
  return result;
}

// Helper function to format amount (if needed for B2B translations)
export function formatAmount(template: string, amount: number) {
  // Helper function to format number with different separators
  function formatNumber(amount: number, decimalSeparator: string, thousandSeparator: string, showDecimals: boolean) {
    let integerPart = Math.floor(amount);
    let decimalPart = Math.round((amount - integerPart) * 100);
    let formattedInteger = integerPart.toLocaleString("en-US").replace(/,/g, thousandSeparator);

    if (!showDecimals) {
      // Round the number if no decimals should be shown
      if (decimalPart >= 50) {
        formattedInteger = (integerPart + 1).toLocaleString("en-US").replace(/,/g, thousandSeparator);
      }
      return formattedInteger;
    } else {
      // Ensure two decimal digits
      let formattedDecimal = decimalPart < 10 ? "0" + decimalPart : decimalPart.toString();
      return formattedInteger + decimalSeparator + formattedDecimal;
    }
  }

  // Determine the number format based on the template
  let decimalSeparator = ".";
  let thousandSeparator = ",";
  let showDecimals = true;

  if (/{{\s*amount_no_decimals.*?}}/.test(template)) {
    showDecimals = false;
  }
  if (/{{\s*amount_with_comma_separator.*?}}/.test(template)) {
    decimalSeparator = ",";
    thousandSeparator = ".";
  }
  if (/{{\s*amount_with_apostrophe_separator.*?}}/.test(template)) {
    thousandSeparator = "'";
  }
  if (/{{\s*amount_no_decimals_with_comma_separator.*?}}/.test(template)) {
    showDecimals = false;
    thousandSeparator = ".";
  }
  if (
    /{{\s*amount_with_space_separator.*?}}/.test(template) ||
    /{{\s*amount_no_decimals_with_space_separator.*?}}/.test(template)
  ) {
    thousandSeparator = " ";
  }
  if (/{{\s*amount_with_period_and_space_separator.*?}}/.test(template)) {
    thousandSeparator = " ";
    decimalSeparator = ".";
  }

  return formatNumber(amount, decimalSeparator, thousandSeparator, showDecimals);
}

// Helper function to decode HTML entities (similar to Wizz Notification X)
export function decodeHtml(text: string): string {
  if (typeof document !== 'undefined') {
    const textArea = document.createElement("textarea");
    textArea.innerHTML = text;
    return textArea.value;
  }
  // Server-side fallback
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

// Batch translation function for better performance
export async function translateTextBatch(texts: string[], targetLang: string): Promise<string[]> {
  if (!texts || texts.length === 0) {
    return [];
  }

  if (!targetLang || targetLang === "Default" || targetLang === "en") {
    return texts;
  }

  try {
    const results = await Promise.all(
      texts.map(text => translateTextWithPlaceholders(text, targetLang))
    );
    return results;
  } catch (error) {
    console.error("Batch translation error:", error);
    return texts; // Return original texts on error
  }
}

// Translation validation helper
export function validateTranslationInput(text: string, targetLang: string): { valid: boolean; error?: string } {
  if (!text || typeof text !== "string") {
    return { valid: false, error: "Invalid text input" };
  }

  if (!targetLang || typeof targetLang !== "string") {
    return { valid: false, error: "Invalid target language" };
  }

  if (text.trim().length === 0) {
    return { valid: false, error: "Empty text input" };
  }

  return { valid: true };
}


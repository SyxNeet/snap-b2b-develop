import { GraphqlQueryError } from "@shopify/shopify-api";
import type { B2bCustomer, Country } from "./interfaces/registration";
import { htmlToText } from "html-to-text";
import {
  getCountries as getCountriesData,
  getCountry as getCountryData,
} from "./countries-data";

export const SNAP_B2B_NOTE_DELIMITER = "---------snap-b2b-------";

export const parseShopifyNote = (
  note: string | null | undefined,
): { snapB2bSection: string; merchantNote: string } => {
  if (!note) {
    return { snapB2bSection: "", merchantNote: "" };
  }

  const delimiterLength = SNAP_B2B_NOTE_DELIMITER.length;
  const startIdx = note.indexOf(SNAP_B2B_NOTE_DELIMITER);

  // No snap-b2b section found
  if (startIdx === -1) {
    return { snapB2bSection: "", merchantNote: note.trim() };
  }

  const endIdx = note.indexOf(
    SNAP_B2B_NOTE_DELIMITER,
    startIdx + delimiterLength,
  );

  // Malformed snap-b2b section (missing closing delimiter)
  if (endIdx === -1) {
    return { snapB2bSection: "", merchantNote: note.trim() };
  }

  // Extract snap-b2b section
  const snapB2bSection = note
    .substring(startIdx, endIdx + delimiterLength)
    .trim();

  // Extract merchant notes (before and after snap-b2b section)
  const beforeSnap = note.substring(0, startIdx).trim();
  const afterSnap = note.substring(endIdx + delimiterLength).trim();
  const merchantNote = [beforeSnap, afterSnap]
    .filter(Boolean)
    .join("\n\n")
    .trim();

  return { snapB2bSection, merchantNote };
};

export const buildSnapB2bNoteSection = (
  noteData: Record<string, any>,
): string => {
  if (Object.keys(noteData).length === 0) {
    return "";
  }

  const content = Object.entries(noteData)
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");

  return `${SNAP_B2B_NOTE_DELIMITER}\n${content}\n${SNAP_B2B_NOTE_DELIMITER}`;
};

export const mergeShopifyNote = (
  merchantNote: string,
  snapB2bSection: string,
): string => {
  return [merchantNote.trim(), snapB2bSection.trim()]
    .filter(Boolean)
    .join("\n\n");
};

export const mergeNestedArrayObject = (
  selectedArr: any[],
  newSelectedArr: any[],
) => {
  const mergedArr = [...selectedArr];

  newSelectedArr.forEach((newSelected) => {
    const index = mergedArr.findIndex(
      (selected) => selected.id === newSelected.id,
    );

    if (index === -1) {
      mergedArr.push(newSelected);
    } else {
      const mergedVariants = mergeNestedArrayObject(
        mergedArr[index].variants,
        newSelected.variants,
      );

      mergedArr[index] = {
        ...mergedArr[index],
        variants: mergedVariants,
      };
    }
  });

  return mergedArr;
};

export const generateUniqueId = (length = 16) => {
  return parseInt(
    Math.ceil(Math.random() * Date.now())
      .toPrecision(length)
      .toString()
      .replace(".", ""),
  );
};

export function getFullAnswers(
  customer: B2bCustomer,
  latestForm?: { questions: any[] },
) {
  const { answers, form } = customer;
  const formToUse = latestForm || form;

  // Create a map of existing answers by question ID
  const answersMap = new Map(answers.map((ans) => [ans.id, ans]));

  // Map form questions with existing answers
  const questions = formToUse.questions || [];
  return questions.map((question) => {
    const existingAnswer = answersMap.get(question.id);
    return {
      ...question,
      value: existingAnswer?.value || "",
      urls: existingAnswer?.urls || [],
    };
  });
}

export function getCustomerFieldFromAnswer(
  customer: B2bCustomer,
  field: string,
) {
  try {
    const questionId = customer.form.questions.find(
      (q) => q.config.saveAs === field,
    )?.id;
    if (!questionId) return "";
    return (
      customer.answers.find((answer) => answer.id === questionId)?.value || ""
    );
  } catch (error) {
    return "";
  }
}

function getRandomChars(count: number): string {
  const validChars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let randomChars = "";
  for (let i = 0; i < count; i++) {
    randomChars += validChars.charAt(
      Math.floor(Math.random() * validChars.length),
    );
  }
  return randomChars;
}

export const encodePreview = (data: any) => {
  const base64Str = encodeURI(btoa(JSON.stringify(data)));
  const first3Chars = base64Str.slice(0, 3); // First 3 characters of 'a'
  const last4Chars = base64Str.slice(-4); // Last 4 characters of 'a'
  const restOfString = base64Str.slice(3, -4); // Rest of the string excluding the first 3 and last 4 characters
  const reversedRest = restOfString.split("").reverse().join(""); // Reversed version of restOfString
  return `snap-b2b-preview${getRandomChars(2)}${last4Chars}${getRandomChars(1)}${reversedRest}${getRandomChars(2)}${first3Chars}`;
};

export const serializeError = async (error: any) => {
  if (typeof error === "string") {
    return error; // Already a string
  } else if (error instanceof Error) {
    const { message, name, stack, cause } = error;
    // For Error instances, include name, message, and stack
    return JSON.stringify({
      message,
      name,
      stack,
      cause,
    });
  } else if (error instanceof Response) {
    // For Response objects, include status, statusText, headers, and body
    return (async () => {
      const { status, statusText, url } = error;
      const headers: { [key: string]: any } = {};
      error.headers.forEach((value, key) => {
        headers[key] = value;
      });
      let body = "";
      try {
        body = await error.text();
      } catch {
        body = "[Unable to read body]";
      }
      return JSON.stringify({
        type: "Response",
        url,
        status,
        statusText,
        headers,
        body,
      });
    })();
  }
  if (error instanceof GraphqlQueryError) {
    return JSON.stringify(error.body?.errors);
  } else if (typeof error === "object") {
    // For plain objects, attempt to stringify all properties
    try {
      return JSON.stringify(error, Object.getOwnPropertyNames(error));
    } catch (e) {
      return "[Object could not be serialized]";
    }
  } else {
    // Fallback for other types (numbers, booleans, etc.)
    return String(error);
  }
};

export function isB2BOrder(order: any) {
  return order.line_items.some((item: any) =>
    item.properties.some(
      (property: any) => property.name === "_snap_b2b_pricing_id",
    ),
  );
}

export function truncateText(text: string, length: number): string {
  if (text.length > length) {
    return text.slice(0, length) + "...";
  }
  return text;
}

export function getCurrencySymbol(currencyCode: string) {
  try {
    // Create a number formatter with the specified currency code
    const formatter = new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currencyCode,
    });

    // Extract the currency symbol from the formatted output
    const parts = formatter.formatToParts(1); // Format any number
    const symbolPart = parts.find((part) => part.type === "currency");

    return symbolPart ? symbolPart.value : "";
  } catch (error) {
    console.error(error);
    return "";
  }
}

export function formatMoney(
  cents: number,
  formatString: string,
  isFormatNumber = true,
): string {
  const placeholderRegex = /{{\s*(\w+)\s*}}/;

  /**
   * Formats a number of cents into a currency string using the provided
   * precision, thousands separator, and decimal separator.
   * @param number - The number of cents to format.
   * @param precision - The number of decimal places to include.
   * @param thousands - The character to use as the thousands separator.
   * @param decimal - The character to use as the decimal separator.
   * @returns The formatted currency string.
   */
  function formatWithDelimiters(
    number: number,
    precision: number = 2,
    thousands: string = ",",
    decimal: string = ".",
  ): string {
    if (isNaN(number) || number == null) {
      return "0";
    }

    const numString = number.toFixed(precision);
    const parts = numString.split(".");
    const dollars = parts[0].replace(
      /(\d)(?=(\d\d\d)+(?!\d))/g,
      "$1" + thousands,
    );
    const cents = parts[1] ? decimal + parts[1] : "";
    return dollars + cents;
  }
  function escapeHTML(str: string): string {
    return htmlToText(htmlToText(str));
  }

  return escapeHTML(
    formatString.replace(placeholderRegex, (match, placeholder) => {
      if (!isFormatNumber) return cents?.toString();
      switch (placeholder) {
        case "amount":
          return formatWithDelimiters(cents, 2);
        case "amount_no_decimals":
          return formatWithDelimiters(cents, 0);
        case "amount_with_comma_separator":
          return formatWithDelimiters(cents, 2, ".", ",");
        case "amount_no_decimals_with_comma_separator":
          return formatWithDelimiters(cents, 0, ".", ",");
        case "amount_with_apostrophe_separator":
          return formatWithDelimiters(cents, 2, "'", ".");
        case "amount_no_decimals_with_space_separator":
          return formatWithDelimiters(cents, 0, " ");
        case "amount_with_space_separator":
          return formatWithDelimiters(cents, 2, " ", ",");
        case "amount_with_period_and_space_separator":
          return formatWithDelimiters(cents, 2, " ", ".");
        default:
          return match;
      }
    }),
  );
}

export function isWithinRange(
  startDate: string,
  endDate: string | null = null,
) {
  const now = new Date(); // Ngày giờ hiện tại
  const start = new Date(startDate);
  const end = endDate ? new Date(endDate) : null;

  // Nếu endDate = null thì chỉ cần kiểm tra now >= startDate
  if (!end) {
    return now >= start;
  }

  // Nếu có endDate thì kiểm tra khoảng startDate <= now <= endDate
  return now >= start && now <= end;
}

// --- Import Customers Helpers ---

export const stripHtml = (html: string): string => {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, "").trim();
};

export const normalizeKey = (str: string): string => {
  if (!str) return "";
  return str.toString().trim().toLowerCase().replace(/\s+/g, " ");
};

export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const isEmptyValue = (value: any): boolean => {
  if (value === null || value === undefined) return true;
  if (typeof value === "string" && value.trim() === "") return true;
  return false;
};

export const normalizeTermConditionValue = (value: any): boolean => {
  if (isEmptyValue(value)) return false;
  const strVal = String(value).toLowerCase().trim();
  return ["yes", "true", "1", "checked", "check"].includes(strVal);
};

export const validateSingleOption = (
  value: any,
  options: any[],
  fieldLabel: string,
): { valid: boolean; transformedValue?: any; error?: string } => {
  if (isEmptyValue(value)) {
    return { valid: true, transformedValue: value };
  }

  const strVal = String(value).trim();
  const validOptions = options.map((opt: any) =>
    typeof opt === "string" ? opt : opt.value,
  );
  const normalizedOptions = validOptions.map(normalizeKey);
  const normalizedValue = normalizeKey(strVal);

  const matchIndex = normalizedOptions.indexOf(normalizedValue);
  if (matchIndex === -1) {
    return {
      valid: false,
      error: `${fieldLabel}: "${strVal}" is not valid. Options: ${validOptions.join(", ")}`,
    };
  }

  return { valid: true, transformedValue: validOptions[matchIndex] };
};

export const validateMultipleOptions = (
  value: any,
  options: any[],
  fieldLabel: string,
): { valid: boolean; transformedValue?: any; error?: string } => {
  if (isEmptyValue(value)) {
    return { valid: true, transformedValue: [] };
  }

  const strVal = String(value).trim();
  const selectedValues = strVal
    .split(",")
    .map((v) => v.trim())
    .filter((v) => v);

  const validOptions = options.map((opt: any) =>
    typeof opt === "string" ? opt : opt.value,
  );
  const normalizedOptions = validOptions.map(normalizeKey);

  const validatedValues: string[] = [];
  for (const selectedVal of selectedValues) {
    const normalizedSelected = normalizeKey(selectedVal);
    const matchIndex = normalizedOptions.indexOf(normalizedSelected);

    if (matchIndex === -1) {
      return {
        valid: false,
        error: `${fieldLabel}: "${selectedVal}" is not valid. Options: ${validOptions.join(", ")}`,
      };
    }

    validatedValues.push(validOptions[matchIndex]);
  }

  return { valid: true, transformedValue: validatedValues };
};

export const isFreePlan = (plan: string): boolean => {
  return plan === "free" || plan === "freeV0";
};

export const getCountries = (): Country[] => {
  return getCountriesData() as Country[];
};

export const getCountry = (code: string): Country | undefined => {
  return getCountryData(code) as Country | undefined;
};

export const getEmailLimit = (subscriptionPlan: string): number => {
  // Free plans: 100 emails/month
  if (isFreePlan(subscriptionPlan)) {
    return 100;
  }
  // Paid plans (subscription, subscriptionV0): 500 emails/month
  return 500;
};

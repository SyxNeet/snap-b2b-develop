import {
  applyTimeZoneOffset,
  getIanaTimeZone,
  getTimeZoneOffset,
} from "@shopify/dates";
type DateTime = string;
export const getDateTimeInShopTimeZone = (
  date: DateTime,
  ianaTimezone: string,
) => applyTimeZoneOffset(new Date(date), getIanaTimeZone(), ianaTimezone);
export const getDateInShopTimeZone = (date: Date, ianaTimezone: string) =>
  applyTimeZoneOffset(date, getIanaTimeZone(), ianaTimezone);
/**
 * Removes browser and shop timezone offset from a date.
 */
export const getDateInUTC = (date: Date, ianaTimezone: string) =>
  applyTimeZoneOffset(date, ianaTimezone, getIanaTimeZone());

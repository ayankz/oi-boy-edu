import en from "./messages/en";
import ru from "./messages/ru";
import kk from "./messages/kk";

export const locales = ["en", "ru", "kk"] as const;
export type Locale = typeof locales[number];
export type MessageKey = keyof typeof en;
export type PluralMessage = Partial<Record<Intl.LDMLPluralRule, string>> & { one: string; other: string };
export type Dictionary = Record<MessageKey, string | PluralMessage>;
export const localeCookie = "oi-language";
export function resolveLocale(value?: string): Locale {
  return locales.find(locale => locale === value) ?? "en";
}
export const dictionaries: Record<Locale, Dictionary> = { en, ru, kk };
export function isMessageKey(value: string): value is MessageKey {
  return Object.prototype.hasOwnProperty.call(en, value);
}
export function createTranslator(locale: Locale) {
  const plurals = new Intl.PluralRules(locale, { maximumFractionDigits: 20 });
  const numbers = new Intl.NumberFormat(locale, { maximumFractionDigits: 20 });
  return (key: MessageKey, values: Record<string, string | number> = {}) => {
    const entry: string | PluralMessage = dictionaries[locale][key] || en[key];
    const category = plurals.select(typeof values.count === "number" ? values.count : 0);
    const message = typeof entry === "string" ? entry : entry[category] || entry.other;
    return message.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
      Object.prototype.hasOwnProperty.call(values, name)
        ? typeof values[name] === "number" ? numbers.format(values[name]) : String(values[name])
        : placeholder);
  };
}
export type Translator = ReturnType<typeof createTranslator>;

export function formatNumber(locale: Locale, value: number) {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 20 }).format(value);
}

export function formatPercent(locale: Locale, fraction: number) {
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 2 }).format(fraction);
}

// A saved calendar date is a date in the plan's timezone, not an instant in the
// viewer's timezone. Format in UTC to avoid shifting it to the previous day.
export function formatDate(locale: Locale, date: string, options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}

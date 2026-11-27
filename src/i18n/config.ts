export const locales = ["en", "bn"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "en" || value === "bn";
}

export const htmlLang: Record<Locale, string> = { en: "en-BD", bn: "bn-BD" };

/** Pick the right field from a bilingual record, e.g. pick(cat, "name", "bn") → cat.nameBn */
export function pick<T extends Record<string, unknown>, K extends string>(
  obj: T,
  base: K,
  locale: Locale,
): string {
  const key = `${base}${locale === "bn" ? "Bn" : "En"}`;
  const value = obj[key];
  return typeof value === "string" ? value : "";
}

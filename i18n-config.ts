// i18n-config.ts

export const locales = ['it', 'en'] as const;
export type Locale = (typeof locales)[number];

export const i18n = {
  defaultLocale: 'it' as Locale,
  locales,
};

export function isLocale(value: string): value is Locale {
  return i18n.locales.includes(value as Locale);
}

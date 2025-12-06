// i18n-config.ts
export const i18n = {
  defaultLocale: 'it',
  locales: ['it', 'en'] as const,
};

export type Locale = (typeof i18n)['locales'][number];

export function isLocale(value: string): value is Locale {
  return i18n.locales.includes(value as Locale);
}

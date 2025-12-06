// dictionaries/index.ts
import 'server-only';
import type { Locale } from '@/i18n-config';

const dictionaries = {
  it: () => import('./it.json').then((m) => m.default),
  en: () => import('./en.json').then((m) => m.default),
};

export async function getDictionary(locale: Locale) {
  const loader = dictionaries[locale] ?? dictionaries.it;
  return loader();
}

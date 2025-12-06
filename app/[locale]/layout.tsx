// app/[locale]/layout.tsx
import type { ReactNode } from 'react';
import { i18n, isLocale, type Locale } from '@/i18n-config';
import { getDictionary } from '@/dictionaries';
import { MainNav } from '@/components/MainNav';
import { Footer } from '@/components/Footer';

export async function generateStaticParams() {
  return i18n.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: { locale: string };
}) {
  const locale: Locale = isLocale(params.locale)
    ? params.locale
    : i18n.defaultLocale;

  const dict = await getDictionary(locale);

  return (
    <div className="flex min-h-screen flex-col">
      <MainNav locale={locale} dict={dict} />
      <main
        className="flex-1 pt-20
      
     pb-16"
      >
        {children}
      </main>
      <Footer locale={locale} dict={dict} />
    </div>
  );
}

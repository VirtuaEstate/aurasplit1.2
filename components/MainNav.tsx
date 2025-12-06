// components/MainNav.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@/i18n-config';

type NavDict = {
  home: string;
  howItWorks: string;
  faq: string;
  account: string;
  loginCta: string;
};

type Props = {
  locale: Locale;
  dict: { nav: NavDict };
};

export function MainNav({ locale, dict }: Props) {
  const pathname = usePathname();

  const links = [
    { href: `/${locale}`, label: dict.nav.home },
    { href: `/${locale}/how-it-works`, label: dict.nav.howItWorks },
    { href: `/${locale}/faq`, label: dict.nav.faq },
    { href: `/${locale}/account`, label: dict.nav.account },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-[#E4D8C8] bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href={`/${locale}`} className="flex items-center gap-2">
          {/* TODO: logo bottle split */}
          <div className="h-8 w-8 rounded-md border border-[#D0A38A]" />
          <span className="text-lg font-semibold tracking-tight">
            AuraSplit
          </span>
        </Link>
        <nav className="hidden gap-6 text-sm md:flex">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={
                  'transition-colors ' +
                  (active
                    ? 'text-[#111111]'
                    : 'text-neutral-600 hover:text-[#111111]')
                }
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-3">
          <Link
            href={`/${locale}/login`}
            className="rounded-full border border-[#D0A38A] px-3 py-1 text-sm font-medium text-[#111111] hover:bg-[#D0A38A] hover:text-white transition-colors"
          >
            {dict.nav.loginCta}
          </Link>
          <Link
            href="/admin"
            className="text-sm border px-3 py-1 rounded-md hover:bg-gray-100"
          >
            Admin
          </Link>

          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}

function LanguageSwitcher() {
  const pathname = usePathname();

  const match = pathname.match(/^\/(it|en)(\/.*)?$/);
  const currentLocale = (match?.[1] as Locale) ?? 'it';
  const restPath = match?.[2] ?? '';

  const otherLocale: Locale = currentLocale === 'it' ? 'en' : 'it';

  return (
    <div className="hidden items-center gap-1 rounded-full border border-[#E0D3C3] bg-[#F7F3ED] px-1 py-0.5 text-xs md:flex">
      <LocaleChip
        locale="it"
        active={currentLocale === 'it'}
        href={`/it${restPath}`}
      />
      <LocaleChip
        locale="en"
        active={currentLocale === 'en'}
        href={`/en${restPath}`}
      />
    </div>
  );
}

function LocaleChip({
  locale,
  active,
  href,
}: {
  locale: Locale;
  active: boolean;
  href: string;
}) {
  const label = locale.toUpperCase();
  return (
    <Link
      href={href}
      className={
        'rounded-full px-2 py-0.5 ' +
        (active
          ? 'bg-[#111111] text-white'
          : 'text-neutral-600 hover:text-[#111111]')
      }
    >
      {label}
    </Link>
  );
}

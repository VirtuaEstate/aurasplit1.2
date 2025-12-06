import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SUPPORTED_LOCALES = ['it', 'de', 'en'] as const;
const DEFAULT_LOCALE = 'en';

function getLocaleFromCountry(country?: string | null): string {
  if (!country) return DEFAULT_LOCALE;

  const c = country.toUpperCase();

  if (c === 'IT') return 'it';
  if (c === 'DE') return 'de';

  // tutto il resto → en
  return DEFAULT_LOCALE;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Se la path inizia già con /it, /de, /en → non fare nulla
  const pathLocale = pathname.split('/')[1];
  if (SUPPORTED_LOCALES.includes(pathLocale as any)) {
    return NextResponse.next();
  }

  // 2. Se è roba tipo /_next, /api, /favicon, ecc. → non toccare
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/assets')
  ) {
    return NextResponse.next();
  }

  // 3. Prendi info geo (funziona out-of-the-box su Vercel edge)
  const country = request.geo?.country || null;
  const locale = getLocaleFromCountry(country);

  // 4. Costruisci nuova URL con locale davanti
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname}`;

  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    // intercetta tutte le route eccetto file statici e API
    '/((?!_next|api|favicon|assets).*)',
  ],
};

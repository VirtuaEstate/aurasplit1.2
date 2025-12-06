// components/Footer.tsx
import type { Locale } from '@/i18n-config';

type FooterDict = {
  rights: string;
};

export function Footer({
  locale,
  dict,
}: {
  locale: Locale;
  dict: { footer: FooterDict };
}) {
  const year = new Date().getFullYear();
  return (
    <footer className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E4D8C8] bg-white/80">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-4 py-4 text-xs text-neutral-600 md:flex-row md:justify-between">
        <span>
          © {year} AuraSplit. {dict.footer.rights}
        </span>
        <span className="text-[11px]">
          Locale: <strong>{locale.toUpperCase()}</strong>
        </span>
      </div>
    </footer>
  );
}

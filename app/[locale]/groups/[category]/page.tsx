import type { Locale } from '@/i18n-config';

export default function GroupsCategoryPage({
  params,
}: {
  params: { locale: Locale; category: string };
}) {
  const { locale, category } = params;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-3 font-serif text-2xl">
        {locale === 'it' ? 'Gruppi' : 'Groups'} · {category}
      </h1>
      <p className="text-sm text-neutral-700">
        Qui in futuro mostreremo tutte le card per la categoria “{category}”
        pescate dal database (ultime ore, quasi completi, best seller, ecc.).
      </p>
    </div>
  );
}

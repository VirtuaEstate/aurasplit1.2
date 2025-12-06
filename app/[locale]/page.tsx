// app/[locale]/page.tsx
import type { Locale } from '@/i18n-config';
import { getDictionary } from '@/dictionaries';
import Link from 'next/link';
import HomeGroupsShowcase from '@/components/HomeGroupsShowcase';

type HomeParams = {
  params: { locale: Locale };
};

export default async function HomePage({ params }: HomeParams) {
  const dict = await getDictionary(params.locale);
  const filters: string[] = dict.home.filters;
  const how = dict.home.howItWorks;
  const steps: { title: string; description: string }[] = how.steps;
  const sections = dict.home.sections;
  const seeAllLabel = dict.home.seeAll;
  const locale = params.locale;

  const mockGroups = [
    {
      id: 1,
      brand: 'Maison Francis Kurkdjian',
      name: 'Baccarat Rouge 540 Extrait',
      pricePerMl: '3,90 € / ml',
      filledMl: 72,
      totalMl: 100,
      timeLeft: params.locale === 'it' ? '2 giorni 14 ore' : '2 days 14 hours',
      badge: params.locale === 'it' ? 'Quasi completo' : 'Almost full',
      isNew: true,
      isRestock: false,
    },
    {
      id: 2,
      brand: 'Creed',
      name: 'Aventus',
      pricePerMl: '2,70 € / ml',
      filledMl: 38,
      totalMl: 100,
      timeLeft: params.locale === 'it' ? '3 giorni 5 ore' : '3 days 5 hours',
      badge: params.locale === 'it' ? 'I più convenienti' : 'Best value',
      isNew: false,
      isRestock: true,
    },
    {
      id: 3,
      brand: 'Amouage',
      name: 'Interlude Man',
      pricePerMl: '2,20 € / ml',
      filledMl: 55,
      totalMl: 100,
      timeLeft: params.locale === 'it' ? '18 ore' : '18 hours',
      badge: params.locale === 'it' ? 'Ultime ore' : 'Last hours',
      isNew: false,
      isRestock: false,
    },
  ];

  return (
    <div>
      {/* HERO BANNER */}
      <section className="border-b border-[#E4D8C8] bg-[url('/hero-essentio.jpg')] bg-cover bg-center bg-no-repeat">
        <div className="bg-[#F7F3ED]/75">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-10 px-4 py-10 md:flex-row md:items-stretch md:py-14 min-h-[320px] md:min-h-[380px]">
            {/* Colonna testo con BOX dietro i contenuti */}
            <div className="flex-1">
              <div className="inline-block max-w-xl rounded-2xl bg-white/90 px-5 py-5 shadow-[0_18px_40px_rgba(0,0,0,0.12)] md:px-6 md:py-6">
                <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-600">
                  Fragrance group-buy · Decant certificati
                </p>

                <h1 className="mt-3 font-serif text-3xl leading-tight tracking-tight text-[#111111] md:text-4xl">
                  {dict.home.heroTitle}
                </h1>

                <p className="mt-3 text-sm text-neutral-800 md:text-base">
                  {dict.home.heroSubtitle}
                </p>

                <p className="mt-2 text-xs font-medium text-neutral-700">
                  {dict.home.heroSubclaim}
                </p>

                <div className="mt-4 flex flex-wrap gap-3">
                  <Link
                    href={`/${params.locale}/catalog`}
                    className="rounded-full bg-[#111111] px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#2b2b2b] transition-colors"
                  >
                    {dict.home.heroPrimaryCta}
                  </Link>
                  <Link
                    href={`/${params.locale}/how-it-works`}
                    className="rounded-full border border-[#D0A38A] px-5 py-2 text-sm text-[#111111] hover:bg-[#F1E2D8] transition-colors"
                  >
                    {dict.home.heroSecondaryCta}
                  </Link>
                </div>
              </div>
            </div>

            {/* Mockup flacone 100 ml */}
            <div className="mt-6 flex flex-1 justify-center md:mt-0">
              <div className="relative h-64 w-52 rounded-3xl bg-white/90 shadow-[0_18px_50px_rgba(0,0,0,0.15)]">
                <div className="absolute -left-5 -top-6 h-24 w-24 rounded-full bg-[#F3D4BB]" />
                <div className="absolute right-3 top-4 h-8 w-8 rounded-full border border-[#E4D8C8]" />
                <div className="absolute inset-8 flex items-end justify-between gap-2">
                  <div className="h-full w-1/4 rounded-full border border-[#E4D8C8] bg-[#FBF2EA]" />
                  <div className="h-2/3 w-1/4 rounded-full bg-[#F1C9A8]" />
                  <div className="h-full w-1/4 rounded-full bg-[#D0A38A]" />
                </div>
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-[#111111] px-4 py-1 text-[11px] font-medium text-white">
                  AuraSplit · 100 ml split
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div>
        {/* BANNER 3 STEP – SUBITO DOPO HEADER */}
        <section className="border-b border-[#E4D8C8] bg-[#FDF9F4]">
          <div className="mx-auto max-w-6xl px-4 py-10">
            <div className="text-center mb-8">
              <h2 className="font-serif text-2xl tracking-tight mb-1">
                {how.title}
              </h2>
              <p className="text-sm text-neutral-600">{how.subtitle}</p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {steps.map((step, index) => (
                <article
                  key={step.title}
                  className="group flex flex-col rounded-3xl bg-white p-5 shadow-[0_16px_40px_rgba(0,0,0,0.06)]"
                >
                  {/* Numero step grande sopra il testo */}
                  <div className="mb-4 flex justify-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D0A38A] text-sm font-semibold text-white md:h-14 md:w-14 md:text-base">
                      {String(index + 1).padStart(2, '0')}
                    </div>
                  </div>

                  {/* Placeholder immagine */}
                  <div className="mb-5 flex h-24 items-center justify-center rounded-2xl bg-[#F7F3ED]">
                    <div className="flex h-20 w-24 items-end justify-between gap-1">
                      <div className="h-full w-1/3 rounded-full bg-[#FBF2EA]" />
                      <div className="h-3/4 w-1/3 rounded-full bg-[#F1C9A8]" />
                      <div className="h-full w-1/3 rounded-full bg-[#D0A38A]" />
                    </div>
                  </div>

                  {/* Testi */}
                  <div className="mt-auto">
                    <h3 className="mb-1 text-sm font-medium text-[#111111]">
                      {step.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-neutral-700">
                      {step.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* FILTRI RAPIDI */}
      <section className="border-b border-[#E4D8C8] bg-white/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-4 text-xs md:text-sm">
          <span className="font-medium text-neutral-700">Filtra gruppi:</span>
          <div className="flex flex-wrap gap-2">
            {filters.map((label) => (
              <button
                key={label}
                type="button"
                className="rounded-full border border-[#E0D3C3] bg-[#F7F3ED] px-3 py-1 text-xs text-neutral-700 hover:border-[#D0A38A] hover:bg-[#F1E2D8] transition-colors"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* LIVE BAR */}
      <section className="bg-[#FDF9F4] border-b border-[#E4D8C8]">
        <div className="mx-auto max-w-6xl px-4 py-3">
          <div className="flex items-center gap-2 rounded-lg border-l-4 border-[#D0A38A] bg-white px-4 py-2 text-xs text-neutral-700 md:text-sm">
            <span>{dict.home.liveBar}</span>
          </div>
        </div>
      </section>

      {/* RIGHE GRUPPI: ultime ore, quasi completi, best seller */}
      <section className="...">
        <HomeGroupsShowcase dict={dict} />
      </section>

      {/* TRUST SECTION */}
      <section className="bg-white">
        <div className="mx-auto max-w-6xl border-t border-[#E4D8C8] px-4 py-8">
          <h3 className="font-serif text-lg tracking-tight mb-3">
            {dict.home.trustTitle}
          </h3>
          <div className="grid gap-4 text-xs text-neutral-700 md:grid-cols-3 md:text-sm">
            <TrustItem text={dict.home.trustItems.securePayment} />
            <TrustItem text={dict.home.trustItems.noRisk} />
            <TrustItem text={dict.home.trustItems.certifiedDecant} />
          </div>
        </div>
      </section>
    </div>
  );
}

//definizione del gruppo//
type Group = {
  id: number;
  brand: string;
  name: string;
  pricePerMl: string;
  filledMl: number;
  totalMl: number;
  timeLeft: string;
  badge: string;
  isNew: boolean;
  isRestock: boolean;
  gender: 'unisex' | 'women' | 'men';
};

function GroupRow({
  title,
  subtitle,
  groups,
  locale,
  seeAllHref,
  seeAllLabel,
}: {
  title: string;
  subtitle?: string;
  groups: Group[];
  locale: Locale;
  seeAllHref: string;
  seeAllLabel: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-xl tracking-tight">{title}</h2>
          {subtitle && (
            <p className="text-xs text-neutral-600 md:text-sm">{subtitle}</p>
          )}
        </div>
        <Link
          href={seeAllHref}
          className="text-xs font-medium text-neutral-700 underline-offset-4 hover:underline md:text-sm"
        >
          {seeAllLabel}
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {groups.map((group) => (
          <GroupCard key={group.id} group={group} locale={locale} />
        ))}
      </div>
    </div>
  );
}

function GroupCard({ group, locale }: { group: Group; locale: Locale }) {
  const completion = Math.round((group.filledMl / group.totalMl) * 100);
  const labelMl =
    locale === 'it'
      ? `${group.filledMl} ml su ${group.totalMl} ml`
      : `${group.filledMl} ml of ${group.totalMl} ml`;

  const ctaText = locale === 'it' ? 'Prenota i tuoi ml' : 'Reserve your ml';
  const newLabel = locale === 'it' ? 'Nuovo' : 'New';
  const restockLabel = locale === 'it' ? 'Riacquisto' : 'Restock';

  const genderLabels =
    locale === 'it'
      ? { unisex: 'Unisex', women: 'Donna', men: 'Uomo' }
      : { unisex: 'Unisex', women: 'Women', men: 'Men' };

  const genderLabel = genderLabels[group.gender];

  return (
    <article className="flex flex-col rounded-2xl bg-white p-4 shadow-[0_12px_30px_rgba(0,0,0,0.06)]">
      {/* Immagine placeholder */}
      <div className="mb-3 flex h-32 items-end justify-center rounded-xl bg-gradient-to-tr from-[#F3D4BB] via-[#FDF3EA] to-[#E5D3C5]">
        <div className="flex h-24 w-24 items-end justify-between gap-1 rounded-b-3xl bg-white/70 px-2 pb-2">
          <div className="h-full w-1/3 rounded-full bg-[#FBF2EA]" />
          <div className="h-3/4 w-1/3 rounded-full bg-[#F1C9A8]" />
          <div className="h-full w-1/3 rounded-full bg-[#D0A38A]" />
        </div>
      </div>

      {/* Testo */}
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-neutral-500">
            {group.brand}
          </p>
          <h3 className="text-m font-medium text-[#111111]">{group.name} </h3>
          <span className="text-xs text-[#824700]">{genderLabel}</span>
        </div>
        <span className="whitespace-nowrap text-xs font-semibold text-[#111111]">
          {locale === 'it' ? 'Da ' : 'From '}
          {group.pricePerMl}
        </span>
      </div>

      {/* Badge + gender */}
      <div className="mb-2 flex flex-wrap gap-1 text-[10px]">
        <span className="rounded-full bg-[#111111] px-2 py-0.5 text-white">
          {group.badge}
        </span>
        {group.isNew && (
          <span className="rounded-full bg-[#F1C9A8] px-2 py-0.5 text-[#111111]">
            {newLabel}
          </span>
        )}
        {group.isRestock && (
          <span className="rounded-full border border-[#D0A38A] bg-[#FDF3EA] px-2 py-0.5 text-[#111111]">
            {restockLabel}
          </span>
        )}
      </div>

      {/* Barra completamento */}
      <div className="mb-2 space-y-1">
        <div className="flex items-center justify-between text-[11px] text-neutral-600">
          <span>{labelMl}</span>
          <span>{completion}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-[#F3E6D8]">
          <div
            className="h-2 rounded-full bg-[#D0A38A]"
            style={{ width: `${completion}%` }}
          />
        </div>
      </div>

      {/* Timer */}
      <div className="mb-3 flex items-center justify-between text-[11px] text-neutral-600">
        <span>⏱ {locale === 'it' ? 'Tempo rimanente' : 'Time left'}</span>
        <span className="font-medium">{group.timeLeft}</span>
      </div>

      {/* CTA */}
      <button
        type="button"
        className="mt-auto rounded-full bg-[#111111] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2b2b2b]"
      >
        {ctaText}
      </button>
    </article>
  );
}

function TrustItem({ text }: { text: string }) {
  return (
    <div className="rounded-xl bg-[#FDF9F4] p-3">
      <p>{text}</p>
    </div>
  );
}

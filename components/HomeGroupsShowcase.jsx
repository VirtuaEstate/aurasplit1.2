'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';

const GROUPS_STATS_VIEW = 'groups_with_stats';

export default function HomeGroupsShowcase({ dict }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeFilter, setActiveFilter] = useState('closingSoon');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setErrorMsg('');

      const { data, error } = await supabase
        .from(GROUPS_STATS_VIEW)
        .select(
          `
          id,
          title,
          status,
          price_per_ml_eur,
          target_fill_ml,
          total_reserved_ml,
          fill_percentage,
          expires_at,
          fragrance:fragrance_id (
            brand,
            name,
            gender
          )
        `
        )
        .eq('status', 'open')
        .order('expires_at', { ascending: true });

      if (error) {
        console.error('Errore caricamento gruppi home:', error);
        setErrorMsg(
          dict?.home?.groups?.error ?? 'Impossibile caricare i gruppi attivi.'
        );
      } else {
        setGroups(data || []);
      }

      setLoading(false);
    };

    load();
  }, [dict]);

  const now = new Date();
  const closingSoonLimit = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const isClosingSoon = (g) => {
    if (!g.expires_at) return false;
    const exp = new Date(g.expires_at);
    return exp >= now && exp <= closingSoonLimit;
  };

  const isAlmostFull = (g) => {
    if (g.fill_percentage != null) {
      return Number(g.fill_percentage) >= 80;
    }
    if (!g.target_fill_ml || g.total_reserved_ml == null) return false;
    const ratio = g.total_reserved_ml / g.target_fill_ml;
    return ratio >= 0.8;
  };

  const normalizeGender = (g) => {
    const raw = (g.fragrance?.gender || '').toLowerCase();
    if (!raw) return null;

    if (raw.startsWith('f') || raw.includes('donna')) return 'female';
    if (raw.startsWith('m') || raw.includes('uomo')) return 'male';
    if (raw.startsWith('u')) return 'unisex';

    return null;
  };

  // arricchiamo i gruppi con flag interni per filtrare e mostrare badge
  const enrichedGroups = groups.map((g) => {
    const gender = normalizeGender(g);
    return {
      ...g,
      _closingSoon: isClosingSoon(g),
      _almostFull: isAlmostFull(g),
      _gender: gender,
    };
  });

  // filtri disponibili
  const filters = [
    {
      id: 'closingSoon',
      label: dict?.home?.groups?.filter_closingSoon ?? 'In chiusura',
    },
    {
      id: 'almostFull',
      label: dict?.home?.groups?.filter_almostFull ?? 'Quasi completi',
    },
    {
      id: 'female',
      label: dict?.home?.groups?.filter_female ?? 'Fragranze donna',
    },
    {
      id: 'male',
      label: dict?.home?.groups?.filter_male ?? 'Fragranze uomo',
    },
    {
      id: 'unisex',
      label: dict?.home?.groups?.filter_unisex ?? 'Fragranze unisex',
    },
    {
      id: 'all',
      label: dict?.home?.groups?.filter_all ?? 'Tutti i gruppi',
    },
  ];

  // calcolo l’array da mostrare in base al filtro attivo
  const getFilteredGroups = () => {
    switch (activeFilter) {
      case 'closingSoon':
        return enrichedGroups.filter((g) => g._closingSoon);
      case 'almostFull':
        return enrichedGroups.filter((g) => g._almostFull);
      case 'female':
        return enrichedGroups.filter((g) => g._gender === 'female');
      case 'male':
        return enrichedGroups.filter((g) => g._gender === 'male');
      case 'unisex':
        return enrichedGroups.filter((g) => g._gender === 'unisex');
      case 'all':
      default:
        return enrichedGroups;
    }
  };

  const filteredGroups = getFilteredGroups();

  const renderFill = (g) => {
    if (g.fill_percentage != null) {
      const pct = Number(g.fill_percentage).toFixed(0);
      const cur = g.total_reserved_ml ?? 0;
      const target = g.target_fill_ml ?? '—';
      return `${cur}/${target} ml (${pct}%)`;
    }
    if (!g.target_fill_ml || g.total_reserved_ml == null) return '—';
    const ratio = g.total_reserved_ml / g.target_fill_ml;
    const pct = (ratio * 100).toFixed(0);
    return `${g.total_reserved_ml}/${g.target_fill_ml} ml (${pct}%)`;
  };

  const renderPrice = (g) => {
    if (g.price_per_ml_eur == null) return '—';
    const base = Number(g.price_per_ml_eur).toFixed(2);
    const template = dict?.home?.groups?.from_price_label ?? 'da {price} €/ml';
    return template.replace('{price}', base);
  };

  const title = dict?.home?.groups?.title ?? 'Gruppi attivi in questo momento';
  const subtitle =
    dict?.home?.groups?.subtitle ??
    "Vedi una selezione di gruppi aperti. Nel catalogo trovi l'elenco completo.";

  const tagClosingSoon = dict?.home?.groups?.tag_closingSoon ?? 'In chiusura';
  const tagAlmostFull = dict?.home?.groups?.tag_almostFull ?? 'Quasi completo';
  const tagFemale = dict?.home?.groups?.tag_female ?? 'Donna';
  const tagMale = dict?.home?.groups?.tag_male ?? 'Uomo';
  const tagUnisex = dict?.home?.groups?.tag_unisex ?? 'Unisex';

  return (
    <section className="mt-8">
      <h2 className="mb-2 text-xl font-semibold">{title}</h2>
      <p className="mb-4 text-sm text-[#555]">{subtitle}</p>

      {errorMsg && <div className="mb-2 text-sm text-red-600">{errorMsg}</div>}

      {loading ? (
        <div className="text-sm">
          {dict?.home?.groups?.loading ?? 'Caricamento gruppi...'}
        </div>
      ) : groups.length === 0 ? (
        <div className="text-sm">
          {dict?.home?.groups?.empty ?? 'Nessun gruppo aperto al momento.'}
        </div>
      ) : (
        <>
          {/* Barra filtri */}
          <div className="mb-4 flex gap-2 overflow-x-auto py-1">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id)}
                className={[
                  'whitespace-nowrap rounded-full border px-3 py-1 text-xs',
                  activeFilter === f.id
                    ? 'border-black bg-black text-white'
                    : 'border-[#ddd] bg-white text-[#333]',
                ].join(' ')}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Griglia gruppi */}
          {filteredGroups.length === 0 ? (
            <div className="text-sm text-[#666]">
              {dict?.home?.groups?.empty_filter ??
                'Nessun gruppo per questo filtro.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredGroups.map((g) => {
                const fragranceLabel = g.fragrance
                  ? `${g.fragrance.brand} – ${g.fragrance.name}`
                  : null;

                const tags = [];
                if (g._closingSoon) tags.push(tagClosingSoon);
                if (g._almostFull) tags.push(tagAlmostFull);
                if (g._gender === 'female') tags.push(tagFemale);
                if (g._gender === 'male') tags.push(tagMale);
                if (g._gender === 'unisex') tags.push(tagUnisex);

                return (
                  <article
                    key={g.id}
                    className="flex flex-col rounded-lg border border-[#eee] bg-white p-4 text-[13px]"
                  >
                    {fragranceLabel && (
                      <div className="mb-1 truncate text-[12px] text-[#777]">
                        {fragranceLabel}
                      </div>
                    )}
                    <h3 className="mb-1 truncate text-[14px] font-semibold">
                      {g.title || dict?.home?.groups?.untitled || 'Gruppo'}
                    </h3>

                    <div className="mb-3 flex flex-wrap gap-1">
                      {tags.map((t) => (
                        <span
                          key={t}
                          className="rounded-full bg-[#f4f4f4] px-2 py-0.5 text-[10px] uppercase tracking-wide text-[#555]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>

                    <div className="mb-1 font-semibold">{renderPrice(g)}</div>
                    <div className="mb-1">
                      {(dict?.home?.groups?.completion_label ??
                        'Completamento') +
                        ': ' +
                        renderFill(g)}
                    </div>
                    <div className="mt-auto text-[11px] text-[#666]">
                      {(dict?.home?.groups?.expires_label ?? 'Scade') +
                        ': ' +
                        (g.expires_at || '—')}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}

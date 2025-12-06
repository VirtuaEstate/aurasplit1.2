'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from 'supabaseClient';

const SECTIONS = {
  GROUPS_OVERVIEW: 'groupsOverview',
  FRAGRANCES: 'fragrances',
  NEW_FRAGRANCE: 'newFragrance',
  GROUPS: 'groups',
  NEW_GROUP: 'newGroup',
  ORDERS: 'orders',
};

const GROUPS_TABLE = 'groups';
const ADMIN_OWNER_ID = '1f7fed78-0e61-4119-92b7-6cc564fb727a';
const GROUPS_STATS_VIEW = 'groups_with_stats'; // <-- nuova costante
const BASE_MARKUP_PER_ML = 1.1; // markup fisso sopra al retail €/ml
const DECANT_FORMATS = [1, 1.5, 2, 5, 10, 20];
const FORMAT_COEFFICIENTS = {
  1: 1.5,
  1.5: 1.4,
  2: 1.3, // +30% per il 2 ml
  5: 1.15, // +15% per il 5 ml
  10: 1.0, // base
  20: 0.9, // -10% per il 20 ml
};

const GROUP_STATUS_OPTIONS = [
  'draft',
  'open',
  'closing_soon',
  'locked',
  'cancelled',
  'fulfilled',
  'shipped',
  'failed',
];
// calcola base pricing a partire da retail e volume
function computeBasePricing(fragrance) {
  if (
    !fragrance ||
    fragrance.retail_price_eur == null ||
    fragrance.bottle_volume_ml == null
  ) {
    return null;
  }

  const volume = Number(fragrance.bottle_volume_ml);
  const retailPrice = Number(fragrance.retail_price_eur);
  if (!volume || !retailPrice) return null;

  const retailPerMl = retailPrice / volume;
  const basePricePerMl = retailPerMl + BASE_MARKUP_PER_ML;
  const bottlePrice = basePricePerMl * volume;
  const retailPer100Ml = (retailPrice * 100) / volume;

  return {
    volume,
    retailPrice,
    retailPerMl,
    basePricePerMl,
    bottlePrice,
    retailPer100Ml,
  };
}

// genera i formati default (1 / 1.5 / 2 / 5 / 10 / 20) con prezzi, badge e enabled
function buildDefaultDecantOptions(fragrance) {
  const base = computeBasePricing(fragrance);
  if (!base) return [];

  const options = DECANT_FORMATS.map((vol, idx) => {
    const coeff = FORMAT_COEFFICIENTS[vol] ?? 1;
    const pricePerMl = base.basePricePerMl * coeff;
    const totalPrice = pricePerMl * vol;

    return {
      volumeMl: vol,
      pricePerMlEur: Number(pricePerMl.toFixed(4)),
      totalPriceEur: Number(totalPrice.toFixed(2)),
      badge: null,
      isEnabled: false,
      sortOrder: idx + 1,
    };
  });

  // fascia prezzo in base al retail normalizzato a 100 ml
  const band =
    base.retailPer100Ml <= 150
      ? 'low'
      : base.retailPer100Ml <= 250
      ? 'mid'
      : 'high';

  // quali formati abilitare di default a seconda della fascia
  if (band === 'low') {
    const enableVolumes = [2, 5, 10, 20];
    options.forEach((o) => {
      if (enableVolumes.includes(o.volumeMl)) o.isEnabled = true;
    });
  } else if (band === 'mid') {
    // qui spingiamo 1.5 ml come entry al posto del 2 ml
    const enableVolumes = [1.5, 5, 10, 20];
    options.forEach((o) => {
      if (enableVolumes.includes(o.volumeMl)) o.isEnabled = true;
    });
  } else {
    // luxury: usiamo 1.5 come entry, 5/10 come formati principali
    const enableVolumes = [1.5, 5, 10];
    options.forEach((o) => {
      if (enableVolumes.includes(o.volumeMl)) o.isEnabled = true;
    });
  }

  // assegna badge: entry, best_value, popular
  const enabled = options.filter((o) => o.isEnabled);
  if (enabled.length) {
    enabled.sort((a, b) => a.volumeMl - b.volumeMl);

    const smallest = enabled[0];
    smallest.badge = 'entry';

    const bestValue = enabled.reduce((best, o) => {
      if (!best) return o;
      return o.pricePerMlEur < best.pricePerMlEur ? o : best;
    }, null);
    if (bestValue && bestValue !== smallest) {
      bestValue.badge = 'best_value';
    }

    const midIndex = Math.floor(enabled.length / 2);
    const mid = enabled[midIndex];
    if (mid && mid !== smallest && mid !== bestValue) {
      mid.badge = 'popular';
    }
  }

  return options;
}

export default function AdminPage() {
  const [activeSection, setActiveSection] = useState(SECTIONS.GROUPS_OVERVIEW);

  return (
    <div
      style={{ display: 'flex', minHeight: '100vh', fontFamily: 'sans-serif' }}
    >
      {/* SIDEBAR */}
      <aside
        style={{
          width: 260,
          borderRight: '1px solid #ddd',
          padding: 16,
          boxSizing: 'border-box',
        }}
      >
        <div style={{ marginBottom: 24, fontWeight: 'bold' }}>
          AuraSplit · Admin
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            onClick={() => setActiveSection(SECTIONS.GROUPS_OVERVIEW)}
            style={buttonStyle}
          >
            Panoramica gruppi
          </button>

          <hr style={{ margin: '12px 0' }} />

          <button
            onClick={() => setActiveSection(SECTIONS.FRAGRANCES)}
            style={buttonStyle}
          >
            Catalogo fragranze
          </button>
          <button
            onClick={() => setActiveSection(SECTIONS.NEW_FRAGRANCE)}
            style={buttonStyle}
          >
            + Nuova fragranza
          </button>

          <hr style={{ margin: '12px 0' }} />

          <button
            onClick={() => setActiveSection(SECTIONS.GROUPS)}
            style={buttonStyle}
          >
            Gestione gruppi
          </button>
          <button
            onClick={() => setActiveSection(SECTIONS.NEW_GROUP)}
            style={buttonStyle}
          >
            + Nuovo gruppo
          </button>

          <hr style={{ margin: '12px 0' }} />

          <button
            onClick={() => setActiveSection(SECTIONS.ORDERS)}
            style={buttonStyle}
          >
            Ordini & Spedizioni
          </button>
        </nav>
      </aside>

      {/* MAIN AREA */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* HEADER */}
        <header
          style={{
            padding: '12px 20px',
            borderBottom: '1px solid #ddd',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: 12, color: '#888' }}>
              Ambiente: BETA / TEST
            </div>
            <PageTitle activeSection={activeSection} />
          </div>

          <div style={{ fontSize: 12, color: '#666' }}>
            Admin logged in {/* qui in futuro puoi mettere nome admin */}
          </div>
        </header>

        {/* CONTENT */}
        <main style={{ padding: 20, flex: 1, overflow: 'auto' }}>
          {activeSection === SECTIONS.GROUPS_OVERVIEW && (
            <GroupsOverviewSection />
          )}

          {activeSection === SECTIONS.FRAGRANCES && <FragrancesSection />}

          {activeSection === SECTIONS.NEW_FRAGRANCE && <NewFragranceSection />}

          {activeSection === SECTIONS.GROUPS && <GroupsManagementSection />}

          {activeSection === SECTIONS.NEW_GROUP && <NewGroupSection />}

          {activeSection === SECTIONS.ORDERS && <OrdersSection />}
        </main>
      </div>
    </div>
  );
}

/* --- STILE BASE BOTTONI SIDEBAR (grezzo ma chiaro) --- */

const buttonStyle = {
  padding: '8px 10px',
  textAlign: 'left',
  border: '1px solid #eee',
  background: '#f9f9f9',
  cursor: 'pointer',
  fontSize: 14,
};

/* --- TITOLI PAGINA --- */

function PageTitle({ activeSection }) {
  let title = '';

  switch (activeSection) {
    case SECTIONS.GROUPS_OVERVIEW:
      title = 'Panoramica gruppi';
      break;
    case SECTIONS.FRAGRANCES:
      title = 'Catalogo fragranze';
      break;
    case SECTIONS.NEW_FRAGRANCE:
      title = 'Nuova fragranza';
      break;
    case SECTIONS.GROUPS:
      title = 'Gestione gruppi';
      break;
    case SECTIONS.NEW_GROUP:
      title = 'Nuovo gruppo';
      break;
    case SECTIONS.ORDERS:
      title = 'Ordini & Spedizioni';
      break;
    default:
      title = 'Admin';
  }

  return (
    <h1 style={{ margin: '4px 0 0', fontSize: 20, fontWeight: 'bold' }}>
      {title}
    </h1>
  );
}

/* --- SEZIONE 1: PANORAMICA GRUPPI --- */

function GroupsOverviewSection() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const loadGroups = async () => {
      setLoading(true);
      setErrorMsg('');

      const { data, error } = await supabase
        .from(GROUPS_STATS_VIEW)
        .select(
          `
          id,
          title,
          status,
          bottle_volume_ml,
          price_per_ml_eur,
          target_fill_ml,
          total_reserved_ml,
          fill_percentage,
          expires_at,
          created_at,
          updated_at,
          fragrance_id,
          fragrance:fragrance_id (
            id,
            brand,
            name
          )
        `
        )
        .order('expires_at', { ascending: true });

      if (error) {
        console.error('Errore caricamento gruppi (overview):', error);
        setErrorMsg(error.message || 'Errore nel caricamento dei gruppi.');
      } else {
        setGroups(data || []);
      }

      setLoading(false);
    };

    loadGroups();
  }, []);

  const now = new Date();
  const closingSoonLimit = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const isSameDay = (d1, d2) =>
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

  const activeGroups = groups.filter((g) => g.status === 'open');
  const draftGroups = groups.filter((g) => g.status === 'draft');
  const closedToday = groups.filter((g) => {
    if (g.status !== 'closed' || !g.updated_at) return false;
    const u = new Date(g.updated_at);
    return isSameDay(u, now);
  });

  const closingSoon = activeGroups.filter((g) => {
    if (!g.expires_at) return false;
    const exp = new Date(g.expires_at);
    return exp >= now && exp <= closingSoonLimit;
  });

  const almostFilled = activeGroups.filter((g) => {
    if (g.fill_percentage != null) {
      return Number(g.fill_percentage) >= 80; // ≥80%
    }
    if (!g.target_fill_ml || g.total_reserved_ml == null) return false;
    const ratio = g.total_reserved_ml / g.target_fill_ml;
    return ratio >= 0.8;
  });

  const closingOrAlmostIds = new Set([
    ...closingSoon.map((g) => g.id),
    ...almostFilled.map((g) => g.id),
  ]);
  const closingOrAlmost = activeGroups.filter((g) =>
    closingOrAlmostIds.has(g.id)
  );

  const getFillInfo = (g) => {
    if (g.fill_percentage != null) {
      const pct = Number(g.fill_percentage).toFixed(1);
      const currentMl =
        g.total_reserved_ml != null ? g.total_reserved_ml : 'n/d';
      const target = g.target_fill_ml ?? 'n/d';
      return {
        label: `${currentMl}/${target} ml (${pct}%)`,
        ratio: Number(g.fill_percentage) / 100,
      };
    }

    if (!g.target_fill_ml || g.total_reserved_ml == null) {
      return { label: '—', ratio: null };
    }
    const ratio = g.total_reserved_ml / g.target_fill_ml;
    const pct = (ratio * 100).toFixed(1);
    return {
      label: `${g.total_reserved_ml}/${g.target_fill_ml} ml (${pct}%)`,
      ratio,
    };
  };

  return (
    <div>
      <SectionHeader
        title="Panoramica gruppi"
        actionLabel="+ Crea nuovo gruppo"
        onAction={() => {
          // in futuro: cambia sezione a NewGroup
        }}
      />

      {errorMsg && (
        <div style={{ color: 'red', marginBottom: 8 }}>{errorMsg}</div>
      )}

      {/* KPI sintetici */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
        <KpiCard label="Gruppi attivi (open)" value={activeGroups.length} />
        <KpiCard label="Bozze (draft)" value={draftGroups.length} />
        <KpiCard label="In scadenza <48h" value={closingSoon.length} />
        <KpiCard label="Quasi completi (≥80%)" value={almostFilled.length} />
        <KpiCard label="Chiusi oggi" value={closedToday.length} />
      </div>

      {loading ? (
        <div style={{ fontSize: 14 }}>Caricamento gruppi...</div>
      ) : groups.length === 0 ? (
        <div style={{ fontSize: 14 }}>
          Nessun gruppo presente. Creane uno da “Nuovo gruppo”.
        </div>
      ) : (
        <>
          {/* Gruppi attivi */}
          <h3 style={{ fontSize: 16, marginBottom: 8 }}>Gruppi attivi</h3>
          {activeGroups.length === 0 ? (
            <div style={{ fontSize: 13, marginBottom: 16 }}>
              Nessun gruppo attivo (status = open).
            </div>
          ) : (
            <div style={{ overflowX: 'auto', marginBottom: 24 }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: 12,
                  minWidth: '900px',
                }}
              >
                <thead>
                  <tr>
                    <Th>ID</Th>
                    <Th>Fragranza</Th>
                    <Th>Titolo</Th>
                    <Th>Completamento</Th>
                    <Th>€/ml</Th>
                    <Th>Scadenza</Th>
                    <Th>Stato</Th>
                  </tr>
                </thead>
                <tbody>
                  {activeGroups.map((g, idx) => {
                    const rowBg = idx % 2 === 0 ? '#fafafa' : '#ffffff';
                    const fragranceLabel = g.fragrance
                      ? `${g.fragrance.brand} – ${g.fragrance.name}`
                      : '—';
                    const fillInfo = getFillInfo(g);

                    return (
                      <tr key={g.id} style={{ backgroundColor: rowBg }}>
                        <Td
                          style={{
                            whiteSpace: 'nowrap',
                            fontSize: 12,
                          }}
                        >
                          {g.id}
                        </Td>
                        <Td
                          style={{
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            maxWidth: 200,
                            fontSize: 12,
                          }}
                        >
                          {fragranceLabel}
                        </Td>
                        <Td
                          style={{
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            maxWidth: 180,
                            fontSize: 12,
                          }}
                        >
                          {g.title || '—'}
                        </Td>
                        <Td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                          {fillInfo.label}
                        </Td>
                        <Td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                          {g.price_per_ml_eur != null
                            ? g.price_per_ml_eur
                            : '—'}
                        </Td>
                        <Td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                          {g.expires_at || '—'}
                        </Td>
                        <Td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                          {g.status}
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Gruppi in scadenza / quasi completi */}
          <h3 style={{ fontSize: 16, marginBottom: 8 }}>
            In scadenza (&lt;48h) o quasi completi (≥80%)
          </h3>
          {closingOrAlmost.length === 0 ? (
            <div style={{ fontSize: 13 }}>
              Nessun gruppo in scadenza o quasi completo.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: 12,
                  minWidth: '900px',
                }}
              >
                <thead>
                  <tr>
                    <Th>Fragranza</Th>
                    <Th>Titolo</Th>
                    <Th>Completamento</Th>
                    <Th>Scadenza</Th>
                    <Th>Flag</Th>
                  </tr>
                </thead>
                <tbody>
                  {closingOrAlmost.map((g, idx) => {
                    const rowBg = idx % 2 === 0 ? '#fef9c3' : '#fffbeb';
                    const fragranceLabel = g.fragrance
                      ? `${g.fragrance.brand} – ${g.fragrance.name}`
                      : '—';
                    const fillInfo = getFillInfo(g);

                    const flags = [];
                    if (closingSoon.find((x) => x.id === g.id))
                      flags.push('In scadenza');
                    if (almostFilled.find((x) => x.id === g.id))
                      flags.push('Quasi completo');

                    return (
                      <tr key={g.id} style={{ backgroundColor: rowBg }}>
                        <Td
                          style={{
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            maxWidth: 200,
                            fontSize: 12,
                          }}
                        >
                          {fragranceLabel}
                        </Td>
                        <Td
                          style={{
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            maxWidth: 180,
                            fontSize: 12,
                          }}
                        >
                          {g.title || '—'}
                        </Td>
                        <Td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                          {fillInfo.label}
                        </Td>
                        <Td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                          {g.expires_at || '—'}
                        </Td>
                        <Td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                          {flags.join(' · ') || '—'}
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* --- SEZIONE 2: CATALOGO FRAGRANZE --- */

function FragrancesSection() {
  const [fragrances, setFragrances] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    const loadFragrances = async () => {
      setLoading(true);
      setErrorMsg('');

      const { data, error } = await supabase
        .from(FRAGRANCES_TABLE)
        .select(
          `
          id,
          brand,
          name,
          slug,
          concentration,
          bottle_volume_ml,
          image_url,
          retail_price_eur,
          description_short,
          description_long,
          family,
          gender,
          notes_top,
          notes_heart,
          notes_base,
          is_active,
          created_at,
          updated_at
        `
        )
        .order('brand', { ascending: true });

      if (error) {
        console.error('Errore caricamento fragranze:', error);
        setErrorMsg(error.message || 'Errore nel caricamento delle fragranze.');
      } else {
        setFragrances(data || []);
      }

      setLoading(false);
    };

    loadFragrances();
  }, []);

  const baseCellStyle = {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    fontSize: 12,
    maxWidth: 180,
  };

  return (
    <div>
      <SectionHeader
        title="Catalogo fragranze"
        actionLabel="+ Nuova fragranza"
        onAction={() => {
          // in futuro puoi cambiare sezione a "Nuova fragranza"
        }}
      />

      {errorMsg && (
        <div style={{ color: 'red', marginBottom: 8 }}>{errorMsg}</div>
      )}

      {loading ? (
        <div style={{ fontSize: 14 }}>Caricamento fragranze...</div>
      ) : fragrances.length === 0 ? (
        <div style={{ fontSize: 14 }}>
          Nessuna fragranza trovata. Aggiungine una da “Nuova fragranza”.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: 12,
              minWidth: '800px',
            }}
          >
            <thead>
              <tr>
                <Th></Th>
                <Th>Brand</Th>
                <Th>Nome</Th>
                <Th>Conc.</Th>
                <Th>Flacone (ml)</Th>
                <Th>Retail (€)</Th>
                <Th>Family</Th>
                <Th>Gender</Th>
                <Th>Attiva</Th>
              </tr>
            </thead>
            <tbody>
              {fragrances.map((f, idx) => {
                const isExpanded = expandedId === f.id;
                const rowBg = idx % 2 === 0 ? '#fafafa' : '#ffffff';

                return (
                  <React.Fragment key={f.id}>
                    {/* RIGA COMPATTA */}
                    <tr
                      onClick={() => setExpandedId(isExpanded ? null : f.id)}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: rowBg,
                      }}
                    >
                      <Td
                        style={{
                          ...baseCellStyle,
                          width: 28,
                          textAlign: 'center',
                        }}
                      >
                        {isExpanded ? '▼' : '▶'}
                      </Td>
                      <Td style={baseCellStyle}>{f.brand}</Td>
                      <Td style={baseCellStyle}>{f.name}</Td>
                      <Td style={baseCellStyle}>{f.concentration || '—'}</Td>
                      <Td style={baseCellStyle}>{f.bottle_volume_ml ?? '—'}</Td>
                      <Td style={baseCellStyle}>{f.retail_price_eur ?? '—'}</Td>
                      <Td style={baseCellStyle}>{f.family || '—'}</Td>
                      <Td style={baseCellStyle}>{f.gender || '—'}</Td>
                      <Td style={baseCellStyle}>{f.is_active ? '✓' : '✕'}</Td>
                    </tr>

                    {/* RIGA DETTAGLI ESPANDIBILE */}
                    {isExpanded && (
                      <tr>
                        <Td
                          colSpan={9}
                          style={{
                            backgroundColor: '#f3f4f6',
                            fontSize: 12,
                            padding: '10px 8px',
                          }}
                        >
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                              gap: 8,
                            }}
                          >
                            <DetailField label="ID" value={f.id} />
                            <DetailField label="Slug" value={f.slug} />

                            <DetailField
                              label="Image URL"
                              value={f.image_url}
                            />
                            <DetailField
                              label="Retail price (€)"
                              value={
                                f.retail_price_eur != null
                                  ? String(f.retail_price_eur)
                                  : '—'
                              }
                            />

                            <DetailField
                              label="Descrizione breve"
                              value={f.description_short}
                              fullRow
                            />
                            <DetailField
                              label="Descrizione lunga"
                              value={f.description_long}
                              fullRow
                            />

                            <DetailField
                              label="Note top"
                              value={f.notes_top}
                              fullRow
                            />
                            <DetailField
                              label="Note cuore"
                              value={f.notes_heart}
                              fullRow
                            />
                            <DetailField
                              label="Note base"
                              value={f.notes_base}
                              fullRow
                            />

                            <DetailField
                              label="Creato il"
                              value={f.created_at}
                            />
                            <DetailField
                              label="Aggiornato il"
                              value={f.updated_at}
                            />
                          </div>
                        </Td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* --- SEZIONE 3: NUOVA FRAGRANZA --- */
const FRAGRANCES_TABLE = 'fragrances'; // cambia qui se la tabella ha un altro nome

// helper semplice per generare lo slug
function makeSlug(brand, name) {
  const base = `${brand || ''} ${name || ''}`.trim();
  return base
    .toLowerCase()
    .normalize('NFD') // toglie accenti
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

function NewFragranceSection() {
  const [form, setForm] = useState({
    brand: '',
    name: '',
    concentration: '',
    bottle_volume_ml: '',
    image_url: '',
    retail_price_eur: '',
    description_short: '',
    description_long: '',
    family: '',
    gender: '',
    notes_top: '',
    notes_heart: '',
    notes_base: '',
    is_active: true,
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    // Prepara payload per la tabella "fragrances"
    // validazione minima
    if (!form.brand || !form.name) {
      setErrorMsg('Brand e Nome sono obbligatori.');
      setLoading(false);
      return;
    }

    const slug = makeSlug(form.brand, form.name);

    const payload = {
      brand: form.brand,
      name: form.name,
      slug,

      concentration: form.concentration || null,
      bottle_volume_ml: form.bottle_volume_ml
        ? parseInt(form.bottle_volume_ml, 10)
        : null,
      image_url: form.image_url || null,

      retail_price_eur: form.retail_price_eur
        ? parseFloat(form.retail_price_eur)
        : null,

      description_short: form.description_short || null,
      description_long: form.description_long || null,

      family: form.family || null,
      gender: form.gender || null,
      notes_top: form.notes_top || null,
      notes_heart: form.notes_heart || null,
      notes_base: form.notes_base || null,

      is_active: form.is_active,

      // opzionale: li puoi anche lasciare a default DB
      updated_at: new Date().toISOString(),
    };

    try {
      const { error } = await supabase.from(FRAGRANCES_TABLE).insert(payload);

      if (error) {
        console.error('Errore insert Supabase:', error);
        setErrorMsg(error.message || 'Errore nel salvataggio della fragranza.');
      } else {
        setSuccessMsg('Fragranza salvata correttamente.');
        // reset form
        setForm({
          brand: '',
          name: '',
          concentration: '',
          bottle_volume_ml: '',
          image_url: '',
          retail_price_eur: '',
          description_short: '',
          description_long: '',
          family: '',
          gender: '',
          notes_top: '',
          notes_heart: '',
          notes_base: '',
          is_active: true,
        });
      }
    } catch (err) {
      console.error('Errore inaspettato:', err);
      setErrorMsg('Errore inatteso nel salvataggio.');
    } finally {
      setLoading(false);
    }
  };

  const slugPreview = makeSlug(form.brand, form.name);

  return (
    <div style={{ maxWidth: 900 }}>
      <SectionHeader title="Nuova fragranza" />

      <form onSubmit={handleSubmit}>
        {/* Dati base */}
        <Fieldset legend="Dati base">
          <LabelInput
            label="Brand *"
            name="brand"
            value={form.brand}
            onChange={handleChange}
          />
          <LabelInput
            label="Nome fragranza *"
            name="name"
            value={form.name}
            onChange={handleChange}
          />
          <LabelInput
            label="Concentrazione (es. EDP, EDT...)"
            name="concentration"
            value={form.concentration}
            onChange={handleChange}
          />
          <LabelInput
            label="Volume flacone (ml)"
            name="bottle_volume_ml"
            type="number"
            value={form.bottle_volume_ml}
            onChange={handleChange}
          />

          <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
            Slug generato: <code>{slugPreview || '—'}</code>
          </div>
        </Fieldset>

        {/* Descrizione & meta */}
        <Fieldset legend="Descrizioni & meta">
          <LabelTextarea
            label="Descrizione breve"
            name="description_short"
            value={form.description_short}
            onChange={handleChange}
          />
          <LabelTextarea
            label="Descrizione lunga"
            name="description_long"
            value={form.description_long}
            onChange={handleChange}
          />

          <LabelInput
            label="Family (es. ambrata, floreale...)"
            name="family"
            value={form.family}
            onChange={handleChange}
          />
          <LabelInput
            label="Gender (es. unisex, feminine, masculine)"
            name="gender"
            value={form.gender}
            onChange={handleChange}
          />
        </Fieldset>

        {/* Note olfattive */}
        <Fieldset legend="Note olfattive">
          <LabelTextarea
            label="Note di testa"
            name="notes_top"
            value={form.notes_top}
            onChange={handleChange}
          />
          <LabelTextarea
            label="Note di cuore"
            name="notes_heart"
            value={form.notes_heart}
            onChange={handleChange}
          />
          <LabelTextarea
            label="Note di base"
            name="notes_base"
            value={form.notes_base}
            onChange={handleChange}
          />
        </Fieldset>

        {/* Prezzo & immagine */}
        <Fieldset legend="Prezzo & immagine">
          <LabelInput
            label="Retail price flacone intero (€)"
            name="retail_price_eur"
            type="number"
            value={form.retail_price_eur}
            onChange={handleChange}
          />
          <LabelInput
            label="URL immagine flacone"
            name="image_url"
            value={form.image_url}
            onChange={handleChange}
          />
        </Fieldset>

        {/* Stato */}
        <Fieldset legend="Stato">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              name="is_active"
              checked={form.is_active}
              onChange={handleChange}
            />
            <span style={{ fontSize: 14 }}>
              Attiva (visibile per creare gruppi)
            </span>
          </label>
        </Fieldset>

        {errorMsg && (
          <div style={{ color: 'red', marginBottom: 8 }}>{errorMsg}</div>
        )}
        {successMsg && (
          <div style={{ color: 'green', marginBottom: 8 }}>{successMsg}</div>
        )}

        <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
          <button type="submit" disabled={loading}>
            {loading ? 'Salvataggio...' : 'Salva fragranza'}
          </button>
          <button
            type="button"
            onClick={() =>
              setForm({
                brand: '',
                name: '',
                concentration: '',
                bottle_volume_ml: '',
                image_url: '',
                retail_price_eur: '',
                description_short: '',
                description_long: '',
                family: '',
                gender: '',
                notes_top: '',
                notes_heart: '',
                notes_base: '',
                is_active: true,
              })
            }
          >
            Svuota form
          </button>
        </div>
      </form>
    </div>
  );
}

/* --- SEZIONE 4: GESTIONE GRUPPI --- */

function GroupsManagementSection() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const loadGroups = async () => {
      setLoading(true);
      setErrorMsg('');

      const { data, error } = await supabase
        .from(GROUPS_TABLE)
        .select(
          `
          id,
          title,
          bottle_volume_ml,
          bottle_price_eur,
          price_per_ml_eur,
          target_fill_ml,
          min_fill_ml,
          max_fill_ml,
          service_fee_eur,
          status,
          expires_at,
          created_at,
          fragrance:fragrance_id (
            id,
            brand,
            name
          )
        `
        )
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Errore caricamento gruppi:', error);
        setErrorMsg(error.message || 'Errore nel caricamento dei gruppi.');
      } else {
        setGroups(data || []);
      }

      setLoading(false);
    };

    loadGroups();
  }, []);
  const handleStatusChange = async (groupId, newStatus) => {
    setErrorMsg('');

    const { error } = await supabase
      .from(GROUPS_TABLE)
      .update({
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', groupId);

    if (error) {
      console.error('Errore update stato gruppo:', error);
      setErrorMsg(error.message || "Errore nell'aggiornamento dello stato.");
      return;
    }

    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, status: newStatus } : g))
    );
  };

  return (
    <div>
      <SectionHeader
        title="Gestione gruppi"
        actionLabel="+ Nuovo gruppo"
        onAction={() => {
          // opzionale: qui potresti cambiare sezione a NewGroup
        }}
      />

      {/* Filtri base – per ora solo placeholder */}
      <div
        style={{
          display: 'flex',
          gap: 12,
          marginBottom: 16,
          padding: 12,
          border: '1px solid #eee',
        }}
      >
        <input placeholder="Cerca per ID gruppo" />
        <input placeholder="Cerca per fragranza" />
        <select>
          <option>Stato</option>
          <option>draft</option>
          <option>open</option>
          <option>closed</option>
        </select>
      </div>

      {errorMsg && (
        <div style={{ color: 'red', marginBottom: 8 }}>{errorMsg}</div>
      )}

      {loading ? (
        <div style={{ fontSize: 14 }}>Caricamento gruppi...</div>
      ) : groups.length === 0 ? (
        <div style={{ fontSize: 14 }}>
          Nessun gruppo trovato. Creane uno da “Nuovo gruppo”.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: 12,
              minWidth: '900px',
            }}
          >
            <thead>
              <tr>
                <Th>ID gruppo</Th>
                <Th>Fragranza</Th>
                <Th>Titolo</Th>
                <Th>Flacone (ml)</Th>
                <Th>Target / Min / Max (ml)</Th>
                <Th>Flacone (€)</Th>
                <Th>€/ml</Th>
                <Th>Service fee (€)</Th>
                <Th>Scadenza</Th>
                <Th>Stato</Th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g, idx) => {
                const rowBg = idx % 2 === 0 ? '#fafafa' : '#ffffff';
                const fragranceLabel = g.fragrance
                  ? `${g.fragrance.brand} – ${g.fragrance.name}`
                  : '—';

                return (
                  <tr key={g.id} style={{ backgroundColor: rowBg }}>
                    <Td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                      {g.id}
                    </Td>
                    <Td
                      style={{
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: 200,
                        fontSize: 12,
                      }}
                    >
                      {fragranceLabel}
                    </Td>
                    <Td
                      style={{
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: 200,
                        fontSize: 12,
                      }}
                    >
                      {g.title || '—'}
                    </Td>
                    <Td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                      {g.bottle_volume_ml ?? '—'}
                    </Td>
                    <Td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                      {g.target_fill_ml ?? '—'} / {g.min_fill_ml ?? '—'} /{' '}
                      {g.max_fill_ml ?? '—'}
                    </Td>
                    <Td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                      {g.bottle_price_eur != null ? g.bottle_price_eur : '—'}
                    </Td>
                    <Td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                      {g.price_per_ml_eur != null ? g.price_per_ml_eur : '—'}
                    </Td>
                    <Td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                      {g.service_fee_eur != null ? g.service_fee_eur : 0}
                    </Td>
                    <Td
                      style={{
                        whiteSpace: 'nowrap',
                        fontSize: 12,
                      }}
                    >
                      {g.expires_at}
                    </Td>
                    <Td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                      <select
                        value={g.status}
                        onChange={(e) =>
                          handleStatusChange(g.id, e.target.value)
                        }
                        style={{ fontSize: 12, padding: 4 }}
                      >
                        {GROUP_STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* --- SEZIONE 5: NUOVO GRUPPO (WAVE MANUALE) --- */

function NewGroupSection() {
  const [fragrances, setFragrances] = useState([]);
  const [loadingFragrances, setLoadingFragrances] = useState(false);

  const [form, setForm] = useState({
    fragrance_id: '',
    title: '',
    bottle_volume_ml: '',
    bottle_price_eur: '',
    price_per_ml_eur: '',
    target_fill_ml: '',
    min_fill_ml: '',
    max_fill_ml: '',
    service_fee_eur: '',
    expires_at: '',
    auto_renew_enabled: false,
    auto_renew_condition: 'on_expiry',
    auto_renew_max_cycles: '',
  });

  const [decantOptions, setDecantOptions] = useState([]);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // carica fragranze attive
  useEffect(() => {
    const loadFragrances = async () => {
      setLoadingFragrances(true);
      setErrorMsg('');

      const { data, error } = await supabase
        .from(FRAGRANCES_TABLE)
        .select(
          `
          id,
          brand,
          name,
          concentration,
          bottle_volume_ml,
          retail_price_eur,
          family,
          gender,
          is_active
        `
        )
        .eq('is_active', true)
        .order('brand', { ascending: true });

      if (error) {
        console.error('Errore caricamento fragranze:', error);
        setErrorMsg('Errore nel caricamento delle fragranze.');
      } else {
        setFragrances(data || []);
      }

      setLoadingFragrances(false);
    };

    loadFragrances();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => {
      // cambio fragranza: aggiorno volume, prezzi e opzioni decant
      if (name === 'fragrance_id') {
        const selected = fragrances.find((f) => f.id === value);
        let updated = {
          ...prev,
          fragrance_id: value || '',
        };

        if (selected) {
          const base = computeBasePricing(selected);

          if (selected.bottle_volume_ml != null) {
            const vol = String(selected.bottle_volume_ml);
            updated.bottle_volume_ml = vol;
            if (!prev.target_fill_ml) {
              updated.target_fill_ml = vol;
            }
          }

          if (base) {
            updated.price_per_ml_eur = base.basePricePerMl
              .toFixed(4)
              .toString();
            updated.bottle_price_eur = base.bottlePrice.toFixed(2).toString();
          }

          const options = buildDefaultDecantOptions(selected);
          setDecantOptions(options);
        } else {
          setDecantOptions([]);
        }

        return updated;
      }

      const fieldValue = type === 'checkbox' ? checked : value;

      return {
        ...prev,
        [name]: fieldValue,
      };
    });
  };

  const handleToggleOption = (index) => {
    setDecantOptions((prev) =>
      prev.map((opt, i) =>
        i === index ? { ...opt, isEnabled: !opt.isEnabled } : opt
      )
    );
  };

  const handleDecantPriceChange = (index, field, rawValue) => {
    const normalized = rawValue.replace(',', '.'); // accetta anche virgole
    const num = parseFloat(normalized);

    setDecantOptions((prev) =>
      prev.map((opt, i) => {
        if (i !== index) return opt;
        const vol = opt.volumeMl || 0;

        if (!vol || isNaN(num)) {
          return {
            ...opt,
            [field === 'price_per_ml' ? 'pricePerMlEur' : 'totalPriceEur']: 0,
          };
        }

        if (field === 'price_per_ml') {
          const pricePerMl = num;
          const totalPrice = parseFloat((pricePerMl * vol).toFixed(2));
          return {
            ...opt,
            pricePerMlEur: pricePerMl,
            totalPriceEur: totalPrice,
          };
        } else if (field === 'total_price') {
          const totalPrice = num;
          const pricePerMl = parseFloat((totalPrice / vol).toFixed(4));
          return {
            ...opt,
            totalPriceEur: totalPrice,
            pricePerMlEur: pricePerMl,
          };
        }

        return opt;
      })
    );
  };

  const handleBadgeChange = (index, newBadge) => {
    setDecantOptions((prev) =>
      prev.map((opt, i) =>
        i === index ? { ...opt, badge: newBadge || null } : opt
      )
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    if (!form.fragrance_id) {
      setErrorMsg('Seleziona una fragranza.');
      setLoading(false);
      return;
    }
    if (
      !form.bottle_volume_ml ||
      !form.bottle_price_eur ||
      !form.price_per_ml_eur ||
      !form.target_fill_ml ||
      !form.expires_at
    ) {
      setErrorMsg(
        'Compila almeno volume flacone, prezzi, ml target e scadenza.'
      );
      setLoading(false);
      return;
    }

    const expiresAtISO = new Date(form.expires_at).toISOString();

    const payload = {
      fragrance_id: form.fragrance_id,
      owner_id: ADMIN_OWNER_ID, // deve esistere in profiles

      title: form.title || null,

      bottle_volume_ml: parseInt(form.bottle_volume_ml, 10),
      bottle_price_eur: parseFloat(form.bottle_price_eur),
      price_per_ml_eur: parseFloat(form.price_per_ml_eur),

      target_fill_ml: parseInt(form.target_fill_ml, 10),
      min_fill_ml: form.min_fill_ml ? parseInt(form.min_fill_ml, 10) : null,
      max_fill_ml: form.max_fill_ml ? parseInt(form.max_fill_ml, 10) : null,

      service_fee_eur: form.service_fee_eur
        ? parseFloat(form.service_fee_eur)
        : 0,

      expires_at: expiresAtISO,
      updated_at: new Date().toISOString(),
      // status: default 'draft'
      auto_renew_enabled: form.auto_renew_enabled,
      auto_renew_condition: form.auto_renew_enabled
        ? form.auto_renew_condition
        : 'on_expiry',
      auto_renew_max_cycles:
        form.auto_renew_enabled && form.auto_renew_max_cycles
          ? parseInt(form.auto_renew_max_cycles, 10)
          : null,
    };

    try {
      // 1) crea il gruppo e restituisci l'id
      const { data: groupRow, error: groupError } = await supabase
        .from(GROUPS_TABLE)
        .insert(payload)
        .select('id')
        .single();

      if (groupError) {
        console.error('Errore insert gruppo:', groupError);
        setErrorMsg(groupError.message || 'Errore nel salvataggio del gruppo.');
        setLoading(false);
        return;
      }

      const groupId = groupRow.id;

      // 2) inserisci le decant options collegate al gruppo
      const enabledOptions = decantOptions.filter((o) => o.isEnabled);
      if (enabledOptions.length > 0) {
        const decantPayload = enabledOptions.map((o, idx) => ({
          group_id: groupId,
          volume_ml: o.volumeMl,
          price_per_ml_eur: o.pricePerMlEur,
          total_price_eur: o.totalPriceEur,
          badge: o.badge || null,
          is_enabled: true,
          sort_order: o.sortOrder ?? idx + 1,
        }));

        const { error: decantError } = await supabase
          .from('group_decant_options')
          .insert(decantPayload);

        if (decantError) {
          console.error('Errore insert decant options:', decantError);
          setErrorMsg(
            'Gruppo creato ma errore nel salvataggio delle opzioni formato: ' +
              (decantError.message || '')
          );
          setLoading(false);
          return;
        }
      }

      setSuccessMsg('Gruppo e formati creati correttamente (status: draft).');
      setForm({
        fragrance_id: '',
        title: '',
        bottle_volume_ml: '',
        bottle_price_eur: '',
        price_per_ml_eur: '',
        target_fill_ml: '',
        min_fill_ml: '',
        max_fill_ml: '',
        service_fee_eur: '',
        expires_at: '',
        auto_renew_enabled: false,
        auto_renew_condition: 'on_expiry',
        auto_renew_max_cycles: '',
      });
      setDecantOptions([]);
    } catch (err) {
      console.error('Errore inatteso:', err);
      setErrorMsg('Errore inatteso nel salvataggio.');
    } finally {
      setLoading(false);
    }
  };

  const selectedFragrance = fragrances.find((f) => f.id === form.fragrance_id);
  const basePricing = selectedFragrance
    ? computeBasePricing(selectedFragrance)
    : null;

  return (
    <div style={{ maxWidth: 1100 }}>
      <SectionHeader title="Nuovo gruppo" />

      {/* Step 1: fragranza + card + formati */}
      <div
        style={{
          display: 'flex',
          gap: 16,
          alignItems: 'flex-start',
          marginBottom: 16,
        }}
      >
        <div style={{ flex: 2 }}>
          <Fieldset legend="Step 1 · Fragranza">
            {loadingFragrances ? (
              <div style={{ fontSize: 14 }}>Caricamento fragranze...</div>
            ) : (
              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  fontSize: 14,
                }}
              >
                <span style={{ marginBottom: 4 }}>Fragranza *</span>
                <select
                  name="fragrance_id"
                  value={form.fragrance_id}
                  onChange={handleChange}
                  style={{ padding: 6, border: '1px solid #ccc' }}
                >
                  <option value="">Seleziona una fragranza</option>
                  {fragrances.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.brand} – {f.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <LabelInput
              label="Titolo gruppo (frontend)"
              name="title"
              value={form.title}
              onChange={handleChange}
            />
          </Fieldset>
        </div>

        {/* CARD FRAGRANZA A DESTRA */}
        <div style={{ flex: 1 }}>
          {selectedFragrance && basePricing ? (
            <div
              style={{
                border: '1px solid #ddd',
                padding: 12,
                background: '#fafafa',
                fontSize: 12,
              }}
            >
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 'bold',
                  marginBottom: 4,
                }}
              >
                {selectedFragrance.brand} – {selectedFragrance.name}
              </div>
              <div style={{ marginBottom: 4 }}>
                {selectedFragrance.concentration || 'Concentrazione n/d'} ·{' '}
                {selectedFragrance.family || 'Famiglia n/d'} ·{' '}
                {selectedFragrance.gender || 'Genere n/d'}
              </div>
              <div style={{ marginBottom: 4 }}>
                Flacone: {selectedFragrance.bottle_volume_ml ?? '—'} ml ·
                Retail:{' '}
                {selectedFragrance.retail_price_eur != null
                  ? `${selectedFragrance.retail_price_eur} €`
                  : '—'}
              </div>
              <div style={{ marginBottom: 4 }}>
                Retail €/ml: {basePricing.retailPerMl.toFixed(2)} · Markup: +
                {BASE_MARKUP_PER_ML.toFixed(2)} €/ml
              </div>
              <div style={{ marginBottom: 4 }}>
                Prezzo base: {basePricing.basePricePerMl.toFixed(2)} €/ml →{' '}
                {basePricing.bottlePrice.toFixed(2)} € / flacone
              </div>
              <div>
                Retail normalizzato 100 ml:{' '}
                {basePricing.retailPer100Ml.toFixed(2)} € / 100 ml
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 12, color: '#666' }}>
              Seleziona una fragranza per vedere i dati di costo e pricing.
            </div>
          )}
        </div>
      </div>

      {/* Formati decant & badge */}
      <Fieldset legend="Step 1b · Formati & badge (decant options)">
        {decantOptions.length === 0 ? (
          <div style={{ fontSize: 12 }}>
            Nessun formato generato. Seleziona una fragranza con retail e volume
            compilati.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: 12,
                minWidth: '600px',
              }}
            >
              <thead>
                <tr>
                  <Th>Usa</Th>
                  <Th>Formato</Th>
                  <Th>€/ml</Th>
                  <Th>Totale (€)</Th>
                  <Th>Badge</Th>
                </tr>
              </thead>
              <tbody>
                {decantOptions.map((opt, index) => (
                  <tr key={opt.volumeMl}>
                    <Td style={{ textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={opt.isEnabled}
                        onChange={() => handleToggleOption(index)}
                      />
                    </Td>
                    <Td style={{ whiteSpace: 'nowrap' }}>{opt.volumeMl} ml</Td>
                    <Td style={{ whiteSpace: 'nowrap' }}>
                      <input
                        type="number"
                        step="0.001"
                        value={opt.pricePerMlEur}
                        onChange={(e) =>
                          handleDecantPriceChange(
                            index,
                            'price_per_ml',
                            e.target.value
                          )
                        }
                        style={{ width: 80, fontSize: 12, padding: 4 }}
                      />
                    </Td>
                    <Td style={{ whiteSpace: 'nowrap' }}>
                      <input
                        type="number"
                        step="0.01"
                        value={opt.totalPriceEur}
                        onChange={(e) =>
                          handleDecantPriceChange(
                            index,
                            'total_price',
                            e.target.value
                          )
                        }
                        style={{ width: 80, fontSize: 12, padding: 4 }}
                      />
                    </Td>
                    <Td>
                      <select
                        value={opt.badge || ''}
                        onChange={(e) =>
                          handleBadgeChange(index, e.target.value)
                        }
                        style={{ fontSize: 12, padding: 4 }}
                      >
                        <option value="">Nessuno</option>
                        <option value="entry">Prova</option>
                        <option value="best_value">Più conveniente</option>
                        <option value="popular">Consigliato</option>
                      </select>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Fieldset>

      {/* Step 2–4: parametri gruppo */}
      <form onSubmit={handleSubmit}>
        <Fieldset legend="Step 2 · Flacone & prezzi">
          <LabelInput
            label="Volume flacone (ml) *"
            name="bottle_volume_ml"
            type="number"
            value={form.bottle_volume_ml}
            onChange={handleChange}
          />
          <LabelInput
            label="Prezzo flacone intero (€) *"
            name="bottle_price_eur"
            type="number"
            value={form.bottle_price_eur}
            onChange={handleChange}
          />
          <LabelInput
            label="Prezzo al ml (€) *"
            name="price_per_ml_eur"
            type="number"
            value={form.price_per_ml_eur}
            onChange={handleChange}
          />
        </Fieldset>

        <Fieldset legend="Step 3 · Ml target">
          <LabelInput
            label="Target fill (ml da vendere) *"
            name="target_fill_ml"
            type="number"
            value={form.target_fill_ml}
            onChange={handleChange}
          />
          <LabelInput
            label="Min fill ml (soglia successo)"
            name="min_fill_ml"
            type="number"
            value={form.min_fill_ml}
            onChange={handleChange}
          />
          <LabelInput
            label="Max fill ml (limite vendibile)"
            name="max_fill_ml"
            type="number"
            value={form.max_fill_ml}
            onChange={handleChange}
          />
          <LabelInput
            label="Service fee per partecipazione (€)"
            name="service_fee_eur"
            type="number"
            value={form.service_fee_eur}
            onChange={handleChange}
          />
        </Fieldset>

        <Fieldset legend="Step 4 · Scadenza">
          <LabelInput
            label="Scadenza gruppo (data/ora) *"
            name="expires_at"
            type="datetime-local"
            value={form.expires_at}
            onChange={handleChange}
          />
        </Fieldset>

        <Fieldset legend="Step 5 · Rinnovo automatico">
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 8,
            }}
          >
            <input
              type="checkbox"
              name="auto_renew_enabled"
              checked={form.auto_renew_enabled}
              onChange={handleChange}
            />
            <span style={{ fontSize: 14 }}>
              Rinnova automaticamente il gruppo alla chiusura
            </span>
          </label>

          {form.auto_renew_enabled && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 13 }}>Condizione di rinnovo:</div>

              <label style={{ fontSize: 13 }}>
                <input
                  type="radio"
                  name="auto_renew_condition"
                  value="on_expiry"
                  checked={form.auto_renew_condition === 'on_expiry'}
                  onChange={handleChange}
                />{' '}
                Quando scade (fine finestra temporale)
              </label>

              <label style={{ fontSize: 13 }}>
                <input
                  type="radio"
                  name="auto_renew_condition"
                  value="on_full"
                  checked={form.auto_renew_condition === 'on_full'}
                  onChange={handleChange}
                />{' '}
                Quando raggiunge il target di ml venduti
              </label>

              <label style={{ fontSize: 13 }}>
                <input
                  type="radio"
                  name="auto_renew_condition"
                  value="on_expiry_or_full"
                  checked={form.auto_renew_condition === 'on_expiry_or_full'}
                  onChange={handleChange}
                />{' '}
                Alla prima tra scadenza e completamento target
              </label>

              <LabelInput
                label="Numero massimo di rinnovi (vuoto = nessun limite tecnico)"
                name="auto_renew_max_cycles"
                type="number"
                value={form.auto_renew_max_cycles}
                onChange={handleChange}
              />
            </div>
          )}
        </Fieldset>

        {errorMsg && (
          <div style={{ color: 'red', marginBottom: 8 }}>{errorMsg}</div>
        )}
        {successMsg && (
          <div style={{ color: 'green', marginBottom: 8 }}>{successMsg}</div>
        )}

        <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
          <button type="submit" disabled={loading}>
            {loading ? 'Salvataggio...' : 'Crea gruppo (draft)'}
          </button>
          <button
            type="button"
            onClick={() => {
              setForm({
                fragrance_id: '',
                title: '',
                bottle_volume_ml: '',
                bottle_price_eur: '',
                price_per_ml_eur: '',
                target_fill_ml: '',
                min_fill_ml: '',
                max_fill_ml: '',
                service_fee_eur: '',
                expires_at: '',
              });
              setDecantOptions([]);
            }}
          >
            Svuota form
          </button>
        </div>
      </form>
    </div>
  );
}

/* --- SEZIONE 6: ORDINI & SPEDIZIONI --- */

function OrdersSection() {
  return (
    <div>
      <SectionHeader title="Ordini & Spedizioni" />

      {/* Filtri base */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
          padding: 12,
          border: '1px solid #eee',
        }}
      >
        <select>
          <option>Stato ordine</option>
          <option>Da verificare</option>
          <option>In attesa chiusura gruppo</option>
          <option>Da preparare</option>
          <option>Spediti</option>
          <option>Consegnati</option>
        </select>

        <input placeholder="Cerca per cliente" />
        <input placeholder="Cerca per ID ordine" />
        <input placeholder="Cerca per gruppo" />
      </div>

      {/* Tabella ordini */}
      <table
        style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}
      >
        <thead>
          <tr>
            <Th>ID Ordine</Th>
            <Th>Cliente</Th>
            <Th>Gruppo / Fragranza</Th>
            <Th>Ml</Th>
            <Th>Totale (€)</Th>
            <Th>Stato pagamento</Th>
            <Th>Stato ordine</Th>
            <Th>Azioni</Th>
          </tr>
        </thead>
        <tbody>
          {/* TODO: ordini reali */}
          <tr>
            <Td colSpan={8} style={{ textAlign: 'center', padding: 20 }}>
              Nessun ordine trovato (integra con i dati reali).
            </Td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/* --- COMPONENTI DI SUPPORTO --- */

function SectionHeader({ title, actionLabel, onAction }) {
  return (
    <div
      style={{
        marginBottom: 16,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <h2 style={{ margin: 0, fontSize: 18 }}>{title}</h2>
      {actionLabel && (
        <button type="button" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function KpiCard({ label, value }) {
  return (
    <div
      style={{
        flex: 1,
        border: '1px solid #eee',
        padding: 12,
        boxSizing: 'border-box',
      }}
    >
      <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>
        {label}
      </div>
      <div style={{ fontSize: 22, fontWeight: 'bold' }}>{value}</div>
    </div>
  );
}

function Th({ children }) {
  return (
    <th
      style={{
        borderBottom: '1px solid #ddd',
        textAlign: 'left',
        padding: '8px 6px',
        fontWeight: 'bold',
      }}
    >
      {children}
    </th>
  );
}

function Td({ children, colSpan, style }) {
  return (
    <td
      colSpan={colSpan}
      style={{
        borderBottom: '1px solid #f0f0f0',
        padding: '8px 6px',
        ...(style || {}),
      }}
    >
      {children}
    </td>
  );
}

function Fieldset({ legend, children }) {
  return (
    <fieldset
      style={{ marginBottom: 16, padding: 12, border: '1px solid #ddd' }}
    >
      <legend style={{ padding: '0 6px', fontSize: 14 }}>{legend}</legend>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {children}
      </div>
    </fieldset>
  );
}

function LabelInput({ label, name, type = 'text', value, onChange }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', fontSize: 14 }}>
      <span style={{ marginBottom: 4 }}>{label}</span>
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        style={{ padding: 6, border: '1px solid #ccc' }}
      />
    </label>
  );
}

function LabelTextarea({ label, name, value, onChange }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', fontSize: 14 }}>
      <span style={{ marginBottom: 4 }}>{label}</span>
      <textarea
        name={name}
        rows={3}
        value={value}
        onChange={onChange}
        style={{ padding: 6, border: '1px solid #ccc', resize: 'vertical' }}
      />
    </label>
  );
}

//helper per righe catalogo fragranze//
function DetailField({ label, value, fullRow = false }) {
  return (
    <div
      style={{
        gridColumn: fullRow ? '1 / -1' : 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <span style={{ fontSize: 11, color: '#666' }}>{label}</span>
      <span style={{ fontSize: 12, wordBreak: 'break-word' }}>
        {value || '—'}
      </span>
    </div>
  );
}

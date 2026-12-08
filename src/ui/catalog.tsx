// Catálogo de gráficos del tablero: cada indicador, precio, comparación regional
// y serie analítica se describe una sola vez aquí. Lo usan la Biblioteca de
// gráficos (galería con búsqueda) y el visor que se abre desde cualquier pestaña.

import type { ReactNode } from 'react';
import type { Kpi, Mercados, ExternoData, RegionData, AnalisisData, SeriePunto, Periodicidad } from '../types';
import { polarityOf, deltaTone, type Polarity } from '../tone';
import { HISTORY } from '../data/series';
import { BLOQUEOS_HISTORICO, PARO_TRANSPORTE } from '../data/bloqueosHistorico';
import { PAIS } from '../pais';
import { nf, MESES, parseISO } from './format';
import { RankBars, type Bar, type Serie } from './charts';

export type Cat =
  | 'Cambiario'
  | 'Precios'
  | 'Reservas'
  | 'Actividad y social'
  | 'Fiscal y deuda'
  | 'Sector externo'
  | 'Commodities'
  | 'Mercados'
  | 'Región'
  | 'Conflictividad'
  | 'Proyecciones';

export const CATS: Cat[] = [
  'Cambiario', 'Precios', 'Reservas', 'Actividad y social', 'Fiscal y deuda', 'Sector externo',
  'Commodities', 'Mercados', 'Región', 'Conflictividad', 'Proyecciones',
];

export type Tono = 'up' | 'dn' | '';

export interface ChartDef {
  id: string;
  title: string;
  cat: Cat;
  /** Texto de búsqueda (título, categoría, fuente, definición, sinónimos). */
  kw: string;
  unit?: string;
  fmt: (v: number) => string;
  per?: Periodicidad;
  pol: Polarity;
  serie?: {
    series: Serie[];
    asBars?: boolean;
    shade?: { from: string; to?: string; label?: string };
    refs?: { v: number; label: string }[];
    zero?: boolean;
    yDomain?: [number, number];
    yTickFmt?: (v: number) => string;
    endLabels?: boolean;
  };
  anual?: { data: Bar[]; nota?: string; signPol?: 'up' | 'down' };
  custom?: (compact: boolean) => ReactNode;
  value?: string;
  date?: string;
  delta?: { txt: string; tone: Tono };
  source: string;
  def?: string;
  lectura?: string;
}

export const toneOf = (id: string, delta: number): Tono => {
  const t = deltaTone(polarityOf(id), delta);
  return t === 'pos' ? 'up' : t === 'neg' ? 'dn' : '';
};

const CAT_KPI: Record<string, Cat> = {
  usdbob_oficial: 'Cambiario', usdbob_paralelo: 'Cambiario', brecha: 'Cambiario',
  ipc: 'Precios', ipc_mensual: 'Precios',
  rin: 'Reservas', cobertura_importaciones: 'Reservas',
  pib: 'Actividad y social', gas: 'Actividad y social', salario_minimo: 'Actividad y social', desempleo: 'Actividad y social', pobreza: 'Actividad y social',
  fiscal: 'Fiscal y deuda', deuda_externa: 'Fiscal y deuda', deuda_publica: 'Fiscal y deuda',
  exportaciones: 'Sector externo', balanza_saldo: 'Sector externo', cuenta_corriente: 'Sector externo',
  embi: 'Mercados',
};

/** Sinónimos para que la búsqueda encuentre lo que la gente escribe. */
const SIN: Record<string, string> = {
  usdbob_oficial: 'dólar tipo de cambio tco oficial bcb bolivianos devaluación',
  usdbob_paralelo: 'dólar blue paralelo p2p binance usdt informal',
  brecha: 'brecha cambiaria premio spread paralelo oficial',
  ipc: 'inflación precios ipc interanual costo de vida',
  ipc_mensual: 'inflación mensual precios ipc',
  rin: 'reservas internacionales rin oro divisas bcb',
  cobertura_importaciones: 'cobertura meses importaciones reservas',
  pib: 'pib crecimiento actividad recesión economía producto',
  gas: 'gas producción hidrocarburos ypfb',
  salario_minimo: 'salario mínimo sueldo ingreso',
  fiscal: 'déficit fiscal resultado spnf gasto',
  deuda_externa: 'deuda externa pública',
  deuda_publica: 'deuda pública total interna',
  exportaciones: 'exportaciones ventas externas minería soya',
  balanza_saldo: 'balanza comercial saldo superávit déficit importaciones',
  cuenta_corriente: 'cuenta corriente balanza de pagos',
  embi: 'riesgo país embi spread jp morgan',
  desempleo: 'desempleo paro empleo trabajo',
  pobreza: 'pobreza social ingreso',
};

const noAcc = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const matches = (d: ChartDef, q: string) => {
  const terms = noAcc(q).split(/\s+/).filter(Boolean);
  const hay = noAcc(`${d.title} ${d.cat} ${d.kw} ${d.source} ${d.def ?? ''}`);
  return terms.every((t) => hay.includes(t));
};

const mesCorto = (f: string) => {
  const d = parseISO(f);
  return `${MESES[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`;
};
export const asBarsFromSerie = (pts: SeriePunto[]): Bar[] => pts.map((p, i) => ({ label: mesCorto(p.f), v: p.v, hi: i === pts.length - 1 }));

// Escala de calificación (S&P/Fitch) para graficar la historia como escalones.
const ESCALA = ['D', 'C', 'CC', 'CCC-', 'CCC', 'CCC+', 'B-', 'B', 'B+', 'BB-', 'BB', 'BB+', 'BBB-', 'BBB', 'BBB+', 'A-', 'A', 'A+', 'AA-', 'AA', 'AA+', 'AAA'];
const MOODYS = ['', 'C', 'Ca', 'Caa3', 'Caa2', 'Caa1', 'B3', 'B2', 'B1', 'Ba3', 'Ba2', 'Ba1', 'Baa3', 'Baa2', 'Baa1', 'A3', 'A2', 'A1', 'Aa3', 'Aa2', 'Aa1', 'Aaa'];
function notch(r: string | null | undefined): number | null {
  if (!r) return null;
  const s = r.replace('−', '-').trim();
  const i = ESCALA.indexOf(s);
  if (i >= 0) return i;
  const j = MOODYS.indexOf(s);
  return j > 0 ? j : null;
}
export const notchLabel = (v: number) => ESCALA[Math.round(v)]?.replace('-', '−') ?? '';

const mediana = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export interface CatalogInput {
  kpis: Kpi[];
  mercados: Mercados;
  externo: ExternoData;
  region: RegionData;
  analisis: AnalisisData;
  hoyISO: string;
}

export function buildCatalog({ kpis, mercados, externo, region, analisis, hoyISO }: CatalogInput): ChartDef[] {
  const out: ChartDef[] = [];
  const by = Object.fromEntries(kpis.map((k) => [k.id, k])) as Record<string, Kpi>;
  const lect = analisis.kpiLecturas ?? {};

  // Combinado: oficial vs paralelo (el gráfico más mirado del tablero)
  const of = by['usdbob_oficial'];
  const pa = by['usdbob_paralelo'];
  if (of?.history?.length && pa?.history?.length) {
    out.push({
      id: 'tc_oficial_paralelo',
      title: 'Dólar oficial y paralelo',
      cat: 'Cambiario',
      kw: 'tipo de cambio tco paralelo p2p dólar comparación unificación',
      unit: 'Bs',
      fmt: (v) => nf(v, 2),
      per: 'diaria',
      pol: 'none',
      serie: {
        series: [
          { id: 'of', label: 'Oficial (TCO)', data: of.history.filter((p) => p.f >= '2025-01-01'), color: 'var(--fg)' },
          { id: 'pa', label: 'Paralelo (P2P)', data: pa.history.filter((p) => p.f >= '2025-01-01'), color: 'var(--up)', width: 1.4 },
        ],
        refs: [{ v: 6.96, label: 'fijo 6,96' }],
        endLabels: true,
      },
      value: `${nf(of.value, 2)} · ${nf(pa.value, 2)}`,
      date: of.asof,
      source: 'BCB · TCO · Binance P2P',
      def: 'Tipo de cambio oficial (TCO del BCB) y cotización paralela de venta en Binance P2P, Bs por dólar.',
      lectura: analisis.lecturas?.cambiario,
    });
  }

  for (const k of kpis) {
    const cat = CAT_KPI[k.id];
    if (!cat) continue;
    // exportaciones: la serie mensual es acumulada en el año (diente de sierra); se grafica la anual
    const hist = k.id === 'exportaciones' ? [] : k.history ?? [];
    const anual = (k.historico ?? []).map((h) => ({ label: h.periodo, v: h.valor, proj: h.periodo.includes('*') }));
    const pol = polarityOf(k.id);
    // sin serie fechada ni serie anual no hay gráfico que mostrar
    if (hist.length < 2 && anual.length < 3) continue;
    const neg = anual.some((b) => b.v < 0) || hist.some((p) => p.v < 0);
    out.push({
      id: k.id,
      title: k.label,
      cat,
      kw: `${k.id} ${SIN[k.id] ?? ''}`,
      unit: k.unit,
      fmt: k.fmt,
      per: k.periodicidad,
      pol,
      serie: hist.length >= 2 ? {
        series: [{ id: k.id, label: k.label, data: k.id === 'usdbob_oficial' || k.id === 'usdbob_paralelo' || k.id === 'brecha' ? hist.filter((p) => p.f >= '2024-06-01') : hist }],
        asBars: k.id === 'balanza_saldo' || k.id === 'ipc_mensual',
        zero: neg,
        refs: k.id === 'usdbob_oficial' ? [{ v: 6.96, label: 'fijo 6,96' }] : undefined,
      } : undefined,
      anual: anual.length >= 3 ? { data: anual, nota: k.historicoNota, signPol: neg && pol !== 'none' ? (pol as 'up' | 'down') : undefined } : undefined,
      value: `${k.fmt(k.value)}${k.unit ? ' ' + k.unit : ''}`,
      date: k.asof,
      delta: { txt: k.deltaLabel, tone: toneOf(k.id, k.delta) },
      source: k.source,
      def: k.def,
      lectura: lect[k.id],
    });
  }

  // Composición de la RIN
  const rz = mercados.reservas;
  out.push({
    id: 'rin_composicion',
    title: 'Composición de las reservas',
    cat: 'Reservas',
    kw: 'rin reservas oro divisas deg composición',
    unit: '%',
    fmt: (v) => nf(v, 0),
    pol: 'none',
    custom: (compact) => <Composicion parts={[{ l: 'Oro', v: rz.oro }, { l: 'Divisas', v: rz.divisas }, { l: 'DEG y FMI', v: rz.deg }]} compact={compact} />,
    value: `oro ${nf(rz.oro, 0)}%`,
    date: by['rin']?.asof,
    source: 'BCB · RIN',
    def: 'Participación del oro, las divisas y los DEG en las reservas internacionales netas.',
  });

  // Commodities
  for (const c of externo.commodities) {
    const h = c.history?.length ? c.history : HISTORY[c.id] ?? [];
    if (h.length < 2) continue;
    const d = c.value >= 1000 ? 0 : c.value >= 100 ? 1 : 2;
    out.push({
      id: `com_${c.id}`,
      title: c.label,
      cat: 'Commodities',
      kw: `commodity precio exportación ${c.id} ${c.label} materias primas minería`,
      unit: c.unit,
      fmt: (v) => nf(v, d),
      per: c.history?.length ? 'diaria' : 'mensual',
      pol: c.polarity,
      serie: { series: [{ id: c.id, label: c.label, data: h }] },
      value: `${nf(c.value, d)} ${c.unit}`,
      date: c.asof,
      delta: c.chgMensual != null ? { txt: `${c.chgMensual > 0 ? '+' : ''}${nf(c.chgMensual, 1)}% mes`, tone: c.polarity === 'none' || c.chgMensual === 0 ? '' : (c.chgMensual > 0) === (c.polarity === 'up') ? 'up' : 'dn' } : undefined,
      source: c.source,
      def: c.nota ? `Referencia internacional (${c.nota}).` : 'Precio internacional de referencia de una exportación boliviana.',
    });
  }

  // Exportaciones de gas, servicio de deuda
  const sv = externo.servicio;
  out.push({
    id: 'servicio_deuda',
    title: 'Servicio de la deuda externa',
    cat: 'Fiscal y deuda',
    kw: 'servicio deuda externa pagos amortización intereses vencimientos',
    unit: 'M USD',
    fmt: (v) => nf(v, 0),
    pol: 'down',
    anual: { data: [{ label: '2026', v: sv.y2026 ?? 0 }, { label: '2027', v: sv.y2027 ?? 0, hi: true }, { label: '2028', v: sv.y2028 ?? 0 }] },
    value: `${nf(sv.y2027 ?? 0, 0)} M USD en 2027`,
    date: 'proyección BCB',
    source: sv.source,
    def: 'Amortizaciones más intereses de la deuda externa pública programados por año.',
  });

  // Mercados: EMBI ya viene como KPI; bonos y calificaciones
  const b28 = HISTORY['BOL28'] ?? [];
  const b31 = HISTORY['BOL31'] ?? [];
  if (b28.length >= 2) {
    out.push({
      id: 'bonos',
      title: 'Precio de los bonos soberanos',
      cat: 'Mercados',
      kw: 'bonos soberanos bol28 bol31 precio eurobonos deuda mercado',
      unit: 'USD por 100',
      fmt: (v) => nf(v, 1),
      per: 'mensual',
      pol: 'up',
      serie: { series: [{ id: 'b28', label: 'BOL 2028', data: b28 }, ...(b31.length >= 2 ? [{ id: 'b31', label: 'BOL 2031', data: b31, color: 'var(--up)' }] : [])] },
      value: mercados.bonos.map((b) => nf(b.price, 1)).join(' · '),
      date: b28[b28.length - 1]?.f.split('-').reverse().slice(0, 2).join('/'),
      source: 'Cotizaciones públicas (último dato verificado)',
      def: 'Precio de los bonos soberanos 2028 (4,50%) y 2031 (9,45%), por cada USD 100 de valor nominal.',
    });
  }
  const rh = mercados.ratingsHistoria ?? [];
  if (rh.length) {
    const mk = (key: 'sp' | 'moodys' | 'fitch') =>
      rh.map((r) => ({ f: r.anio.includes('*') ? hoyISO : `${r.anio}-12-31`, v: notch(r[key]) })).filter((p): p is SeriePunto => p.v != null);
    out.push({
      id: 'calificaciones',
      title: 'Calificación soberana',
      cat: 'Mercados',
      kw: 'calificación rating soberano s&p moodys fitch crédito',
      fmt: notchLabel,
      per: 'anual',
      pol: 'up',
      serie: {
        series: [
          { id: 'sp', label: 'S&P', data: mk('sp'), step: true },
          { id: 'moodys', label: 'Moody’s (equiv.)', data: mk('moodys'), step: true, color: 'var(--up)', width: 1.4 },
          { id: 'fitch', label: 'Fitch', data: mk('fitch'), step: true, color: 'var(--fg-3)', dash: true, width: 1.4 },
        ],
        yDomain: [1, 11],
        yTickFmt: notchLabel,
      },
      value: mercados.ratings.map((r) => r.rating).join(' · '),
      date: 'fin de año',
      source: 'S&P · Moody’s · Fitch',
      def: 'Calificación vigente al cierre de cada año. Moody’s se lleva a la escala de S&P/Fitch (Caa1 = CCC+).',
    });
  }

  // Región (FMI WEO): una comparación por indicador
  for (const ind of region.indicadores) {
    const datos = region.datos[ind.id] ?? {};
    const propio = datos[PAIS.iso] ?? [];
    if (propio.length < 3) continue;
    const anios = [...new Set(Object.values(datos).flatMap((s) => s.map((p) => p.anio)))].sort();
    const med: SeriePunto[] = anios
      .map((a) => {
        const vs = Object.values(datos).map((s) => s.find((p) => p.anio === a)?.valor).filter((v): v is number => v != null);
        return vs.length >= 5 ? { f: `${a}-12-31`, v: mediana(vs) } : null;
      })
      .filter((p): p is SeriePunto => !!p);
    const toS = (pts: { anio: number; valor: number }[]) => pts.map((p) => ({ f: `${p.anio}-12-31`, v: p.valor }));
    const proj0 = propio.find((p) => p.proyeccion)?.anio;
    const others = region.paises.filter((p) => p.iso !== PAIS.iso && p.iso !== PAIS.hermano.iso);
    const last = propio.filter((p) => !p.proyeccion).slice(-1)[0] ?? propio[propio.length - 1];
    out.push({
      id: `reg_${ind.id}`,
      title: `${ind.label} · región`,
      cat: 'Región',
      kw: `región sudamérica comparación países fmi weo ${ind.label} ${region.paises.map((p) => p.nombre).join(' ')}`,
      unit: ind.unidad,
      fmt: (v) => nf(v, 1),
      per: 'anual',
      pol: ind.polaridad,
      serie: {
        series: [
          ...others.map((o) => ({ id: o.iso, label: o.nombre, data: toS(datos[o.iso] ?? []), faint: true })),
          { id: 'med', label: 'Mediana', data: med, color: 'var(--fg-3)', dash: true, width: 1.3 },
          { id: PAIS.hermano.iso, label: PAIS.hermano.nombre, data: toS(datos[PAIS.hermano.iso] ?? []), color: 'var(--up)', width: 1.4 },
          { id: PAIS.iso, label: PAIS.nombre, data: toS(propio), color: 'var(--fg)', width: 2 },
        ],
        shade: proj0 ? { from: `${proj0 - 1}-12-31`, label: 'proyección FMI' } : undefined,
        zero: true,
      },
      value: `${nf(last.valor, 1)} ${ind.unidad}`,
      date: String(last.anio),
      source: region.vintage ?? 'FMI · WEO',
      def: `${ind.label} de ${PAIS.nombre} frente a ${PAIS.hermano.nombre} y la mediana de ${region.paises.length} países (gris: el resto).`,
    });
  }

  // Conflictividad: serie diaria de puntos de bloqueo (ABC)
  const bh = BLOQUEOS_HISTORICO;
  if (bh.length) {
    const pick = (k: 'total' | 'cochabamba' | 'lapaz' | 'santacruz') => bh.map((d) => ({ f: d.f, v: d[k] }));
    out.push({
      id: 'bloqueos_diarios',
      title: 'Puntos de bloqueo por día',
      cat: 'Conflictividad',
      kw: 'bloqueos conflictos abc carreteras protestas cochabamba la paz santa cruz',
      unit: 'puntos',
      fmt: (v) => nf(v, 0),
      per: 'diaria',
      pol: 'down',
      serie: {
        series: [
          { id: 'cb', label: 'Cochabamba', data: pick('cochabamba'), color: 'var(--fg-3)', width: 1.1, faint: true },
          { id: 'lp', label: 'La Paz', data: pick('lapaz'), color: 'var(--fg-3)', width: 1.1, dash: true, faint: true },
          { id: 'tot', label: 'Total', data: pick('total'), color: 'var(--dn)', width: 2 },
          { id: 'paro', label: 'Paro del transporte (nov–dic)', data: PARO_TRANSPORTE.map((p) => ({ f: p.f, v: p.total })), color: 'var(--dn)', width: 2 },
        ],
      },
      value: `pico ${nf(Math.max(...bh.map((d) => d.total)), 0)}`,
      date: 'abr–jun y nov–dic 2026',
      source: 'ABC · transitabilidad RVF (vía prensa)',
      def: 'Puntos de bloqueo en la Red Vial Fundamental reportados por la ABC; los días sin reporte se interpolan.',
    });
  }

  // Proyecciones (consenso)
  const pr = analisis.proyecciones ?? [];
  const pib26 = pr.filter((p) => p.pib2026 != null);
  if (pib26.length >= 2) {
    out.push({
      id: 'proy_pib',
      title: 'Proyecciones del PIB 2026 y 2027',
      cat: 'Proyecciones',
      kw: 'proyecciones pronóstico pib crecimiento fmi banco mundial cepal bcb consenso',
      unit: '%',
      fmt: (v) => nf(v, 1),
      pol: 'up',
      custom: (compact) => (
        <RankBars
          compact={compact}
          rows={pr.filter((p) => p.pib2026 != null).map((p) => ({ label: p.fuente.replace(' - WEO', '').replace(' · WEO', ''), v: p.pib2026 as number, mark: p.fuente.startsWith('FMI') ? 'self' : undefined }))}
          fmt={(v) => nf(v, 1)}
        />
      ),
      value: `${nf(Math.min(...pib26.map((p) => p.pib2026 as number)), 1)} a ${nf(Math.max(...pib26.map((p) => p.pib2026 as number)), 1)}%`,
      date: analisis.asof,
      source: pr.map((p) => p.fuente).join(' · '),
      def: 'Crecimiento real proyectado para 2026 por cada fuente (la del FMI en tinta).',
    });
  }
  const ipc26 = pr.filter((p) => p.ipc2026 != null || p.ipc2027 != null);
  if (ipc26.length >= 2) {
    out.push({
      id: 'proy_ipc',
      title: 'Proyecciones de inflación',
      cat: 'Proyecciones',
      kw: 'proyecciones inflación ipc pronóstico 2026 2027',
      unit: '%',
      fmt: (v) => nf(v, 1),
      pol: 'down',
      custom: (compact) => (
        <RankBars compact={compact} rows={ipc26.map((p) => ({ label: `${p.fuente.replace(' - WEO', '')} ${p.ipc2026 != null ? '26' : '27'}`, v: (p.ipc2026 ?? p.ipc2027) as number }))} fmt={(v) => nf(v, 1)} />
      ),
      value: ipc26.map((p) => nf((p.ipc2026 ?? p.ipc2027) as number, 1)).join(' · ') + ' %',
      date: analisis.asof,
      source: ipc26.map((p) => p.fuente).join(' · '),
      def: 'Inflación proyectada por fuente (fin de 2026; si no hay, 2027).',
    });
  }
  const esc = analisis.escenarios ?? [];
  if (esc.length) {
    out.push({
      id: 'escenarios',
      title: 'Escenarios 2027',
      cat: 'Proyecciones',
      kw: 'escenarios probabilidad riesgo base optimista 2027',
      unit: '%',
      fmt: (v) => `${nf(v, 0)}%`,
      pol: 'none',
      custom: (compact) => <RankBars compact={compact} rows={esc.map((e) => ({ label: e.nombre, v: e.probabilidad, mark: e.id === 'base' ? 'self' : e.id === 'optimista' ? 'peer' : undefined }))} fmt={(v) => `${nf(v, 0)}%`} />,
      value: esc.map((e) => `${e.probabilidad}%`).join(' · '),
      date: analisis.asof,
      source: 'Lectura del tablero',
      def: 'Probabilidad subjetiva de cada escenario para 2027.',
    });
  }

  return out;
}

/** Barra apilada simple: participación de cada parte. */
export function Composicion({ parts, compact }: { parts: { l: string; v: number }[]; compact?: boolean }) {
  const tot = parts.reduce((a, p) => a + p.v, 0) || 1;
  const colors = ['var(--fg)', 'var(--up)', 'var(--axis)'];
  return (
    <div className="fill" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: compact ? 8 : 14 }}>
      <div style={{ display: 'flex', height: compact ? 14 : 22, borderRadius: 4, overflow: 'hidden' }}>
        {parts.map((p, i) => (
          <span key={p.l} style={{ width: `${(p.v / tot) * 100}%`, background: colors[i % 3] }} title={`${p.l} ${p.v}%`} />
        ))}
      </div>
      <div className="key" style={{ fontSize: compact ? 11 : 13 }}>
        {parts.map((p, i) => (
          <span key={p.l}>
            <i className="b" style={{ background: colors[i % 3] }} />
            {p.l} <b style={{ color: 'var(--fg)', fontWeight: 600 }}>{nf(p.v, 0)}%</b>
          </span>
        ))}
      </div>
    </div>
  );
}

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
import type { Bar, Serie } from './charts';
import { DotScale } from '../viz/DotScale';
import { HeatGrid } from '../viz/HeatGrid';
import { Scatter } from '../viz/Scatter';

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
  | 'Análisis';

export const CATS: Cat[] = [
  'Cambiario', 'Precios', 'Reservas', 'Actividad y social', 'Fiscal y deuda', 'Sector externo',
  'Commodities', 'Mercados', 'Región', 'Conflictividad', 'Análisis',
];

export type Tono = 'up' | 'dn' | '';

export const FORMAS = ['Línea', 'Barras', 'Escala', 'Dispersión', 'Calor', 'Composición'] as const;
export type Forma = (typeof FORMAS)[number];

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
  anual?: { data: Bar[]; nota?: string; signPol?: 'up' | 'down'; refs?: { v: number; label: string }[] };
  /** Gráfico propio (escala, dispersión, calor, composición). */
  custom?: () => ReactNode;
  forma: Forma;
  value?: string;
  date?: string;
  delta?: { txt: string; tone: Tono };
  source: string;
  def?: string;
  lectura?: string;
  /** Fecha del texto de `lectura` (el dato puede ser posterior). */
  lecturaFecha?: string;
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

/** El oficial estuvo fijo en 6,96 desde nov-2011 hasta el 26-jun-2026: se completa hacia atrás hasta `desde`. */
export function oficialLargo(h: SeriePunto[], desde: string): SeriePunto[] {
  return h.length && h[0].f > desde && h[0].v === 6.96 ? [{ f: desde, v: 6.96 }, ...h] : h;
}

const mesCorto = (f: string) => {
  const d = parseISO(f);
  return `${MESES[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`;
};
export const asBarsFromSerie = (pts: SeriePunto[]): Bar[] => pts.map((p) => ({ label: mesCorto(p.f), v: p.v }));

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

/** Serie anual con los años sin dato como hueco (nunca se unen ni se interpolan). */
function anualConHuecos(h: { periodo: string; valor: number }[]): Bar[] {
  const out: Bar[] = [];
  for (const p of h) {
    const y = parseInt(p.periodo, 10);
    const prev = out.length ? parseInt(out[out.length - 1].label, 10) : y - 1;
    for (let a = prev + 1; a < y; a++) out.push({ label: String(a), v: null });
    out.push({ label: p.periodo, v: p.valor, proj: p.periodo.includes('*') });
  }
  return out;
}
/** Series nominales o fijas por política: un promedio no dice nada. */
const SIN_PROMEDIO = new Set(['usdbob_oficial', 'usdbob_paralelo', 'salario_minimo', 'exportaciones', 'embi', 'rin']);

const sgn = (v: number, d = 1) => (v > 0 ? '+' : '') + nf(v, d);
export const mediana = (xs: number[]) => {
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
      forma: 'Línea',
      cat: 'Cambiario',
      kw: 'tipo de cambio tco paralelo p2p dólar comparación unificación',
      unit: 'Bs',
      fmt: (v) => nf(v, 2),
      per: 'diaria',
      pol: 'none',
      serie: {
        series: [
          { id: 'of', label: 'Oficial', data: oficialLargo(of.history, pa.history[0].f), color: 'var(--fg)', width: 2 },
          { id: 'pa', label: 'Paralelo (P2P)', data: pa.history, color: 'var(--c2)', width: 1.6 },
        ],
      },
      value: `${nf(of.value, 2)} · ${nf(pa.value, 2)}`,
      date: of.asof,
      source: 'BCB · TCO · Binance P2P',
      def: 'Tipo de cambio oficial (TCO del BCB) y cotización paralela de venta en Binance P2P, Bs por dólar.',
      lectura: analisis.lecturas?.cambiario,
      lecturaFecha: analisis.asof,
    });
  }

  for (const k of kpis) {
    const cat = CAT_KPI[k.id];
    if (!cat) continue;
    // exportaciones: la serie mensual es acumulada en el año (diente de sierra); se grafica la anual
    const hist = k.id === 'exportaciones' ? [] : k.history ?? [];
    const anual = anualConHuecos(k.historico ?? []);
    const llenos = anual.filter((b) => b.v != null && !b.proj).map((b) => b.v as number);
    const prom = llenos.length >= 5 && !SIN_PROMEDIO.has(k.id) ? llenos.reduce((a, b) => a + b, 0) / llenos.length : null;
    const pol = polarityOf(k.id);
    // sin serie fechada ni serie anual no hay gráfico que mostrar
    if (hist.length < 2 && anual.length < 3) continue;
    const neg = anual.some((b) => (b.v ?? 0) < 0) || hist.some((p) => p.v < 0);
    // Sólo se colorea si la serie cambia de signo: cuando todo es déficit, el color no informa.
    const cruza = anual.some((b) => (b.v ?? 0) < 0) && anual.some((b) => (b.v ?? 0) > 0);
    out.push({
      id: k.id,
      title: k.label,
      forma: hist.length >= 6 && k.id !== 'balanza_saldo' && k.id !== 'ipc_mensual' ? 'Línea' : 'Barras',
      cat,
      kw: `${k.id} ${SIN[k.id] ?? ''}`,
      unit: k.unit,
      fmt: (v) => k.fmt(v).replace(/^-/, '−'),
      per: k.periodicidad,
      pol,
      serie: hist.length >= 2 ? {
        series: [{ id: k.id, label: k.label, data: hist }],
        asBars: k.id === 'balanza_saldo' || k.id === 'ipc_mensual',
        zero: neg,
        refs: k.id === 'usdbob_oficial' ? [{ v: 6.96, label: 'fijo 6,96' }] : undefined,
      } : undefined,
      anual: anual.length >= 3 ? { data: anual, nota: k.historicoNota, signPol: cruza && pol !== 'none' ? (pol as 'up' | 'down') : undefined, refs: prom != null ? [{ v: prom, label: `prom. ${nf(prom, Math.abs(prom) >= 100 ? 0 : 1)}` }] : undefined } : undefined,
      value: `${k.fmt(k.value).replace(/^-/, '−')}${k.unit ? ' ' + k.unit : ''}`,
      date: k.asof,
      delta: { txt: k.deltaLabel, tone: toneOf(k.id, k.delta) },
      source: k.source,
      def: k.def,
      lectura: lect[k.id],
      lecturaFecha: analisis.asof,
    });
  }

  // Composición de la RIN
  const rz = mercados.reservas;
  out.push({
    id: 'rin_composicion',
    title: 'Composición de las reservas',
    forma: 'Composición',
    cat: 'Reservas',
    kw: 'rin reservas oro divisas deg composición',
    unit: '%',
    fmt: (v) => nf(v, 0),
    pol: 'none',
    custom: () => <Composicion parts={[{ l: 'Oro', v: rz.oro }, { l: 'Divisas', v: rz.divisas }, { l: 'DEG y FMI', v: rz.deg }]} />,
    value: `oro ${nf(rz.oro, 0)}%`,
    date: by['rin']?.asof,
    source: 'BCB · RIN',
    def: 'Participación del oro, las divisas y los DEG en las reservas internacionales. El total y las divisas son del BCB; el oro sale por diferencia.',
  });

  // Commodities
  for (const c of externo.commodities) {
    const h = c.history?.length ? c.history : HISTORY[c.id] ?? [];
    if (h.length < 2) continue;
    const d = c.value >= 1000 ? 0 : c.value >= 100 ? 1 : 2;
    out.push({
      id: `com_${c.id}`,
      title: c.label,
      forma: 'Línea',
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
    forma: 'Barras',
    cat: 'Fiscal y deuda',
    kw: 'servicio deuda externa pagos amortización intereses vencimientos',
    unit: 'M USD',
    fmt: (v) => nf(v, 0),
    pol: 'down',
    anual: { data: [{ label: '2026', v: sv.y2026 ?? 0 }, { label: '2027', v: sv.y2027 ?? 0 }, { label: '2028', v: sv.y2028 ?? 0 }] },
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
      forma: 'Línea',
      cat: 'Mercados',
      kw: 'bonos soberanos bol28 bol31 precio eurobonos deuda mercado',
      unit: 'USD por 100',
      fmt: (v) => nf(v, 1),
      per: 'mensual',
      pol: 'up',
      serie: { series: [{ id: 'b28', label: 'BOL 2028', data: b28 }, ...(b31.length >= 2 ? [{ id: 'b31', label: 'BOL 2031', data: b31, color: 'var(--c2)' }] : [])] },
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
      forma: 'Línea',
      cat: 'Mercados',
      kw: 'calificación rating soberano s&p moodys fitch crédito',
      fmt: notchLabel,
      per: 'anual',
      pol: 'up',
      serie: {
        series: [
          { id: 'sp', label: 'S&P', data: mk('sp'), step: true },
          { id: 'moodys', label: 'Moody’s (equiv.)', data: mk('moodys'), step: true, color: 'var(--c2)', width: 1.6 },
          { id: 'fitch', label: 'Fitch', data: mk('fitch'), step: true, color: 'var(--c3)', width: 1.6 },
        ],
        yDomain: [1, 11],
        yTickFmt: notchLabel,
        endLabels: true,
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
      forma: 'Línea',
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
          { id: PAIS.hermano.iso, label: PAIS.hermano.nombre, data: toS(datos[PAIS.hermano.iso] ?? []), color: 'var(--c2)', width: 1.6 },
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
      forma: 'Línea',
      cat: 'Conflictividad',
      kw: 'bloqueos conflictos abc carreteras protestas cochabamba la paz santa cruz',
      unit: 'puntos',
      fmt: (v) => nf(v, 0),
      per: 'diaria',
      pol: 'down',
      serie: {
        series: [
          { id: 'cb', label: 'Cochabamba', data: pick('cochabamba'), color: 'var(--c2)', width: 1.4 },
          { id: 'lp', label: 'La Paz', data: pick('lapaz'), color: 'var(--c3)', width: 1.4 },
          { id: 'tot', label: 'Total', data: [...pick('total'), ...PARO_TRANSPORTE.map((p) => ({ f: p.f, v: p.total }))], color: 'var(--fg)', width: 2, corte: 40 },
        ],
      },
      value: `pico ${nf(Math.max(...bh.map((d) => d.total)), 0)}`,
      date: 'abr–jun y nov–dic 2026',
      source: 'ABC · transitabilidad RVF (vía prensa)',
      def: 'Puntos de bloqueo en la Red Vial Fundamental reportados por la ABC; los días sin reporte de abril–junio se interpolan. El segundo tramo es el paro del transporte: del 30-nov al 13-dic, solo los días con conteo publicado.',
    });
  }

  // Región: posición fiscal y panorama de todos los indicadores
  const val = (ind: string, iso: string, a: number) => region.datos[ind]?.[iso]?.find((p) => p.anio === a)?.valor ?? null;
  const anioR = Math.max(0, ...(region.datos.NGDP_RPCH?.[PAIS.iso] ?? []).filter((p) => p.anio <= 2026).map((p) => p.anio));
  if (anioR && region.datos.GGXCNL_NGDP && region.datos.GGXWDG_NGDP) {
    const pts = region.paises.flatMap((p) => {
      const x = val('GGXCNL_NGDP', p.iso, anioR);
      const y = val('GGXWDG_NGDP', p.iso, anioR);
      return x != null && y != null ? [{ id: p.iso, label: p.nombre, x, y, strong: p.iso === PAIS.iso }] : [];
    });
    out.push({
      id: 'region_fiscal', title: 'Déficit y deuda en la región', cat: 'Región', forma: 'Dispersión',
      kw: 'déficit fiscal deuda pública comparación países sudamérica dispersión', unit: '% PIB', fmt: (v) => nf(v, 1), pol: 'none',
      custom: () => (
        <Scatter points={pts} xLabel="resultado fiscal, % PIB" yLabel="deuda, % PIB" xFmt={(v) => sgn(v)} yFmt={(v) => `${nf(v, 1)}%`}
          xRef={mediana(pts.map((p) => p.x))} yRef={mediana(pts.map((p) => p.y))}
          corners={['más deuda y déficit', 'más deuda, menos déficit', 'menos deuda, más déficit', 'más holgura']} />
      ),
      date: `${anioR} (proy.)`, source: region.vintage ?? 'FMI · WEO',
      def: 'Resultado fiscal y deuda bruta del gobierno, % del PIB. Las cruces marcan la mediana de los nueve países.',
    });
    out.push({
      id: 'region_panorama', title: 'Panorama regional', cat: 'Región', forma: 'Calor',
      kw: 'panorama comparación países sudamérica mapa de calor', fmt: (v) => nf(v, 1), pol: 'none',
      custom: () => <RegionPanorama data={region} anio={anioR} />,
      date: `${anioR} (proy.)`, source: region.vintage ?? 'FMI · WEO',
      def: 'Color según la distancia a la mediana de los nueve países: azul favorable, naranja desfavorable.',
    });
  }

  // Hoy frente a su historia: desvíos del promedio 2015–2025
  const sig = kpis.flatMap((k) => {
    const h = (k.historico ?? []).filter((p) => !p.periodo.includes('*'));
    const hoy = k.historico?.[k.historico.length - 1];
    if (h.length < 6 || !hoy || ['usdbob_oficial', 'usdbob_paralelo', 'salario_minimo', 'exportaciones', 'balanza_saldo'].includes(k.id)) return [];
    const vs = h.map((p) => p.valor);
    const m = vs.reduce((a, b) => a + b, 0) / vs.length;
    const sd = Math.sqrt(vs.reduce((a, b) => a + (b - m) ** 2, 0) / vs.length);
    return sd > 0 ? [{ k, hoy, z: (hoy.valor - m) / sd, m, desde: h[0].periodo }] : [];
  });
  if (sig.length >= 4) {
    out.push({
      id: 'hoy_vs_historia', title: 'Hoy frente a su historia', cat: 'Análisis', forma: 'Escala',
      kw: 'desvíos estándar histórico comparación promedio', unit: 'σ', fmt: (v) => sgn(v), pol: 'none',
      custom: () => (
        <DotScale domain={[-3, 3]} ticks={[-2, -1, 0, 1, 2]} fmt={(v) => sgn(v, 0)} band={{ from: -1, to: 1 }} cuts={[{ value: 0 }]}
          rows={[...sig].sort((a, b) => b.z - a.z).map(({ k, hoy, z, m, desde }) => {
            const pol = polarityOf(k.id);
            return {
              label: k.label, value: Math.max(-3, Math.min(3, z)), display: `${sgn(z)} σ`,
              tone: Math.abs(z) < 1 || pol === 'none' ? ('ink' as const) : (pol === 'up') === z > 0 ? ('up' as const) : ('dn' as const),
              note: `${hoy.periodo}: ${k.fmt(hoy.valor)}${k.unit ? ' ' + k.unit : ''} · promedio ${nf(m, 1)} desde ${desde}`,
            };
          })} />
      ),
      date: analisis.asof, source: 'Cálculo del tablero con las series anuales',
      def: 'Distancia del último dato al promedio 2015–2025 de cada serie, en desvíos estándar. Más allá de ±1 es inusual.',
    });
  }

  out.push({
    id: 'semaforo', title: 'Semáforo macro', cat: 'Análisis', forma: 'Escala',
    kw: 'semáforo diagnóstico puntaje dimensiones', fmt: (v) => nf(v, 0), pol: 'none',
    custom: () => (
      <DotScale domain={[1, 5]} fmt={(v) => String(v)} ticks={[1, 2, 3, 4, 5]}
        rows={analisis.semaforo.map((s) => ({ label: s.dimension, value: s.score, display: `${s.score}/5 ${s.tendencia === 'mejora' ? '↑' : s.tendencia === 'empeora' ? '↓' : '→'}`, tone: s.estado === 'pos' ? ('up' as const) : s.estado === 'neg' ? ('dn' as const) : ('ink' as const), note: s.ancla }))} />
    ),
    date: analisis.asof, source: 'Lectura del tablero', def: 'Puntaje de 1 (frágil) a 5 (sólido) por dimensión; la flecha es la tendencia.',
  });

  // Proyecciones: el punto es 2026 y el anillo hueco, 2027
  const pr = analisis.proyecciones ?? [];
  const proy = (id: string, title: string, kw: string, a: 'pib2026' | 'ipc2026', b: 'pib2027' | 'ipc2027', def: string) => {
    const filas = pr.filter((p) => p[a] != null || p[b] != null);
    const vs = filas.flatMap((p) => [p[a], p[b]]).filter((v): v is number => v != null);
    if (filas.length < 2) return;
    const [lo, hi] = [Math.min(0, ...vs), Math.max(0, ...vs)];
    const m = (hi - lo) * 0.08;
    const v26 = filas.map((p) => p[a]).filter((v): v is number => v != null);
    out.push({
      id, title, cat: 'Análisis', forma: 'Escala', kw, unit: '%', fmt: (v) => nf(v, 1), pol: a === 'pib2026' ? 'up' : 'down',
      custom: () => (
        <DotScale domain={[lo < 0 ? lo - m : 0, hi + m]} fmt={(v) => `${nf(v, 1)}%`} cuts={lo < 0 ? [{ value: 0 }] : []}
          rows={filas.map((p) => ({ label: p.fuente, value: p[a], ref: p[b], refLabel: '2027', tone: a === 'pib2026' && (p[a] ?? 0) < 0 ? ('dn' as const) : ('ink' as const), note: p.fecha }))} />
      ),
      value: v26.length ? `${nf(Math.min(...v26), 1)} a ${nf(Math.max(...v26), 1)}%` : undefined,
      date: analisis.asof, source: filas.map((p) => p.fuente).join(' · '), def,
    });
  };
  proy('proy_pib', 'PIB 2026 y 2027 según cada fuente', 'proyecciones pronóstico pib crecimiento fmi banco mundial cepal bcb consenso', 'pib2026', 'pib2027', 'Crecimiento real proyectado: el punto es 2026 y el anillo hueco, 2027.');
  proy('proy_ipc', 'Inflación 2026 y 2027 según cada fuente', 'proyecciones inflación ipc pronóstico', 'ipc2026', 'ipc2027', 'Inflación proyectada a fin de año: el punto es 2026 y el anillo hueco, 2027.');

  const esc = analisis.escenarios ?? [];
  if (esc.length) {
    out.push({
      id: 'escenarios', title: 'Escenarios 2027', cat: 'Análisis', forma: 'Escala',
      kw: 'escenarios probabilidad riesgo base optimista 2027', unit: '%', fmt: (v) => `${nf(v, 1)}%`, pol: 'none',
      custom: () => (
        <DotScale domain={[-5, 2]} fmt={(v) => `${nf(v, 1)}%`} cuts={[{ value: 0 }]}
          rows={esc.map((e) => ({ label: `${e.nombre} · ${e.probabilidad}%`, value: e.pib2027, display: `PIB ${e.pib2027 != null ? nf(e.pib2027, 1) + '%' : 's/d'}`, tone: e.id === 'riesgo' ? ('dn' as const) : e.id === 'optimista' ? ('up' as const) : ('ink' as const), note: `inflación ${e.ipc2027 != null ? nf(e.ipc2027, 0) + '%' : 's/d'}` }))} />
      ),
      date: analisis.asof, source: 'Lectura del tablero', def: 'PIB 2027 de cada escenario; el porcentaje junto al nombre es la probabilidad subjetiva del tablero.',
    });
  }

  return out;
}

const CORTO: Record<string, string> = { NGDP_RPCH: 'PIB', PCPIEPCH: 'Inflación', GGXWDG_NGDP: 'Deuda', GGXCNL_NGDP: 'Fiscal', BCA_NGDPD: 'Cta. cte.', LUR: 'Desempleo' };

/** Todos los indicadores de los nueve países en un año; el color mide la distancia a la mediana. */
export function RegionPanorama({ data, anio }: { data: RegionData; anio: number }) {
  const cols = data.indicadores.map((i) => ({ id: i.id, label: CORTO[i.id] ?? i.label, polarity: i.polaridad }));
  const celda = (ind: string, iso: string) => data.datos[ind]?.[iso]?.find((p) => p.anio === anio)?.valor ?? null;
  // Distancia robusta (mediana y desvío absoluto mediano): un país extremo no tapa a los demás.
  const est = Object.fromEntries(cols.map((c) => {
    const v = data.paises.map((p) => celda(c.id, p.iso)).filter((x): x is number => x != null);
    if (!v.length) return [c.id, { m: 0, s: 1 }];
    const m = mediana(v);
    return [c.id, { m, s: mediana(v.map((x) => Math.abs(x - m))) * 1.4826 || 1 }];
  }));
  const rows = [...data.paises].sort((a, b) => Number(b.iso === PAIS.iso) - Number(a.iso === PAIS.iso)).map((p) => ({
    id: p.iso, label: p.nombre, strong: p.iso === PAIS.iso,
    cells: Object.fromEntries(cols.map((c) => { const v = celda(c.id, p.iso); return [c.id, { v, z: v != null ? (v - est[c.id].m) / est[c.id].s : null }]; })),
  }));
  return <HeatGrid cols={cols} rows={rows} fmt={(v) => nf(v, 1)} />;
}

/** Barra apilada simple: participación de cada parte. */
export function Composicion({ parts }: { parts: { l: string; v: number }[] }) {
  const tot = parts.reduce((a, p) => a + p.v, 0) || 1;
  const colors = ['var(--fg)', 'var(--c2)', 'var(--axis-cur)'];
  return (
    <div className="absolute inset-0" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', height: 18, gap: 2, flex: 'none' }}>
        {parts.map((p, i) => (
          <span key={p.l} style={{ width: `${(p.v / tot) * 100}%`, background: colors[i % 3], borderRadius: 3 }} title={`${p.l} ${nf(p.v, 0)}%`} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] muted">
        {parts.map((p, i) => (
          <span key={p.l} className="inline-flex items-center gap-1.5">
            <i style={{ width: 9, height: 9, borderRadius: 2, background: colors[i % 3], display: 'inline-block' }} />
            {p.l} <b className="num" style={{ color: 'var(--fg)', fontWeight: 600 }}>{nf(p.v, 0)}%</b>
          </span>
        ))}
      </div>
    </div>
  );
}

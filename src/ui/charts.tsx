// Gráficos con fechas reales en el eje X y adaptadores de las barras comunes
// (src/viz). Todos se miden y dibujan al tamaño exacto de su panel. Los puntos se
// unen con rectas: nunca con curvas que inventen valores entre dos observaciones.

import { useMemo, useState } from 'react';
import type { MouseEvent } from 'react';
import { scaleLinear, scaleUtc } from 'd3-scale';
import { line as d3line, area as d3area, curveStepAfter, curveLinear } from 'd3-shape';
import { bisector, extent } from 'd3-array';
import { Frame, useFrame } from '../viz/Frame';
import { BarChart as Columnas, HBars, toneColor } from '../viz/BarChart';
import { textW } from '../viz/useSize';
import { MESES, nf, parseISO, fechaCorta } from './format';
import type { Periodicidad, SeriePunto } from '../types';

export interface Serie {
  id: string;
  label: string;
  data: SeriePunto[];
  color?: string;
  dash?: boolean;
  width?: number;
  /** Serie de contexto: gris fino, sin punto final ni tooltip propio. */
  faint?: boolean;
  step?: boolean;
  /** Días sin observaciones a partir de los cuales la línea se corta. */
  corte?: number;
}

const INK = 'var(--fg)';

function xTickFmt(d: Date, spanDays: number): string {
  if (spanDays > 365 * 3.2) return String(d.getUTCFullYear());
  if (spanDays > 120) return `${MESES[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`;
  return `${d.getUTCDate()} ${MESES[d.getUTCMonth()]}`;
}

// ─── Serie temporal (una o varias líneas) ────────────────────────────
export interface TimeChartProps {
  series: Serie[];
  fmt?: (v: number) => string;
  unit?: string;
  per?: Periodicidad;
  refs?: { v: number; label: string }[];
  /** Tramo sombreado del eje X (p. ej. proyecciones). */
  shade?: { from: string; to?: string; label?: string };
  zero?: boolean;
  /** Valor final rotulado a la derecha de cada serie. */
  endLabels?: boolean;
  /** Dominio Y fijo opcional. */
  yDomain?: [number, number];
  yTickFmt?: (v: number) => string;
  area?: boolean;
}

export function TimeChart(p: TimeChartProps) {
  return <Frame>{(w, h) => <TimeSvg {...p} w={w} h={h} />}</Frame>;
}

function TimeSvg({
  series, fmt = (v) => nf(v, 1), unit, per, refs = [], shade, zero, endLabels = true, yDomain, yTickFmt, area, w, h,
}: TimeChartProps & { w: number; h: number }) {
  const { setTip } = useFrame();
  const [hi, setHi] = useState<number | null>(null);
  const main = [...series].reverse().find((s) => !s.faint && s.data.length && (s.color ?? INK) === INK) ?? series.find((s) => !s.faint && s.data.length) ?? series[0];
  const geo = useMemo(() => {
    const all = series.flatMap((s) => s.data);
    const [d0, d1] = extent(all.map((p) => parseISO(p.f))) as [Date, Date];
    const vals = all.map((p) => p.v).concat(refs.map((r) => r.v));
    if (zero) vals.push(0);
    let [v0, v1] = yDomain ?? (extent(vals) as [number, number]);
    if (v0 === undefined) { v0 = 0; v1 = 1; }
    if (v0 === v1) { v0 -= 1; v1 += 1; }
    if (!yDomain) {
      const pad = (v1 - v0) * 0.08;
      const nonNeg = v0 >= 0;
      v0 -= pad;
      v1 += pad;
      if (nonNeg && v0 < 0) v0 = 0; // series no negativas: el eje no baja de cero
    }
    const nT = Math.max(2, Math.min(6, Math.round((h - 28) / 42)));
    const y = scaleLinear().domain([v0, v1]);
    if (!yDomain) y.nice(nT);
    const ticks = y.ticks(nT);
    const enteros = ticks.every((t) => Number.isInteger(t));
    const tf = yTickFmt ?? (enteros ? (v: number) => nf(v, 0) : (v: number) => nf(v, Math.max(...ticks.map((t) => (String(+t.toFixed(4)).split('.')[1] ?? '').length))));
    const pl = Math.max(0, ...ticks.map((t) => textW(tf(t)))) + 8;
    const fines = endLabels ? series.filter((s) => !s.faint && s.data.length).map((s) => textW(fmt(s.data[s.data.length - 1].v), 11, 600) + 12) : [];
    const pr = Math.max(8, ...fines);
    const x = scaleUtc().domain([d0 ?? new Date(0), d1 ?? new Date()]).range([pl + 4, w - pr]);
    y.range([h - 20, 8]);
    const spanDays = d0 && d1 ? (d1.getTime() - d0.getTime()) / 86_400_000 : 0;
    // Series anuales: la marca va en el cierre de cada año, no en el 1 de enero siguiente.
    const anual = per === 'anual';
    const cand = anual
      ? [...new Set(all.map((p) => p.f))].sort().map((f) => ({ t: parseISO(f), l: f.slice(0, 4) })).filter((c, i, a) => i === 0 || a[i - 1].l !== c.l)
      : x.ticks(Math.max(2, Math.floor((w - pl - pr) / 84))).map((t) => ({ t, l: xTickFmt(t, spanDays) }));
    const xTicks: { x: number; l: string }[] = [];
    // Marcas a paso constante: si no caben todas, se deja una de cada dos, de cada tres…
    const paso = cand.length > 1 ? (x(cand[cand.length - 1].t) - x(cand[0].t)) / (cand.length - 1) : Infinity;
    const cada = Math.max(1, Math.ceil((Math.max(0, ...cand.map((c) => textW(c.l))) + 10) / paso));
    let borde = Infinity;
    for (let i = cand.length - 1; i >= 0; i -= cada) {
      const tw = textW(cand[i].l);
      const cx = Math.max(pl + tw / 2 - 4, Math.min(w - tw / 2, x(cand[i].t)));
      if (cx + tw / 2 + 6 <= borde) { xTicks.push({ x: cx, l: cand[i].l }); borde = cx - tw / 2; }
    }
    const paths = series.map((s) => {
      const pts = s.data.map((p) => [x(parseISO(p.f)), y(p.v)] as [number, number]);
      const curve = s.step ? curveStepAfter : curveLinear;
      const dias = (i: number) => (parseISO(s.data[i].f).getTime() - parseISO(s.data[i - 1].f).getTime()) / 86_400_000;
      const tramos: [number, number][][] = [];
      pts.forEach((q, i) => (i === 0 || (s.corte && dias(i) > s.corte) ? tramos.push([q]) : tramos[tramos.length - 1].push(q)));
      const ln = d3line<[number, number]>().curve(curve);
      const ar = d3area<[number, number]>().x((d) => d[0]).y0(h - 20).y1((d) => d[1]).curve(curve);
      return { s, pts, ln: tramos.map((t) => ln(t)).join(''), ar: area && !s.faint ? tramos.map((t) => ar(t)).join('') : '' };
    });
    // Valores finales separados al menos 13 px para que no se pisen; sólo cuentan los que
    // llegan al borde derecho, que son los que se rotulan.
    const ends = paths.filter(({ s, pts }) => !s.faint && pts.length).map(({ s, pts }) => ({ s, x: pts[pts.length - 1][0], y: pts[pts.length - 1][1], ty: pts[pts.length - 1][1] + 4 })).sort((a, b) => a.ty - b.ty);
    const rot = ends.filter((e) => e.x > w - pr - 2);
    for (let i = 1; i < rot.length; i++) if (rot[i].ty - rot[i - 1].ty < 13) rot[i].ty = rot[i - 1].ty + 13;
    return { x, y, pl, pr, ticks, tf, xTicks, paths, ends };
  }, [series, refs, zero, yDomain, yTickFmt, fmt, w, h, endLabels, area, per]);

  const fechas = useMemo(() => main?.data.map((p) => parseISO(p.f)) ?? [], [main]);
  const bis = useMemo(() => bisector<Date, Date>((d) => d).center, []);
  const { x, y, pl, pr } = geo;

  function onMove(e: MouseEvent<SVGRectElement>) {
    if (!fechas.length) return;
    const r = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
    const i = Math.max(0, Math.min(fechas.length - 1, bis(fechas, x.invert(e.clientX - r.left))));
    const hd = fechas[i];
    setHi(i);
    const lines = series.filter((s) => s.data.length && (!s.faint || series.length <= 3)).flatMap((s) => {
      const ds = s.data.map((p) => parseISO(p.f));
      const pt = s.data[Math.max(0, Math.min(ds.length - 1, bis(ds, hd)))];
      if (s !== main && Math.abs(parseISO(pt.f).getTime() - hd.getTime()) > 40 * 86_400_000) return [];
      return [{ k: series.length > 1 ? s.label : undefined, v: `${fmt(pt.v)}${unit ? (unit === '%' ? '%' : ` ${unit}`) : ''}`, mark: series.length > 1 ? s.color ?? INK : undefined }];
    });
    setTip({ x: x(hd), y: y(main.data[i].v), title: fechaCorta(hd, per), lines });
  }

  return (
    <svg width={w} height={h} className="block select-none" style={{ overflow: 'visible' }} role="img">
      {shade && (() => {
        const a = Math.max(pl, x(parseISO(shade.from)));
        const b = shade.to ? x(parseISO(shade.to)) : w - pr + 4;
        return (
          <g>
            <rect x={a} y={8} width={Math.max(0, b - a)} height={h - 28} style={{ fill: 'var(--band)' }} />
            {shade.label && b - a > textW(shade.label) + 8 && <text x={a + 5} y={19} fontSize="10.5" style={{ fill: 'var(--fg-3)' }}>{shade.label}</text>}
          </g>
        );
      })()}
      {geo.ticks.map((t) => (
        <g key={t}>
          <line x1={pl} x2={w - pr + 4} y1={y(t)} y2={y(t)} style={{ stroke: t === 0 ? 'var(--axis-cur)' : 'var(--line)' }} />
          <text x={pl - 8} y={y(t) + 3.5} textAnchor="end" fontSize="11" className="num" style={{ fill: 'var(--fg-3)' }}>{geo.tf(t)}</text>
        </g>
      ))}
      {geo.xTicks.map((t) => (
        <text key={t.l + t.x} x={t.x} y={h - 5} textAnchor="middle" fontSize="11" className="num" style={{ fill: 'var(--fg-3)' }}>{t.l}</text>
      ))}
      {refs.map((r) => (
        <g key={r.label}>
          <line x1={pl} x2={w - pr + 4} y1={y(r.v)} y2={y(r.v)} strokeDasharray="3 3" style={{ stroke: 'var(--axis-cur)' }} />
          <text x={pl + 6} y={y(r.v) - 5} fontSize="10.5" style={{ fill: 'var(--fg-3)' }}>{r.label}</text>
        </g>
      ))}
      {geo.paths.map(({ s, ln, ar }) => (
        <g key={s.id}>
          {ar && <path d={ar} style={{ fill: s.color ?? INK, opacity: 0.05 }} />}
          <path d={ln} strokeWidth={s.faint ? 1 : s.width ?? 1.8} strokeDasharray={s.dash ? '4 3' : undefined} strokeLinejoin="round"
            style={{ fill: 'none', stroke: s.faint ? 'var(--axis)' : s.color ?? INK }} />
        </g>
      ))}
      {geo.ends.map((e) => (
        <g key={e.s.id}>
          <circle cx={e.x} cy={e.y} r={4} strokeWidth="2" style={{ fill: e.s.color ?? INK, stroke: 'var(--bg)' }} />
          {endLabels && e.x > w - pr - 2 && (
            <text x={e.x + 8} y={e.ty} fontSize="11" fontWeight={600} className="num" style={{ fill: 'var(--fg)' }}>{fmt(e.s.data[e.s.data.length - 1].v)}</text>
          )}
        </g>
      ))}
      {hi != null && main && fechas[hi] && (
        <g>
          <line x1={x(fechas[hi])} x2={x(fechas[hi])} y1={8} y2={h - 20} style={{ stroke: 'var(--axis)' }} />
          <circle cx={x(fechas[hi])} cy={y(main.data[hi].v)} r={4} strokeWidth={2} style={{ fill: main.color ?? INK, stroke: 'var(--bg)' }} />
        </g>
      )}
      <rect x={pl} y={0} width={Math.max(0, w - pl - pr + 6)} height={h} fill="transparent" onMouseMove={onMove} onMouseLeave={() => { setHi(null); setTip(null); }} />
    </svg>
  );
}

// ─── Barras verticales (anuales o mensuales) ──────────────────────────
export interface Bar {
  label: string;
  /** null = período sin dato publicado (se dibuja como hueco). */
  v: number | null;
  /** Dato parcial o proyección. */
  proj?: boolean;
}

export interface BarChartProps {
  data: Bar[];
  fmt?: (v: number) => string;
  /** Pinta en naranja lo desfavorable ('up' = positivo favorable). */
  signPol?: 'up' | 'down';
  /** Rotula todas las columnas (sólo series cortas). */
  showValues?: boolean;
  refs?: { v: number; label: string }[];
}

export function BarChart({ data, fmt = (v) => nf(v, 1), signPol, showValues, refs = [] }: BarChartProps) {
  const N = data.length;
  // Un año incompleto o proyectado se dibuja tenue: no es comparable con uno cerrado.
  const parcial = data.findIndex((d) => d.proj);
  return (
    <Columnas
      labels={data.map((d) => d.label.replace(/^20(\d\d)/, '’$1'))}
      values={data.map((d) => d.v)}
      fmt={fmt}
      color={(v, i) => (signPol ? toneColor(v, signPol, i === N - 1) : i === N - 1 ? 'var(--fg)' : 'var(--axis-cur)')}
      refs={refs.map((r) => ({ value: r.v, label: r.label }))}
      labelMode={showValues ? 'all' : 'last'}
      shadeFrom={parcial < 0 ? undefined : parcial}
    />
  );
}

// ─── Barras horizontales (ranking) ────────────────────────────────────
export interface RankRow {
  label: string;
  v: number;
  /** País o fuente protagonista (tinta). */
  strong?: boolean;
  note?: string;
}

export function RankBars({ rows, fmt = (v) => nf(v, 1) }: { rows: RankRow[]; fmt?: (v: number) => string }) {
  return <HBars items={rows.map((r) => ({ label: r.label, value: r.v, strong: r.strong, note: r.note }))} fmt={fmt} mode="diverging" />;
}

// ─── Serie mínima ─────────────────────────────────────────────────────
export function Sparkline({ data, w = 64, h = 22, tone = 'var(--fg)' }: { data: number[]; w?: number; h?: number; tone?: string }) {
  if (!data || data.length < 2) return <svg width={w} height={h} aria-hidden />;
  const [v0, v1] = extent(data) as [number, number];
  const x = scaleLinear().domain([0, data.length - 1]).range([2, w - 4]);
  const y = scaleLinear().domain(v0 === v1 ? [v0 - 1, v1 + 1] : [v0, v1]).range([h - 3, 3]);
  return (
    <svg width={w} height={h} className="block" style={{ overflow: 'visible' }} aria-hidden>
      <path d={d3line<number>().x((_, i) => x(i)).y((v) => y(v))(data) ?? ''} strokeWidth={1.3} strokeLinejoin="round" style={{ fill: 'none', stroke: 'var(--fg-3)' }} />
      <circle cx={x(data.length - 1)} cy={y(data[data.length - 1])} r={2.6} style={{ fill: tone }} />
    </svg>
  );
}

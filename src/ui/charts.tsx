// Gráficos del tablero con d3 (escalas y geometría) y SVG de React. Todos llenan
// su contenedor: se miden con ResizeObserver y dibujan al tamaño exacto, así cada
// pestaña cabe en una pantalla sin desplazamiento. Estilo «tinta sobre papel»:
// líneas en tinta, grilla fina, color sólo donde algo cambia.

import { useMemo, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { scaleLinear, scaleUtc, scaleBand } from 'd3-scale';
import { line as d3line, area as d3area, curveMonotoneX, curveStepAfter, curveLinear } from 'd3-shape';
import { bisector, extent } from 'd3-array';
import { useSize } from './useSize';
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
}

const INK = 'var(--fg)';

interface Hover {
  x: number;
  y: number;
  lines: ReactNode[];
}

function Tip({ h }: { h: Hover | null }) {
  if (!h) return null;
  const left = Math.min(h.x + 14, window.innerWidth - 270);
  const top = h.y + 16 > window.innerHeight - 90 ? h.y - 70 : h.y + 16;
  return (
    <div className="tip" style={{ left, top }}>
      {h.lines.map((l, i) => (
        <div key={i}>{l}</div>
      ))}
    </div>
  );
}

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
  compact?: boolean;
  /** Valor final rotulado a la derecha de cada serie. */
  endLabels?: boolean;
  /** Dominio Y fijo opcional. */
  yDomain?: [number, number];
  yTickFmt?: (v: number) => string;
  area?: boolean;
}

export function TimeChart(p: TimeChartProps) {
  const [ref, { w, h }] = useSize();
  return (
    <div ref={ref} className="fill">
      {w > 20 && h > 20 && <TimeSvg {...p} w={w} h={h} />}
    </div>
  );
}

function TimeSvg({
  series, fmt = (v) => nf(v, 1), unit, per, refs = [], shade, zero, compact, endLabels, yDomain, yTickFmt, area, w, h,
}: TimeChartProps & { w: number; h: number }) {
  const [hov, setHov] = useState<{ i: number; cx: number; cy: number } | null>(null);
  const main = series.find((s) => !s.faint && s.data.length) ?? series[0];
  const geo = useMemo(() => {
    const all = series.flatMap((s) => s.data);
    const dates = all.map((p) => parseISO(p.f));
    const [d0, d1] = extent(dates) as [Date, Date];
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
    const yTicksN = compact ? 0 : Math.max(2, Math.min(5, Math.floor(h / 56)));
    const ys0 = scaleLinear().domain([v0, v1]).nice(yTicksN || 3);
    const ticks = yTicksN ? ys0.ticks(yTicksN) : [];
    const tf = yTickFmt ?? fmt;
    const labW = compact ? 0 : Math.min(64, Math.max(26, ...ticks.map((t) => tf(t).length * 6.4 + 8)));
    const endW = endLabels && !compact ? Math.min(72, Math.max(...series.filter((s) => !s.faint && s.data.length).map((s) => fmt(s.data[s.data.length - 1].v).length * 7 + 12), 0)) : 0;
    const M = compact ? { t: 4, r: 4, b: 4, l: 4 } : { t: 8, r: 8 + endW, b: 22, l: labW };
    const x = scaleUtc().domain([d0 ?? new Date(0), d1 ?? new Date()]).range([M.l, w - M.r]);
    const y = scaleLinear().domain(ys0.domain()).range([h - M.b, M.t]);
    const spanDays = d0 && d1 ? (d1.getTime() - d0.getTime()) / 86_400_000 : 0;
    const xTicks = compact ? [] : x.ticks(Math.max(2, Math.floor((w - M.l - M.r) / 90)));
    const paths = series.map((s) => {
      const pts = s.data.map((p) => [x(parseISO(p.f)), y(p.v)] as [number, number]);
      const curve = s.step ? curveStepAfter : pts.length > 240 ? curveLinear : curveMonotoneX;
      const ln = d3line<[number, number]>().x((d) => d[0]).y((d) => d[1]).curve(curve)(pts) ?? '';
      const ar = area ? d3area<[number, number]>().x((d) => d[0]).y0(h - M.b).y1((d) => d[1]).curve(curve)(pts) ?? '' : '';
      return { s, pts, ln, ar };
    });
    return { x, y, M, ticks, tf, xTicks, spanDays, paths };
  }, [series, refs, zero, compact, yDomain, yTickFmt, fmt, w, h, endLabels, area]);

  const mainPts = useMemo(() => main?.data.map((p) => parseISO(p.f)) ?? [], [main]);
  const bis = useMemo(() => bisector<Date, Date>((d) => d).center, []);

  function onMove(e: MouseEvent<SVGRectElement>) {
    if (!mainPts.length) return;
    const r = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
    const mx = e.clientX - r.left;
    const i = bis(mainPts, geo.x.invert(mx));
    setHov({ i: Math.max(0, Math.min(mainPts.length - 1, i)), cx: e.clientX, cy: e.clientY });
  }

  const { x, y, M } = geo;
  const hd = hov != null ? mainPts[hov.i] : null;
  const tipLines: ReactNode[] = [];
  if (hd && hov) {
    tipLines.push(<span className="l">{fechaCorta(hd, per)}</span>);
    series.filter((s) => !s.faint || series.length <= 3).forEach((s) => {
      // valor de cada serie en la fecha más cercana
      const ds = s.data.map((p) => parseISO(p.f));
      if (!ds.length) return;
      const j = bis(ds, hd);
      const pt = s.data[Math.max(0, Math.min(ds.length - 1, j))];
      if (Math.abs(parseISO(pt.f).getTime() - hd.getTime()) > 40 * 86_400_000 && s !== main) return;
      tipLines.push(
        <span>
          {series.length > 1 && <span className="l">{s.label} </span>}
          <b>{fmt(pt.v)}</b>
          {unit ? ` ${unit}` : ''}
        </span>,
      );
    });
  }

  return (
    <>
      <svg width={w} height={h} className="block select-none" style={{ overflow: 'visible' }}>
        {shade && (() => {
          const a = x(parseISO(shade.from));
          const b = shade.to ? x(parseISO(shade.to)) : w - M.r;
          return (
            <g>
              <rect x={Math.max(M.l, a)} y={M.t} width={Math.max(0, b - Math.max(M.l, a))} height={h - M.t - M.b} style={{ fill: 'var(--wash)' }} />
              {shade.label && !compact && (
                <text x={Math.max(M.l, a) + 6} y={M.t + 12} fontSize="11" style={{ fill: 'var(--fg-3)' }}>{shade.label}</text>
              )}
            </g>
          );
        })()}
        {geo.ticks.map((t) => (
          <g key={t}>
            <line x1={M.l} x2={w - M.r} y1={y(t)} y2={y(t)} style={{ stroke: t === 0 && geo.ticks.some((q) => q < 0) ? 'var(--axis)' : 'var(--line)' }} />
            <text x={M.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" style={{ fill: 'var(--fg-3)', fontVariantNumeric: 'tabular-nums' }}>
              {geo.tf(t)}
            </text>
          </g>
        ))}
        {geo.xTicks.map((t) => (
          <text key={+t} x={x(t)} y={h - 6} textAnchor="middle" fontSize="11" style={{ fill: 'var(--fg-3)' }}>
            {xTickFmt(t, geo.spanDays)}
          </text>
        ))}
        {refs.map((r) => (
          <g key={r.label}>
            <line x1={M.l} x2={w - M.r} y1={y(r.v)} y2={y(r.v)} strokeDasharray="4 4" style={{ stroke: 'var(--axis-cur)' }} />
            {!compact && (
              <text x={w - M.r - 2} y={y(r.v) - 5} textAnchor="end" fontSize="11" style={{ fill: 'var(--fg-3)' }}>{r.label}</text>
            )}
          </g>
        ))}
        {geo.paths.map(({ s, ln, ar }) => (
          <g key={s.id}>
            {ar && <path d={ar} style={{ fill: s.color ?? INK }} opacity={0.06} />}
            <path
              d={ln}
              strokeWidth={s.width ?? (s.faint ? 1 : compact ? 1.4 : 1.75)}
              strokeDasharray={s.dash ? '4 3' : undefined}
              strokeLinejoin="round"
              style={{ fill: 'none', stroke: s.faint ? 'var(--axis)' : s.color ?? INK }}
            />
          </g>
        ))}
        {geo.paths.filter(({ s, pts }) => !s.faint && pts.length).map(({ s, pts }) => {
          const last = pts[pts.length - 1];
          return (
            <g key={s.id + 'e'}>
              <circle cx={last[0]} cy={last[1]} r={compact ? 2.4 : 3.2} style={{ fill: s.color ?? INK }} />
              {endLabels && !compact && (
                <text x={last[0] + 7} y={last[1] + 4} fontSize="12" fontWeight={600} style={{ fill: s.color ?? INK, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(s.data[s.data.length - 1].v)}
                </text>
              )}
            </g>
          );
        })}
        {hd && !compact && (
          <line x1={x(hd)} x2={x(hd)} y1={M.t} y2={h - M.b} style={{ stroke: 'var(--axis-cur)' }} strokeDasharray="2 3" />
        )}
        {hd && !compact && main && hov && (
          <circle cx={x(hd)} cy={y(main.data[hov.i].v)} r={4} style={{ fill: 'var(--bg)', stroke: main.color ?? INK }} strokeWidth={2} />
        )}
        {!compact && (
          <rect x={M.l} y={0} width={Math.max(0, w - M.l - M.r)} height={h} fill="transparent" style={{ cursor: 'crosshair' }} onMouseMove={onMove} onMouseLeave={() => setHov(null)} />
        )}
      </svg>
      {!compact && hov && <Tip h={{ x: hov.cx, y: hov.cy, lines: tipLines }} />}
    </>
  );
}

// ─── Barras verticales (anuales o mensuales) ──────────────────────────
export interface Bar {
  label: string;
  v: number;
  /** Destacada (dato vigente). */
  hi?: boolean;
  /** Proyección o dato parcial: barra hueca. */
  proj?: boolean;
}

export interface BarChartProps {
  data: Bar[];
  fmt?: (v: number) => string;
  unit?: string;
  compact?: boolean;
  /** Colorea por signo según la polaridad ('up' = positivo favorable). */
  signPol?: 'up' | 'down';
  showValues?: boolean;
  refs?: { v: number; label: string }[];
}

export function BarChart(p: BarChartProps) {
  const [ref, { w, h }] = useSize();
  return (
    <div ref={ref} className="fill">
      {w > 20 && h > 20 && <BarSvg {...p} w={w} h={h} />}
    </div>
  );
}

function BarSvg({ data, fmt = (v) => nf(v, 1), unit, compact, signPol, showValues, refs = [], w, h }: BarChartProps & { w: number; h: number }) {
  const [hov, setHov] = useState<{ i: number; cx: number; cy: number } | null>(null);
  const geo = useMemo(() => {
    const vals = data.map((d) => d.v).concat(0, refs.map((r) => r.v));
    let [v0, v1] = extent(vals) as [number, number];
    if (v0 === v1) v1 = v0 + 1;
    const yTicksN = compact ? 0 : Math.max(2, Math.min(5, Math.floor(h / 56)));
    const ys0 = scaleLinear().domain([v0, v1]).nice(yTicksN || 3);
    const ticks = yTicksN ? ys0.ticks(yTicksN) : [];
    const labW = compact ? 0 : Math.min(64, Math.max(26, ...ticks.map((t) => fmt(t).length * 6.4 + 8)));
    const vals2 = showValues && !compact ? 14 : 0;
    const M = compact ? { t: 4, r: 2, b: 4, l: 2 } : { t: 8 + vals2, r: 6, b: 22, l: labW };
    const x = scaleBand<number>().domain(data.map((_, i) => i)).range([M.l, w - M.r]).paddingInner(data.length > 40 ? 0.15 : 0.3).paddingOuter(0.1);
    const y = scaleLinear().domain(ys0.domain()).range([h - M.b - (showValues && !compact ? 0 : 0), M.t]);
    const every = Math.max(1, Math.ceil((data.length * 42) / Math.max(1, w - M.l - M.r)));
    return { x, y, M, ticks, every };
  }, [data, refs, compact, fmt, w, h, showValues]);
  const { x, y, M } = geo;
  const y0 = y(0);
  const colorOf = (d: Bar, i: number) => {
    if (signPol) {
      const good = signPol === 'up' ? d.v >= 0 : d.v <= 0;
      return good ? 'var(--up)' : 'var(--dn)';
    }
    return d.hi || (i === data.length - 1 && !data.some((q) => q.hi)) ? 'var(--fg)' : 'var(--axis)';
  };
  return (
    <>
      <svg width={w} height={h} className="block select-none">
        {geo.ticks.map((t) => (
          <g key={t}>
            <line x1={M.l} x2={w - M.r} y1={y(t)} y2={y(t)} style={{ stroke: t === 0 ? 'var(--axis)' : 'var(--line)' }} />
            <text x={M.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" style={{ fill: 'var(--fg-3)', fontVariantNumeric: 'tabular-nums' }}>{fmt(t)}</text>
          </g>
        ))}
        {compact && <line x1={M.l} x2={w - M.r} y1={y0} y2={y0} style={{ stroke: 'var(--axis)' }} />}
        {refs.map((r) => (
          <g key={r.label}>
            <line x1={M.l} x2={w - M.r} y1={y(r.v)} y2={y(r.v)} strokeDasharray="4 4" style={{ stroke: 'var(--axis-cur)' }} />
            {!compact && <text x={w - M.r - 2} y={y(r.v) - 5} textAnchor="end" fontSize="11" style={{ fill: 'var(--fg-3)' }}>{r.label}</text>}
          </g>
        ))}
        {data.map((d, i) => {
          const bx = x(i) ?? 0;
          const bw = x.bandwidth();
          const top = Math.min(y0, y(d.v));
          const c = colorOf(d, i);
          const dim = hov && hov.i !== i ? 0.55 : 1;
          return (
            <g key={i} opacity={dim}>
              <rect x={bx} y={top} width={bw} height={Math.max(1, Math.abs(y(d.v) - y0))} rx={Math.min(2, bw / 4)}
                style={d.proj ? { fill: 'var(--bg)', stroke: c, strokeWidth: 1.2 } : { fill: c }} />
              {showValues && !compact && bw > 18 && (
                <text x={bx + bw / 2} y={d.v >= 0 ? top - 5 : top + Math.abs(y(d.v) - y0) + 13} textAnchor="middle" fontSize="11" style={{ fill: 'var(--fg-2)', fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(d.v)}
                </text>
              )}
              {!compact && (data.length - 1 - i) % geo.every === 0 && (
                <text x={bx + bw / 2} y={h - 6} textAnchor="middle" fontSize="11" style={{ fill: i === data.length - 1 ? 'var(--fg-2)' : 'var(--fg-3)' }}>
                  {d.label}
                </text>
              )}
              {!compact && (
                <rect x={bx - (x.step() - bw) / 2} y={M.t} width={x.step()} height={h - M.t - M.b} fill="transparent"
                  onMouseMove={(e) => setHov({ i, cx: e.clientX, cy: e.clientY })} onMouseLeave={() => setHov(null)} />
              )}
            </g>
          );
        })}
      </svg>
      {!compact && hov && (
        <Tip h={{ x: hov.cx, y: hov.cy, lines: [<span className="l">{data[hov.i].label}{data[hov.i].proj ? ' · parcial/proy.' : ''}</span>, <span><b>{fmt(data[hov.i].v)}</b>{unit ? ` ${unit}` : ''}</span>] }} />
      )}
    </>
  );
}

// ─── Barras horizontales (ranking) ────────────────────────────────────
export interface RankRow {
  label: string;
  v: number;
  /** 'self' = país del tablero (tinta), 'peer' = país hermano (azul). */
  mark?: 'self' | 'peer';
  note?: string;
}

export function RankBars({ rows, fmt = (v) => nf(v, 1), compact }: { rows: RankRow[]; fmt?: (v: number) => string; compact?: boolean }) {
  const [ref, { w, h }] = useSize();
  const labW = compact ? 0 : 92;
  const valW = compact ? 0 : 52;
  const vals = rows.map((r) => r.v).concat(0);
  const [v0, v1] = extent(vals) as [number, number];
  const x = scaleLinear().domain([v0, v1 === v0 ? v0 + 1 : v1]).range([labW, Math.max(labW + 10, w - valW)]);
  const rowH = rows.length ? Math.min(compact ? 16 : 30, h / rows.length) : 0;
  const bh = Math.max(3, Math.min(compact ? 8 : 12, rowH * 0.5));
  return (
    <div ref={ref} className="fill">
      {w > 20 && h > 20 && (
        <svg width={w} height={h} className="block">
          <line x1={x(0)} x2={x(0)} y1={0} y2={rows.length * rowH} style={{ stroke: 'var(--axis)' }} />
          {rows.map((r, i) => {
            const cy = i * rowH + rowH / 2;
            const c = r.mark === 'self' ? 'var(--fg)' : r.mark === 'peer' ? 'var(--up)' : 'var(--axis)';
            const a = x(Math.min(0, r.v));
            const b = x(Math.max(0, r.v));
            return (
              <g key={r.label}>
                {!compact && (
                  <text x={0} y={cy + 4} fontSize="12.5" fontWeight={r.mark === 'self' ? 600 : 400} style={{ fill: r.mark ? 'var(--fg)' : 'var(--fg-2)' }}>
                    {r.label}
                  </text>
                )}
                <rect x={a} y={cy - bh / 2} width={Math.max(1, b - a)} height={bh} rx={2} style={{ fill: c }} />
                {!compact && (
                  <text x={w} y={cy + 4} textAnchor="end" fontSize="12.5" fontWeight={r.mark === 'self' ? 600 : 400} style={{ fill: 'var(--fg)', fontVariantNumeric: 'tabular-nums' }}>
                    {fmt(r.v)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

// ─── Sparkline de tarjeta ─────────────────────────────────────────────
export function Spark({ data, tone, w = 64, h = 26 }: { data: number[]; tone?: 'up' | 'dn' | ''; w?: number; h?: number }) {
  if (!data || data.length < 2) return <svg width={w} height={h} />;
  const [v0, v1] = extent(data) as [number, number];
  const x = scaleLinear().domain([0, data.length - 1]).range([1, w - 3]);
  const y = scaleLinear().domain(v0 === v1 ? [v0 - 1, v1 + 1] : [v0, v1]).range([h - 3, 3]);
  const d = d3line<number>().x((_, i) => x(i)).y((v) => y(v)).curve(curveMonotoneX)(data) ?? '';
  const lx = x(data.length - 1);
  const ly = y(data[data.length - 1]);
  return (
    <svg width={w} height={h} className="block" style={{ overflow: 'visible' }} aria-hidden="true">
      <path d={d} strokeWidth={1.2} style={{ fill: 'none', stroke: 'var(--fg-3)' }} />
      <circle cx={lx} cy={ly} r={2.2} style={{ fill: tone === 'up' ? 'var(--up)' : tone === 'dn' ? 'var(--dn)' : 'var(--fg)' }} />
    </svg>
  );
}

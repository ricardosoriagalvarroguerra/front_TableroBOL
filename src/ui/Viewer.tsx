// Visor de un gráfico del catálogo: vista grande con rango, estadísticas, fuente
// y descarga de datos. Se abre desde la Biblioteca o al pinchar cualquier KPI.

import { useEffect, useMemo, useState } from 'react';
import { BarChart, TimeChart, type Serie } from './charts';
import { asBarsFromSerie, type ChartDef } from './catalog';
import { nf, parseISO } from './format';
import { Legend } from '../viz/Frame';
import type { SeriePunto } from '../types';

export type Vista = 'serie' | 'anual' | 'custom';

export function defaultVista(d: ChartDef): Vista {
  if (d.serie && d.serie.series.some((s) => s.data.length >= 6)) return 'serie';
  if (d.anual) return 'anual';
  if (d.serie) return 'serie';
  return 'custom';
}

const RANGOS: { k: string; m?: number }[] = [
  { k: '1M', m: 1 }, { k: '3M', m: 3 }, { k: '6M', m: 6 }, { k: '1A', m: 12 }, { k: '3A', m: 36 }, { k: '5A', m: 60 }, { k: 'Máx' },
];

function spanMonths(series: Serie[]): number {
  const all = series.flatMap((s) => s.data.map((p) => parseISO(p.f).getTime()));
  if (!all.length) return 0;
  return (Math.max(...all) - Math.min(...all)) / (30.44 * 86_400_000);
}

function cut(series: Serie[], months?: number): Serie[] {
  if (!months) return series;
  const last = Math.max(...series.flatMap((s) => s.data.map((p) => parseISO(p.f).getTime())));
  const from = last - months * 30.44 * 86_400_000;
  return series.map((s) => {
    const sub = s.data.filter((p) => parseISO(p.f).getTime() >= from);
    return { ...s, data: sub.length >= 2 ? sub : s.data.slice(-2) };
  });
}

export function mainSerie(d: ChartDef, series: Serie[]): Serie | undefined {
  return series.find((s) => s.id === d.id) ?? series.find((s) => !s.faint && (!s.color || s.color === 'var(--fg)')) ?? series.find((s) => !s.faint) ?? series[0];
}

/** Cuerpo del gráfico: el mismo en la pestaña, la biblioteca y el visor. */
export function ChartBody({ def, vista = defaultVista(def), meses }: { def: ChartDef; vista?: Vista; meses?: number }) {
  if (vista === 'custom' && def.custom) return <>{def.custom()}</>;
  if (vista === 'anual' && def.anual) {
    return (
      <BarChart
        data={def.anual.data}
        fmt={def.fmt}
        signPol={def.anual.signPol}
        refs={def.anual.refs}
        showValues={def.anual.data.length <= 3}
      />
    );
  }
  if (def.serie) {
    const series = cut(def.serie.series, meses);
    if (def.serie.asBars) {
      const m = mainSerie(def, series);
      const neg = (m?.data ?? []).some((p) => p.v < 0);
      return (
        <BarChart
          data={asBarsFromSerie(m?.data ?? [])}
          fmt={def.fmt}
          signPol={neg && def.pol === 'up' ? (def.pol as 'up' | 'down') : undefined}
        />
      );
    }
    return (
      <TimeChart
        series={series}
        fmt={def.fmt}
        unit={def.unit}
        per={def.per}
        refs={def.serie.refs}
        shade={def.serie.shade}
        zero={def.serie.zero}
        yDomain={def.serie.yDomain}
        yTickFmt={def.serie.yTickFmt}
        endLabels={def.serie.endLabels}
      />
    );
  }
  return null;
}

/** Leyenda de las series protagonistas (las de contexto van juntas en gris). */
export function Leyenda({ series }: { series: Serie[] }) {
  const tinta = (s: Serie) => Number((s.color ?? 'var(--fg)') === 'var(--fg)');
  const items = [...series].filter((s) => !s.faint).sort((a, b) => tinta(b) - tinta(a)).map((s) => ({ name: s.label, color: s.color ?? 'var(--fg)', dash: s.dash }));
  if (series.some((s) => s.faint)) items.push({ name: 'resto', color: 'var(--axis)', dash: undefined });
  return <Legend items={items} />;
}

function csvDe(def: ChartDef, vista: Vista, series: Serie[]): string | null {
  const esc = (s: string) => (/[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const n = (v: number | null | undefined) => (v == null ? '' : String(v));
  if (vista === 'anual' && def.anual) {
    return ['periodo;valor', ...def.anual.data.map((b) => `${esc(b.label)};${n(b.v)}`)].join('\n');
  }
  if (vista === 'serie' && series.length) {
    const fechas = [...new Set(series.flatMap((s) => s.data.map((p) => p.f)))].sort();
    const maps = series.map((s) => new Map(s.data.map((p) => [p.f, p.v])));
    return [
      ['fecha', ...series.map((s) => esc(s.label))].join(';'),
      ...fechas.map((f) => [f, ...maps.map((m) => n(m.get(f)))].join(';')),
    ].join('\n');
  }
  return null;
}

function descargar(nombre: string, texto: string) {
  const blob = new Blob(['﻿' + texto], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${nombre}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

interface ViewerProps {
  list: ChartDef[];
  id: string | null;
  onClose: () => void;
  onNav: (id: string) => void;
}

export function Viewer({ list, id, onClose, onNav }: ViewerProps) {
  const idx = list.findIndex((d) => d.id === id);
  const def = idx >= 0 ? list[idx] : null;
  const [vista, setVista] = useState<Vista>('serie');
  const [rango, setRango] = useState('Máx');

  useEffect(() => {
    if (!def) return;
    setVista(defaultVista(def));
    const span = def.serie ? spanMonths(def.serie.series) : 0;
    setRango(def.per === 'diaria' && span > 14 ? '1A' : 'Máx');
  }, [def]);

  useEffect(() => {
    if (!def) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' && list.length > 1) onNav(list[(idx + 1) % list.length].id);
      else if (e.key === 'ArrowLeft' && list.length > 1) onNav(list[(idx - 1 + list.length) % list.length].id);
      else return;
      e.preventDefault();
      e.stopPropagation();
    }
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [def, idx, list, onClose, onNav]);

  const span = def?.serie ? spanMonths(def.serie.series) : 0;
  const rangos = RANGOS.filter((r) => !r.m || r.m < span * 0.9);
  const meses = vista === 'serie' ? RANGOS.find((r) => r.k === rango)?.m : undefined;
  const visibles = useMemo(() => (def?.serie ? cut(def.serie.series, meses) : []), [def, meses]);

  const stats = useMemo(() => {
    if (!def) return null;
    let vals: number[] = [];
    let desde = '';
    let hasta = '';
    if (vista === 'anual' && def.anual) {
      vals = def.anual.data.map((b) => b.v).filter((v): v is number => v != null);
      desde = def.anual.data[0]?.label ?? '';
      hasta = def.anual.data[def.anual.data.length - 1]?.label ?? '';
    } else if (vista === 'serie' && def.serie) {
      const m = mainSerie(def, visibles);
      const d: SeriePunto[] = m?.data ?? [];
      vals = d.map((p) => p.v);
      const f = (s?: string) => (s ? s.split('-').reverse().join('/') : '');
      desde = f(d[0]?.f);
      hasta = f(d[d.length - 1]?.f);
    }
    if (!vals.length) return null;
    const ult = vals[vals.length - 1];
    const cambio = ult - vals[0];
    const good = def.pol === 'none' || cambio === 0 ? '' : (cambio > 0) === (def.pol === 'up') ? 'up' : 'dn';
    return {
      ult, min: Math.min(...vals), max: Math.max(...vals), prom: vals.reduce((a, b) => a + b, 0) / vals.length, cambio, good, desde, hasta,
    };
  }, [def, vista, visibles]);

  if (!def) return null;
  const vistas: { k: Vista; l: string }[] = [];
  if (def.serie) vistas.push({ k: 'serie', l: def.per === 'anual' ? 'Serie' : 'Reciente' });
  if (def.anual) vistas.push({ k: 'anual', l: def.anual.data[0] ? `${def.anual.data[0].label}–hoy` : 'Anual' });
  if (def.custom) vistas.push({ k: 'custom', l: 'Vista' });
  const csv = csvDe(def, vista, visibles);
  const leyenda = vista === 'serie' && def.serie && def.serie.series.filter((s) => !s.faint).length > 1;
  const u = def.unit && def.unit !== '%' ? ` ${def.unit}` : def.unit === '%' ? '%' : '';
  const fmtU = (v: number) => (def.fmt(v) || nf(v, 1)) + u;

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={def.title}>
      <div className="sheet fade-up" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-h">
          <div className="min-w-0">
            <div className="lbl">{def.cat} · {def.forma.toLowerCase()}</div>
            <h3 className="ell">{def.title}</h3>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-3 text-[13px]">
              {def.value && <span className="num text-[15px] font-semibold">{def.value}</span>}
              {def.delta && <span className={def.delta.tone}>{def.delta.txt}</span>}
              {def.date && <span className="muted">{def.date}</span>}
            </div>
          </div>
          <div className="flex flex-col items-end gap-2 shrink-0">
            <div className="actions">
              {list.length > 1 && (
                <>
                  <button className="linkbtn" onClick={() => onNav(list[(idx - 1 + list.length) % list.length].id)} aria-label="Gráfico anterior">‹ Anterior</button>
                  <button className="linkbtn" onClick={() => onNav(list[(idx + 1) % list.length].id)} aria-label="Gráfico siguiente">Siguiente ›</button>
                </>
              )}
              <button className="linkbtn" disabled={!csv} onClick={() => csv && descargar(def.id, csv)}>Descargar CSV</button>
              <button className="linkbtn" onClick={onClose}>Cerrar</button>
            </div>
            <div className="flex items-center gap-5">
              {vistas.length > 1 && (
                <div className="seg" role="group" aria-label="Vista">
                  {vistas.map((v) => (
                    <button key={v.k} aria-pressed={vista === v.k} onClick={() => setVista(v.k)}>{v.l}</button>
                  ))}
                </div>
              )}
              {vista === 'serie' && rangos.length > 1 && (
                <div className="seg" role="group" aria-label="Rango">
                  {rangos.map((r) => (
                    <button key={r.k} aria-pressed={rango === r.k} onClick={() => setRango(r.k)}>{r.k}</button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="sheet-b">
          <div className="flex flex-col min-h-0 tall">
            {leyenda && <div className="mb-2"><Leyenda series={def.serie!.series} /></div>}
            {vista === 'anual' && def.anual?.nota && <div className="muted text-[12px] mb-2">{def.anual.nota}</div>}
            <div className="relative flex-1 min-h-0">
              <ChartBody def={def} vista={vista} meses={meses} />
            </div>
          </div>
          <aside className="sheet-side">
            {stats && (
              <div>
                <div className="lbl mb-1">{stats.desde} → {stats.hasta}</div>
                <dl>
                  <div><dt>Último</dt><dd>{fmtU(stats.ult)}</dd></div>
                  <div><dt>Mínimo</dt><dd>{fmtU(stats.min)}</dd></div>
                  <div><dt>Máximo</dt><dd>{fmtU(stats.max)}</dd></div>
                  <div><dt>Promedio</dt><dd>{fmtU(stats.prom)}</dd></div>
                  <div><dt>Cambio</dt><dd className={stats.good}>{stats.cambio > 0 ? '+' : ''}{def.fmt(stats.cambio)}{u}</dd></div>
                </dl>
              </div>
            )}
            {def.lectura && (
              <div>
                <div className="lbl mb-1">Lectura{def.lecturaFecha ? ` · ${def.lecturaFecha}` : ''}</div>
                <p className="m-0 fg2 clamp5">{def.lectura}</p>
              </div>
            )}
            {def.def && (
              <div>
                <div className="lbl mb-1">Qué mide</div>
                <p className="m-0 muted clamp5" title={def.def}>{def.def}</p>
              </div>
            )}
            <div className="mt-auto">
              <div className="lbl mb-1">Fuente</div>
              <p className="m-0 fg2">{def.source}</p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

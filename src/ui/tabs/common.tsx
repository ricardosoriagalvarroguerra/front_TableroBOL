import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { DashboardData } from '../../useDashboardData';
import type { Kpi, Noticia } from '../../types';
import type { ChartDef } from '../catalog';
import { ChartBody, Leyenda, type Vista } from '../Viewer';
import { KpiRow, KpiTile, Panel } from '../ui';
import { useSize } from '../../viz/useSize';

export interface TabCtx {
  d: DashboardData;
  by: Record<string, Kpi>;
  /** Catálogo de gráficos por id. */
  C: Record<string, ChartDef>;
  /** Abre el visor del gráfico con ese id del catálogo. */
  open: (id: string) => void;
  openNews: (n: Noticia) => void;
  leidas: Set<string>;
  /** Ancla del calendario (hoy con la BDR en vivo; el corte con datos embebidos). */
  base: Date;
}

/** Nombre corto para las filas de indicadores (el completo se lee al abrirlo). */
export const CORTO: Record<string, string> = {
  usdbob_oficial: 'Dólar oficial', usdbob_paralelo: 'Dólar paralelo', brecha: 'Brecha', ipc: 'Inflación interanual', ipc_mensual: 'Inflación mensual',
  rin: 'Reservas', cobertura_importaciones: 'Cobertura', embi: 'Riesgo país', pib: 'PIB', fiscal: 'Resultado fiscal', deuda_externa: 'Deuda externa',
  deuda_publica: 'Deuda pública', exportaciones: 'Exportaciones', balanza_saldo: 'Saldo comercial', cuenta_corriente: 'Cuenta corriente',
  desempleo: 'Desempleo', pobreza: 'Pobreza', gas: 'Producción de gas', salario_minimo: 'Salario mínimo',
};

/** Fila de indicadores del tablero, en el orden pedido; `extra` agrega cifras sueltas al final. */
export function Kpis({ ctx, ids, extra = [] }: { ctx: TabCtx; ids: string[]; extra?: ReactNode[] }) {
  const ks = ids.map((id) => ctx.by[id]).filter(Boolean);
  return (
    <KpiRow n={ks.length + extra.length}>
      {ks.map((k) => (
        <KpiTile key={k.id} k={{ ...k, label: CORTO[k.id] ?? k.label, asof: k.asof.split(' · ')[0] }} onOpen={() => ctx.open(k.id)} small spark={ks.length + extra.length <= 7} />
      ))}
      {extra}
    </KpiRow>
  );
}

interface GProps {
  ctx: TabCtx;
  id: string;
  area?: string;
  title?: string;
  meta?: ReactNode;
  /** 'anual' = serie 2015→hoy; 'serie' = todos los puntos fechados. */
  vista?: Vista;
  /** Recorta la serie fechada a los últimos meses. */
  meses?: number;
  mh?: number;
  className?: string;
}

/** Panel con un gráfico del catálogo; el título lo amplía. */
export function G({ ctx, id, area, title, meta, vista, meses, mh, className }: GProps) {
  const def = ctx.C[id];
  if (!def) return null;
  const a = vista === 'anual' ? def.anual : undefined;
  const ley = vista !== 'anual' && def.serie && def.serie.series.filter((s) => !s.faint).length > 1;
  return (
    <Panel area={area} className={className} mh={mh} title={title ?? def.title} meta={meta ?? (a ? `${def.unit ?? ''}${def.unit ? ' · ' : ''}${a.data[0].label}–hoy` : def.date)} onTitle={() => ctx.open(id)}>
      <div className="flex flex-col gap-1.5 absolute inset-0">
        {ley && <Leyenda series={def.serie!.series} />}
        <div className="relative flex-1 min-h-0"><ChartBody def={def} vista={vista} meses={meses} /></div>
      </div>
    </Panel>
  );
}

/** Primeras `n` frases de una lectura. */
export const frases = (s = '', n = 2) => (s.match(/[^.!?]+(?:[.!?](?=\d)[^.!?]+)*[.!?]+/g) ?? [s]).slice(0, n).join('').trim();

/** Lista que muestra solo las filas que caben (nada cortado a la mitad, sin desplazamiento). */
export function FitList<T>({ items, rowH, render, empty }: { items: T[]; rowH: number; render: (it: T, i: number) => ReactNode; empty?: ReactNode }) {
  const [ref, { h }] = useSize<HTMLDivElement>();
  const list = useRef<HTMLDivElement>(null);
  const [nFit, setNFit] = useState<number | null>(null);
  // Cada cambio de alto o de datos vuelve a medir con todas las filas.
  useLayoutEffect(() => setNFit(null), [h, items]);
  useLayoutEffect(() => {
    if (nFit != null || !list.current || h <= 0) return;
    const rows = Array.from(list.current.children) as HTMLElement[];
    const top = list.current.getBoundingClientRect().top;
    const fits = (limit: number) => rows.filter((r) => r.getBoundingClientRect().bottom - top <= limit + 0.5).length;
    let k = fits(h);
    if (k < items.length) k = fits(h - 18); // espacio para «+N»
    setNFit(Math.max(1, k));
  }, [nFit, h, items]);
  const est = h > 0 ? Math.max(1, Math.floor(h / rowH)) : items.length;
  const shown = items.slice(0, nFit ?? Math.max(est, items.length));
  return (
    <div ref={ref} className="absolute inset-0 pegado overflow-hidden">
      <div ref={list} className="rows">{shown.length ? shown.map(render) : empty}</div>
      {nFit != null && items.length > nFit && (
        <div className="absolute bottom-0 right-0 text-[11.5px] subtle" style={{ background: 'var(--bg)', paddingLeft: 8 }}>+{items.length - nFit}</div>
      )}
    </div>
  );
}

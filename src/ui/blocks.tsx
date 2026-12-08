// Piezas de composición: bloque con título, tarjeta de KPI y lista que muestra
// sólo los ítems que caben (así ninguna pestaña necesita desplazamiento).

import type { CSSProperties, ReactNode } from 'react';
import { Spark } from './charts';
import { useSize } from './useSize';
import type { Tono } from './catalog';

export function Blk({
  title, right, children, className = '', style, body = true,
}: { title: ReactNode; right?: ReactNode; children: ReactNode; className?: string; style?: CSSProperties; body?: boolean }) {
  return (
    <section className={`blk ${className}`} style={style}>
      <div className="blk-h">
        <h2>{title}</h2>
        {right && <div className="out">{right}</div>}
      </div>
      {body ? <div className="blk-b">{children}</div> : children}
    </section>
  );
}

export interface KpiTileProps {
  label: string;
  value: string;
  unit?: string;
  sub?: ReactNode;
  tone?: Tono;
  spark?: number[];
  sparkTone?: Tono;
  onClick?: () => void;
  title?: string;
}

export function KpiTile({ label, value, unit, sub, tone = '', spark, sparkTone, onClick, title }: KpiTileProps) {
  const inner = (
    <>
      <div className="t" title={label}>{label}</div>
      <div className="v">
        {value}
        {unit && <small>{unit}</small>}
      </div>
      {spark && spark.length > 1 && (
        <div className="sp">
          <Spark data={spark} tone={sparkTone ?? tone} w={46} h={18} />
        </div>
      )}
      <div className={`s ${tone}`}>{sub}</div>
    </>
  );
  return onClick ? (
    <button type="button" className="kpi" onClick={onClick} title={title ?? `${label}: ver gráfico`}>
      {inner}
    </button>
  ) : (
    <div className="kpi" title={title}>{inner}</div>
  );
}

/** Lista que renderiza sólo las filas que entran en el alto disponible. */
export function FitList<T>({ items, rowH, render, empty }: { items: T[]; rowH: number; render: (it: T, i: number) => ReactNode; empty?: ReactNode }) {
  const [ref, { h }] = useSize();
  const n = h ? Math.max(1, Math.floor(h / rowH)) : 0;
  return (
    <div ref={ref} className="fill" style={{ overflow: 'hidden' }}>
      <div className="rows">
        {items.length === 0 && empty}
        {items.slice(0, n).map((it, i) => render(it, i))}
      </div>
    </div>
  );
}

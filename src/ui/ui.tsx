import { createContext, useContext, useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { Kpi } from '../types';
import { polarityOf, deltaTone } from '../tone';
import { Sparkline } from './charts';

/** Modo «una pantalla»: en escritorio cada pestaña llena la ventana sin desplazarse. */
const FIT_QUERY = '(min-width: 1100px) and (min-height: 600px)';
export function useFitMode(): boolean {
  const [fit, setFit] = useState(() => (typeof window !== 'undefined' ? window.matchMedia(FIT_QUERY).matches : true));
  useEffect(() => {
    const mq = window.matchMedia(FIT_QUERY);
    const on = () => setFit(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return fit;
}
const FitCtx = createContext(false);

/**
 * Rejilla de una pestaña. En modo «una pantalla» usa áreas con filas en fr que
 * reparten exactamente el alto disponible; en pantallas chicas apila los paneles.
 */
export function TabGrid({ areas, cols, rows, children }: { areas: string[]; cols: string; rows: string; children: ReactNode }) {
  const fit = useFitMode();
  return (
    <FitCtx.Provider value={fit}>
      <div
        className={`tab-grid fade${fit ? ' fit' : ''}`}
        style={fit ? { gridTemplateAreas: areas.map((a) => `"${a}"`).join(' '), gridTemplateColumns: cols, gridTemplateRows: rows } : undefined}
      >
        {children}
      </div>
    </FitCtx.Provider>
  );
}

export function Area({ area, children, className = '', style }: { area: string; children: ReactNode; className?: string; style?: CSSProperties }) {
  const fit = useContext(FitCtx);
  return (
    <div className={`min-w-0 min-h-0 ${className}`} style={{ ...(fit ? { gridArea: area } : {}), ...style }}>
      {children}
    </div>
  );
}

interface PanelProps {
  area?: string;
  title: ReactNode;
  meta?: ReactNode;
  foot?: ReactNode;
  children: ReactNode;
  /** Alto mínimo cuando la pestaña se apila (pantallas chicas). */
  mh?: number;
  onTitle?: () => void;
  className?: string;
}

/** Panel sin caja: título con regla de tinta, cuerpo que llena el espacio y pie opcional. */
export function Panel({ area, title, meta, foot, children, mh, onTitle, className = '' }: PanelProps) {
  const fit = useContext(FitCtx);
  return (
    <section className={`panel ${className}`} style={{ ...(fit && area ? { gridArea: area } : {}), ...(mh ? ({ '--mh': `${mh}px` } as CSSProperties) : {}) }}>
      <div className="panel-h">
        <h2>{onTitle ? <button onClick={onTitle} title="Ampliar">{title}</button> : title}</h2>
        {meta && <span className="meta">{meta}</span>}
      </div>
      <div className="panel-b">{children}</div>
      {foot && <div className="panel-f">{foot}</div>}
    </section>
  );
}

export const TONE_CSS = { pos: 'var(--up)', neg: 'var(--dn)', neutral: 'var(--fg-2)', accent: 'var(--fg-2)' } as const;

/** Titular de la pestaña (sale del dato) y lectura redactada, con su fecha: los datos se actualizan solos y el texto no. */
export function Lead({ area, title, fecha, children }: { area: string; title: ReactNode; fecha?: string; children?: ReactNode }) {
  return (
    <Area area={area} className="lead">
      <h2>{title}</h2>
      {children && <p>{children}{fecha && <span className="subtle" style={{ whiteSpace: 'nowrap' }}> · {fecha}</span>}</p>}
    </Area>
  );
}

/** Indicador: etiqueta, valor, variación coloreada por polaridad y serie mínima (el detalle, al abrirlo). */
export function KpiTile({ k, onOpen, small, spark = true }: { k: Kpi; onOpen?: (k: Kpi) => void; small?: boolean; spark?: boolean }) {
  const tone = deltaTone(polarityOf(k.id), k.delta);
  const color = TONE_CSS[tone];
  return (
    <button className={`kpi${small ? ' sm' : ''}`} onClick={() => onOpen?.(k)} title={`${k.label}${k.extra?.label ? ` · ${k.extra.label} ${k.extra.value ?? ''}` : ''}: ver serie`}>
      <span className="t">
        <span>{k.label}</span>
        <span>{k.asof}</span>
      </span>
      <span className="min-w-0">
        <span className="v num">
          {k.fmt(k.value).replace(/^-/, '−')}
          {k.unit && <small>{k.unit}</small>}
        </span>
        <span className="s block">
          <span style={{ color: tone === 'neutral' ? 'var(--fg-2)' : color, fontWeight: 500 }}>{k.deltaLabel}</span>
        </span>
      </span>
      {spark && k.spark.length > 1 && <Sparkline data={k.spark} w={small ? 52 : 64} h={small ? 20 : 24} tone={tone === 'neutral' ? 'var(--fg)' : color} />}
    </button>
  );
}

/** Cifra suelta (sin serie) con la misma forma. */
export function StatTile({ label, value, unit, sub, tone, right, title }: { title?: string; label: string; value: ReactNode; unit?: string; sub?: ReactNode; tone?: 'pos' | 'neg' | 'neutral'; right?: ReactNode }) {
  return (
    <div className="kpi sm" style={{ cursor: 'default' }} title={title}>
      <span className="t">
        <span>{label}</span>
        <span>{right}</span>
      </span>
      <span className="min-w-0">
        <span className="v num">
          {value}
          {unit && <small>{unit}</small>}
        </span>
        {sub && (
          <span className="s block" style={tone && tone !== 'neutral' ? { color: TONE_CSS[tone] } : undefined}>
            {sub}
          </span>
        )}
      </span>
    </div>
  );
}

export function KpiRow({ children, n }: { children: ReactNode; n: number }) {
  return (
    <div className="kpi-row" style={{ '--n': n } as CSSProperties}>
      {children}
    </div>
  );
}

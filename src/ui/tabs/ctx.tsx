import type { DashboardData } from '../../useDashboardData';
import type { Kpi, Noticia } from '../../types';
import { toneOf } from '../catalog';
import type { KpiTileProps } from '../blocks';

export interface TabCtx {
  d: DashboardData;
  by: Record<string, Kpi>;
  /** Abre el visor del gráfico con ese id del catálogo. */
  open: (id: string) => void;
  openNews: (n: Noticia) => void;
  leidas: Set<string>;
  /** Ancla del calendario (hoy con la BDR en vivo; el corte con datos embebidos). */
  base: Date;
}

/** Props de tarjeta a partir de un KPI del tablero. */
export function tile(k: Kpi | undefined, open?: (id: string) => void, over: Partial<KpiTileProps> = {}): KpiTileProps | null {
  if (!k) return null;
  const tone = toneOf(k.id, k.delta);
  return {
    label: k.label,
    value: k.fmt(k.value),
    unit: k.unit && k.unit !== '%' ? k.unit : k.unit === '%' ? '%' : undefined,
    sub: (
      <>
        {k.deltaLabel} <span className="muted when">· {k.asof}</span>
      </>
    ),
    tone,
    spark: k.spark,
    onClick: open ? () => open(k.id) : undefined,
    title: `${k.label} · ${k.deltaLabel} · ${k.asof}${open ? ' · ver gráfico' : ''}`,
    ...over,
  };
}

// Formato es-BO: coma decimal, punto de miles y signo menos tipográfico.
import type { Periodicidad } from '../types';

export const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function nf(v: number, d = 1): string {
  if (!Number.isFinite(v)) return '—';
  const s = Math.abs(v).toLocaleString('es-BO', { minimumFractionDigits: d, maximumFractionDigits: d });
  return (v < 0 && Number(s.replace(/\./g, '').replace(',', '.')) !== 0 ? '−' : '') + s;
}
export const signed = (v: number, d = 1) => (v > 0 ? '+' : '') + nf(v, d);

/** Formateador por defecto según la magnitud típica de la serie. */
export function autoFmt(values: number[]): (v: number) => string {
  const max = Math.max(...values.map((x) => Math.abs(x)).filter(Number.isFinite), 0);
  const d = max >= 1000 ? 0 : max >= 100 ? 0 : max >= 10 ? 1 : 2;
  return (v) => nf(v, d);
}

export function parseISO(f: string): Date {
  const [y, m, d] = f.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

export function fechaCorta(f: string | Date, per?: Periodicidad): string {
  const d = typeof f === 'string' ? parseISO(f) : f;
  const y = d.getUTCFullYear();
  if (per === 'anual') return String(y);
  if (per === 'mensual' || per === 'trimestral' || per === 'semestral') return `${MESES[d.getUTCMonth()]} ${y}`;
  return `${d.getUTCDate()} ${MESES[d.getUTCMonth()]} ${y}`;
}

/** Fecha ISO → «8-dic-2026» */
export function fechaLarga(f: string): string {
  const d = parseISO(f);
  return `${d.getUTCDate()}-${MESES[d.getUTCMonth()]}-${d.getUTCFullYear()}`;
}

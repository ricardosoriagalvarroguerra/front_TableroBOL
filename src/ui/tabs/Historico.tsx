// Histórico: todas las series anuales de 2015 a hoy, una al lado de la otra.

import { Lead, TabGrid } from '../ui';
import { CORTO, G, frases, type TabCtx } from './common';

const COLS = 5;

export function Historico(ctx: TabCtx) {
  const { d, C } = ctx;
  const items = d.indicadores.filter((k) => C[k.id]?.anual);
  const filas = Math.ceil(items.length / COLS);
  const nombres = items.map((_, i) => `h${i}`);
  while (nombres.length < filas * COLS) nombres.push('.');
  const areas = [Array(COLS).fill('l').join(' '), ...Array.from({ length: filas }, (_, r) => nombres.slice(r * COLS, r * COLS + COLS).join(' '))];
  return (
    <TabGrid areas={areas} cols={`repeat(${COLS}, minmax(0, 1fr))`} rows={`auto repeat(${filas}, minmax(0, 1fr))`}>
      <Lead area="l" title="La década que agotó el tipo de cambio fijo" fecha={d.analisis.asof}>
        {frases(d.analisis.lecturas?.historico, 6).replace(/^Una década en una línea: las/, 'Las')}
      </Lead>
      {items.map((k, i) => {
        const h = k.historico ?? [];
        const u = h[h.length - 1];
        return <G key={k.id} ctx={ctx} id={k.id} area={`h${i}`} vista="anual" title={CORTO[k.id]} meta={u ? `${u.periodo} ${k.fmt(u.valor).replace(/^-/, '−')}${k.unit && k.unit.length < 6 && !k.unit.includes('1S') ? ' ' + k.unit : ''}` : undefined} mh={200} />;
      })}
    </TabGrid>
  );
}

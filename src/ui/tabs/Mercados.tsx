// Mercados: riesgo país, calificaciones y bonos soberanos.

import { useState } from 'react';
import { Area, KpiRow, KpiTile, Lead, Panel, StatTile, TabGrid } from '../ui';
import { ChartBody } from '../Viewer';
import { nf } from '../format';
import { G, frases, type TabCtx } from './common';

const RANGOS = [{ k: '6M', m: 6 }, { k: '1A', m: 12 }, { k: 'Todo', m: undefined }];

export function Mercados(ctx: TabCtx) {
  const { d, by, C, open } = ctx;
  const [rango, setRango] = useState('Todo');
  const m = d.mercados;
  const embi = by['embi'];
  const e = embi?.value ?? null;
  const fem = (o?: string) => (o && o !== '—' ? `perspectiva ${o.toLowerCase().replace(/o$/, 'a')}` : 'sin perspectiva');
  return (
    <TabGrid
      areas={['l l l', 'k k k', 'm m c', 'h b t']}
      cols="minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)"
      rows="auto auto minmax(0, 1.2fr) minmax(0, 1fr)"
    >
      <Lead area="l" title={e == null ? 'Mercados' : `Riesgo país en ${nf(e, 0)} pb: ${e < 400 ? 'el mercado vuelve a abrirse' : e > 700 ? 'el mercado sigue cerrado' : e > 600 ? 'más cerca de cerrar el mercado que de abrirlo' : 'a mitad de camino entre abrir y cerrar el mercado'}`} fecha={d.analisis.asof}>
        {d.analisis.kpiLecturas?.embi} {frases(d.analisis.lecturas?.mercados, 5).replace(/^El EMBI[^.]*\.\s*/, '')}
      </Lead>
      <Area area="k">
        <KpiRow n={(embi ? 1 : 0) + m.ratings.length}>
          {embi && <KpiTile k={{ ...embi, label: 'Riesgo país' }} small onOpen={() => open('embi')} />}
          {m.ratings.map((r) => <StatTile key={r.agencia} label={r.agencia} right={r.actualizado} value={r.rating} sub={fem(r.outlook)} />)}
        </KpiRow>
      </Area>
      {C['embi'] && (
        <Panel area="m" title="Riesgo país (EMBI)" onTitle={() => open('embi')} mh={320}
          meta={<span className="seg" role="group" aria-label="Rango">{RANGOS.map((r) => <button key={r.k} aria-pressed={rango === r.k} onClick={() => setRango(r.k)}>{r.k}</button>)}</span>}>
          <ChartBody def={C['embi']} vista="serie" meses={RANGOS.find((r) => r.k === rango)?.m} />
        </Panel>
      )}
      <G ctx={ctx} id="calificaciones" area="c" meta="fin de año" mh={300} />
      <G ctx={ctx} id="embi" area="h" vista="anual" title="Riesgo país a fin de año" meta="pb · 2015–hoy" mh={240} />
      <G ctx={ctx} id="bonos" area="b" meta="USD por 100 de valor nominal" mh={240} />
      <Panel area="t" title="Bonos soberanos" meta="último dato verificado" mh={170}>
        <table className="tbl">
          <thead><tr><th>Bono</th><th>Precio</th><th>Rendimiento</th><th>Spread, pb</th></tr></thead>
          <tbody>
            {m.bonos.map((b) => (
              <tr key={b.id}><td>{b.name}</td><td style={{ fontWeight: 600 }}>{nf(b.price, 2)}</td><td>{nf(b.yield, 1)}%</td><td>{nf(b.spread, 0)}</td></tr>
            ))}
            <tr><td>CDS a 5 años</td><td colSpan={3} className="subtle">{m.cds5y.value == null ? m.cds5y.note || 'sin mercado público líquido' : nf(m.cds5y.value, 0)}</td></tr>
          </tbody>
        </table>
      </Panel>
    </TabGrid>
  );
}

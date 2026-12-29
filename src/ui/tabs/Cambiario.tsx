// Cambiario: del dólar fijo a la unificación — cotizaciones, brecha, respaldo y cronología.

import { useState } from 'react';
import { Area, Lead, Panel, StatTile, TabGrid } from '../ui';
import { ChartBody, Leyenda } from '../Viewer';
import { nf } from '../format';
import { FitList, G, Kpis, frases, type TabCtx } from './common';
import { CAMBIARIO } from '../../data/mockData';

const RANGOS = [{ k: '3M', m: 3 }, { k: '6M', m: 6 }, { k: '1A', m: 12 }, { k: 'Todo', m: undefined }];

export function Cambiario(ctx: TabCtx) {
  const { d, by, C, open } = ctx;
  const [rango, setRango] = useState('Todo');
  const of = by['usdbob_oficial'];
  const pa = by['usdbob_paralelo'];
  const br = pa && of ? (pa.value / of.value - 1) * 100 : 0;
  const def = C['tc_oficial_paralelo'];
  const depre = of ? (of.value / CAMBIARIO.fijoValor - 1) * 100 : null;
  return (
    <TabGrid
      areas={['l l l', 'k k k', 'm m c', 'b r c']}
      cols="minmax(0, 1fr) minmax(0, 1fr) minmax(0, 0.95fr)"
      rows="auto auto minmax(0, 1.3fr) minmax(0, 1fr)"
    >
      <Lead area="l" title={Math.abs(br) <= 5 ? `Un solo mercado: Bs ${nf(of?.value ?? NaN, 2)} oficial y ${nf(pa?.value ?? NaN, 2)} paralelo` : `El dólar vuelve a tener dos precios: brecha de ${nf(br, 1)}%`} fecha={d.analisis.asof}>
        {frases(d.analisis.lecturas?.cambiario, 2)}
      </Lead>
      <Area area="k">
        <Kpis ctx={ctx} ids={['usdbob_oficial', 'usdbob_paralelo', 'brecha', 'rin', 'cobertura_importaciones']}
          extra={[<StatTile key="dep" label="Dólar vs fijo de 6,96" value={depre == null ? 's/d' : `+${nf(depre, 1)}`} unit="%" sub="desde el 26-jun-2026" />]} />
      </Area>
      {def && (
        <Panel area="m" title="Dólar oficial y paralelo" onTitle={() => open('tc_oficial_paralelo')} mh={320}
          meta={<span className="seg" role="group" aria-label="Rango">{RANGOS.map((r) => <button key={r.k} aria-pressed={rango === r.k} onClick={() => setRango(r.k)}>{r.k}</button>)}</span>}>
          <div className="flex flex-col gap-1.5 absolute inset-0">
            <Leyenda series={def.serie!.series} />
            <div className="relative flex-1 min-h-0"><ChartBody def={def} vista="serie" meses={RANGOS.find((r) => r.k === rango)?.m} /></div>
          </div>
        </Panel>
      )}
      <G ctx={ctx} id="brecha" area="b" title="Brecha cambiaria" meta="paralelo ÷ oficial − 1, %" vista="serie" mh={230} />
      <G ctx={ctx} id="cobertura_importaciones" area="r" title="Reservas en meses de importación" meta="cierre de período" vista="serie" mh={230} />
      <Area area="c" className="flex flex-col gap-5">
        <G ctx={ctx} id="rin_composicion" className="flex-none h-[104px]" mh={104} />
        <Panel title="Cronología del régimen" meta="2026" className="flex-1" mh={300}>
          <FitList
            items={[...CAMBIARIO.hitos].reverse()}
            rowH={34}
            render={(h) => (
              <div key={h.etiqueta + h.titulo} className="py-1.5 text-[13px] leading-snug flex gap-3">
                <span className="subtle num shrink-0" style={{ width: 44 }}>{h.etiqueta}</span>
                <span>{h.titulo}</span>
              </div>
            )}
          />
        </Panel>
      </Area>
    </TabGrid>
  );
}

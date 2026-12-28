// Fiscal y deuda: resultado, deuda interna y externa, pagos y programa con el FMI.

import { Area, Lead, Panel, StatTile, TabGrid } from '../ui';
import { nf } from '../format';
import { META_FISCAL } from '../../analytics';
import { FitList, G, Kpis, type TabCtx } from './common';

export function Fiscal(ctx: TabCtx) {
  const { d, by } = ctx;
  const f = by['fiscal'];
  const ex = d.externo;
  const an = ex.analitica;
  const sem = d.analisis.semaforo.find((s) => s.id === 'fiscal');
  const filas: [string, string, string?][] = [
    ['Programa con el FMI', an.fmiMonto != null ? `USD ${nf(an.fmiMonto, 0)} M` : 's/d', an.fmiEstado ?? undefined],
    ['Diésel', ex.combustibles.diesel != null ? `Bs ${nf(ex.combustibles.diesel, 2)}` : 's/d', 'precio de fórmula, por litro'],
    ['Gasolina especial', ex.combustibles.especial != null ? `Bs ${nf(ex.combustibles.especial, 2)}` : 's/d', 'subsidiada, por litro'],
    ['Gasolina premium', ex.combustibles.premium != null ? `Bs ${nf(ex.combustibles.premium, 2)}` : 's/d', 'por litro'],
  ];
  return (
    <TabGrid
      areas={['l l l', 'k k k', 'f d s', 'e x p']}
      cols="minmax(0, 1.1fr) minmax(0, 1.1fr) minmax(0, 1fr)"
      rows="auto auto minmax(0, 1fr) minmax(0, 1fr)"
    >
      <Lead area="l" title={f ? `Déficit de ${nf(Math.abs(f.value), 1)}% del PIB (${f.asof}) frente a una meta de ${nf(Math.abs(META_FISCAL), 1)}% para 2026` : 'Cuentas públicas'} fecha={d.analisis.asof}>
        {sem?.lectura} {d.analisis.kpiLecturas?.deuda_publica}
      </Lead>
      <Area area="k">
        <Kpis ctx={ctx} ids={['fiscal', 'deuda_publica', 'deuda_externa']}
          extra={[
            <StatTile key="s26" label="Servicio de deuda 2026" value={nf(ex.servicio.y2026 ?? NaN, 0)} unit="M USD" sub="capital más intereses" />,
            <StatTile key="s27" label="Servicio de deuda 2027" value={nf(ex.servicio.y2027 ?? NaN, 0)} unit="M USD" sub={`2028: ${nf(ex.servicio.y2028 ?? NaN, 0)}`} />,
          ]} />
      </Area>
      <G ctx={ctx} id="fiscal" area="f" vista="anual" mh={260} />
      <G ctx={ctx} id="deuda_publica" area="d" vista="anual" mh={260} />
      <G ctx={ctx} id="servicio_deuda" area="s" meta="M USD · capital más intereses" vista="anual" mh={230} />
      <G ctx={ctx} id="deuda_externa" area="e" vista="anual" mh={240} />
      <G ctx={ctx} id="region_fiscal" area="x" mh={300} />
      <Panel area="p" title="FMI y combustibles" meta={d.analisis.asof} mh={210}>
        <FitList
          items={filas}
          rowH={48}
          render={([k, v, sub]) => (
            <div key={k} className="row" title={k === 'Programa con el FMI' ? an.fmiNota : ex.combustibles.nota}>
              <span className="min-w-0"><span className="block">{k}</span>{sub && <span className="block text-[11.5px] subtle">{sub}</span>}</span>
              <span className="v">{v}</span>
            </div>
          )}
        />
      </Panel>
    </TabGrid>
  );
}

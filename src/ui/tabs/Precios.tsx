// Precios y actividad: inflación, crecimiento, empleo y condiciones sociales.

import { Area, Lead, TabGrid } from '../ui';
import { G, Kpis, type TabCtx } from './common';

export function Precios(ctx: TabCtx) {
  const { by, d } = ctx;
  const [ipc, pib] = [by['ipc'], by['pib']];
  const L = d.analisis.kpiLecturas ?? {};
  const v = (k?: typeof ipc) => (k ? k.fmt(k.value).replace(/^-/, '−') : 's/d');
  return (
    <TabGrid
      areas={['l l l', 'k k k', 'i m p', 'd h s']}
      cols="minmax(0, 1.25fr) minmax(0, 1fr) minmax(0, 1fr)"
      rows="auto auto minmax(0, 1fr) minmax(0, 1fr)"
    >
      <Lead area="l" title={`Inflación de ${v(ipc)}% y PIB en ${v(pib)}%: se ajusta con ${(pib?.value ?? 0) < 0 ? 'recesión' : 'crecimiento'}`} fecha={d.analisis.asof}>
        {L.ipc} {L.pib}
      </Lead>
      <Area area="k"><Kpis ctx={ctx} ids={['ipc', 'ipc_mensual', 'pib', 'desempleo', 'pobreza', 'salario_minimo']} /></Area>
      <G ctx={ctx} id="ipc" area="i" vista="serie" meta="% interanual · 2018–hoy" mh={260} />
      <G ctx={ctx} id="ipc_mensual" area="m" vista="serie" meses={18} meta="% · últimos 18 meses" mh={240} />
      <G ctx={ctx} id="pib" area="p" vista="anual" meta="% anual · 2015–hoy" mh={240} />
      <G ctx={ctx} id="pobreza" area="d" vista="anual" mh={240} />
      <G ctx={ctx} id="desempleo" area="h" vista="anual" mh={240} />
      <G ctx={ctx} id="salario_minimo" area="s" vista="anual" mh={240} />
    </TabGrid>
  );
}

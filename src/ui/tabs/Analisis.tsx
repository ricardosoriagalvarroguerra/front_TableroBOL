// Análisis: derivados calculados, hoy frente a su historia, proyecciones por
// fuente, escenarios 2027 y riesgos u oportunidades.

import { useMemo } from 'react';
import { Area, KpiRow, Lead, Panel, StatTile, TabGrid } from '../ui';
import { nf } from '../format';
import { derivados } from '../../analytics';
import { CAMBIARIO } from '../../data/mockData';
import { FitList, G, type TabCtx } from './common';

const PESO = { alto: 3, medio: 2, bajo: 1 } as const;

export function Analisis(ctx: TabCtx) {
  const { d } = ctx;
  const Z = d.analisis;
  const der = useMemo(() => derivados(d.indicadores, d.externo, CAMBIARIO), [d.indicadores, d.externo]);
  const factores = useMemo(
    () => [...Z.riesgos].sort((a, b) => (a.tipo === b.tipo ? PESO[b.impacto] - PESO[a.impacto] : a.tipo === 'riesgo' ? -1 : 1)),
    [Z.riesgos],
  );
  const v26 = Z.proyecciones.map((p) => p.pib2026).filter((v): v is number => v != null);
  const caen = v26.filter((v) => v < 0).length;
  const base = Z.escenarios.find((e) => e.id === 'base');
  return (
    <TabGrid
      areas={['l l l', 'k k k', 'h p r', 'h i e']}
      cols="minmax(0, 1.1fr) minmax(0, 1fr) minmax(0, 1fr)"
      rows="auto auto minmax(0, 1.25fr) minmax(0, 1fr)"
    >
      <Lead area="l" title={v26.length ? `${caen} de ${v26.length} fuentes esperan que el PIB caiga en 2026; el rango va de ${nf(Math.min(...v26), 1)}% a ${nf(Math.max(...v26), 1)}%` : 'Análisis'} fecha={Z.asof}>
        {base && `Escenario más probable para 2027, «${base.nombre}» (${base.probabilidad}%): PIB ${base.pib2027 != null ? nf(base.pib2027, 1) + '%' : 's/d'} e inflación ${base.ipc2027 != null ? nf(base.ipc2027, 0) + '%' : 's/d'}. La probabilidad es juicio del tablero, no una estimación estadística.`}
      </Lead>
      <Area area="k">
        <KpiRow n={der.length}>
          {der.map((x) => (
            <StatTile key={x.id} title={`${x.formula}\n${x.lectura}`} label={x.label} value={x.value == null ? 's/d' : nf(x.value, 1)} unit={x.unit}
              tone={x.estado === 'pos' ? 'pos' : x.estado === 'neg' ? 'neg' : 'neutral'} sub={x.estado === 'pos' ? 'holgado' : x.estado === 'neg' ? 'frágil' : 'en vigilancia'} />
          ))}
        </KpiRow>
      </Area>
      <G ctx={ctx} id="hoy_vs_historia" area="h" meta="desvíos estándar vs 2015–2025" mh={460} />
      <G ctx={ctx} id="proy_pib" area="p" meta="punto 2026 · anillo 2027" mh={270} />
      <G ctx={ctx} id="proy_ipc" area="i" meta="punto 2026 · anillo 2027" mh={190} />
      <Panel area="r" title="Riesgos y oportunidades" meta={`${factores.length} factores`} mh={340}>
        <FitList
          items={factores}
          rowH={31}
          render={(r) => (
            <div key={r.titulo} className="row" title={`${r.detalle} · ${r.horizonte}`}>
              <span className="k"><i className="dot mr-2" style={{ background: r.tipo === 'riesgo' ? 'var(--dn)' : 'var(--up)' }} />{r.titulo}</span>
              <span className="subtle shrink-0">{r.impacto}</span>
            </div>
          )}
        />
      </Panel>
      <G ctx={ctx} id="escenarios" area="e" meta="probabilidad subjetiva" mh={190} />
    </TabGrid>
  );
}

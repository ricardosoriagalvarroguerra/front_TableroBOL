// Externo: comercio, precios de exportación, cuenta corriente y energía.

import { Area, Lead, Panel, StatTile, TabGrid } from '../ui';
import { Sparkline } from '../charts';
import { nf } from '../format';
import { HISTORY } from '../../data/series';
import { FitList, G, Kpis, frases, type TabCtx } from './common';

export function Externo(ctx: TabCtx) {
  const { d, by, open } = ctx;
  const ex = d.externo;
  const an = ex.analitica;
  const anual = by['balanza_saldo']?.historico;
  const acum = anual?.[anual.length - 1];
  const expo = by['exportaciones'];
  return (
    <TabGrid
      areas={['l l l', 'k k k', 'e b p', 'c g p']}
      cols="minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)"
      rows="auto auto minmax(0, 1fr) minmax(0, 1fr)"
    >
      <Lead area="l" title={acum && expo ? `${acum.valor >= 0 ? 'Superávit' : 'Déficit'} comercial de USD ${nf(Math.abs(acum.valor), 0)} M en ${expo.asof}, con exportaciones ${expo.deltaLabel}` : 'Sector externo'} fecha={d.analisis.asof}>
        {frases(d.analisis.lecturas?.externo, 3).replace(/^Superávit[^.]*(?:\.\d+[^.]*)*\.\s*/, '')}
      </Lead>
      <Area area="k">
        <Kpis ctx={ctx} ids={['exportaciones', 'balanza_saldo', 'cuenta_corriente', 'gas']}
          extra={[
            <StatTile key="g" label="Exportación de gas" right={an.gasExportPeriodo} value={nf(an.gasExportUsd ?? NaN, 0)} unit="M USD" sub={an.gasExportVar != null ? `${an.gasExportVar > 0 ? '+' : ''}${nf(an.gasExportVar, 1)}% i/a` : undefined} tone={(an.gasExportVar ?? 0) < 0 ? 'neg' : 'pos'} />,
            <StatTile key="r" label="Remesas recibidas" right={an.remesasPeriodo} value={nf(an.remesasUsd ?? NaN, 0)} unit="M USD" sub="transferencias familiares" />,
          ]} />
      </Area>
      <G ctx={ctx} id="exportaciones" area="e" vista="anual" mh={250} />
      <G ctx={ctx} id="balanza_saldo" area="b" title="Saldo comercial mensual" vista="serie" meses={24} meta="M USD · 24 meses" mh={250} />
      <G ctx={ctx} id="cuenta_corriente" area="c" vista="anual" mh={240} />
      <G ctx={ctx} id="gas" area="g" vista="anual" title="Producción de gas" mh={240} />
      <Panel area="p" title="Precios de exportación" meta="variación mensual" mh={420}>
        <FitList
          items={ex.commodities}
          rowH={66}
          render={(c) => {
            const h = c.history?.length ? c.history : HISTORY[c.id] ?? [];
            const dd = c.value >= 1000 ? 0 : c.value >= 100 ? 1 : 2;
            const t = c.chgMensual == null || c.polarity === 'none' || !c.chgMensual ? 'var(--fg-2)' : c.chgMensual > 0 === (c.polarity === 'up') ? 'var(--up)' : 'var(--dn)';
            return (
              <button key={c.id} className="w-full text-left grid items-center gap-3 py-[15px]" onClick={() => open(`com_${c.id}`)} title={`${c.label} · ${c.source} · ${c.asof}`}
                style={{ gridTemplateColumns: 'minmax(0,1fr) 92px 72px 58px', background: 'none', border: 0, borderBottom: '1px solid var(--line)', cursor: 'pointer' }}>
                <span className="min-w-0"><span className="block text-[13px] truncate">{c.label}</span><span className="block text-[11.5px] subtle">{c.unit}</span></span>
                <Sparkline data={h.slice(-60).map((p) => p.v)} tone={t} w={92} h={28} />
                <span className="num text-right font-semibold text-[13px]">{nf(c.value, dd)}</span>
                <span className="num text-right text-[12.5px]" style={{ color: t }}>{c.chgMensual == null ? 's/d' : `${c.chgMensual > 0 ? '+' : ''}${nf(c.chgMensual, 1)}%`}</span>
              </button>
            );
          }}
        />
      </Panel>
    </TabGrid>
  );
}

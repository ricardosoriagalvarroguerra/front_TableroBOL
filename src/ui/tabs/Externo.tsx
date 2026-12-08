// Pestaña Externo y deuda: comercio, precios de exportación, deuda externa,
// servicio de la deuda, combustibles y programa con el FMI.

import { useMemo } from 'react';
import { Blk, KpiTile } from '../blocks';
import { BarChart, Spark, TimeChart } from '../charts';
import { asBarsFromSerie } from '../catalog';
import { nf } from '../format';
import { tile, type TabCtx } from './ctx';
import { HISTORY } from '../../data/series';

export function Externo({ d, by, open }: TabCtx) {
  const ex = d.externo;
  const an = ex.analitica;
  const sal = by['balanza_saldo'];
  const balanza = useMemo(() => asBarsFromSerie((sal?.history ?? []).slice(-24)), [sal]);
  const deuda = by['deuda_externa'];

  const tiles = [
    tile(by['exportaciones'], open, { label: 'Exportaciones acum.' }),
    tile(sal, open, { label: `Saldo comercial · ${ex.balanza.periodo.split(' ')[0]}` }),
    {
      label: 'Exportación de gas',
      value: an.gasExportUsd == null ? '—' : nf(an.gasExportUsd, 0),
      unit: 'M USD',
      tone: (an.gasExportVar ?? 0) < 0 ? ('dn' as const) : ('up' as const),
      sub: <>{an.gasExportVar != null ? `${an.gasExportVar > 0 ? '+' : ''}${nf(an.gasExportVar, 1)}% a/a` : ''} <span className="muted when">· {an.gasExportPeriodo}</span></>,
    },
    tile(deuda, open, { label: 'Deuda externa pública' }),
    {
      label: 'Servicio de deuda 2027',
      value: nf(ex.servicio.y2027 ?? 0, 0),
      unit: 'M USD',
      tone: '' as const,
      sub: <span className="muted">2026: {nf(ex.servicio.y2026 ?? 0, 0)} · 2028: {nf(ex.servicio.y2028 ?? 0, 0)}</span>,
      onClick: () => open('servicio_deuda'),
    },
    {
      label: 'Remesas recibidas',
      value: an.remesasUsd == null ? '—' : nf(an.remesasUsd, 0),
      unit: 'M USD',
      tone: '' as const,
      sub: <span className="muted">{an.remesasPeriodo}</span>,
    },
  ];

  return (
    <div className="grid-v" style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gridTemplateRows: 'auto minmax(0, 1.15fr) minmax(0, 0.85fr)' }}>
      <div className="kpis" style={{ gridColumn: '1 / -1', ['--n' as string]: tiles.length }}>
        {tiles.map((t) => t && <KpiTile key={t.label} {...t} />)}
      </div>

      <Blk
        title="Saldo comercial mensual · 24 meses"
        right={<><span className="key"><span><i className="b" style={{ background: 'var(--up)' }} />superávit</span><span><i className="b" style={{ background: 'var(--dn)' }} />déficit</span></span><button className="linkbtn" onClick={() => open('balanza_saldo')}>Ampliar</button></>}
        style={{ gridColumn: '1 / 8', gridRow: '2 / 3' }}
        className="tall"
      >
        <BarChart data={balanza} fmt={(v) => nf(v, 0)} unit="M USD" signPol="up" />
      </Blk>

      <Blk title="Precios de exportación" right={<span>Δ mes</span>} style={{ gridColumn: '8 / 13', gridRow: '2 / 3' }} body={false}>
        <div className="rows min-h-0 overflow-hidden">
          {ex.commodities.map((c) => {
            const h = c.history?.length ? c.history : HISTORY[c.id] ?? [];
            const dd = c.value >= 1000 ? 0 : c.value >= 100 ? 1 : 2;
            const tono = c.chgMensual == null || c.polarity === 'none' ? '' : (c.chgMensual > 0) === (c.polarity === 'up') ? 'up' : 'dn';
            return (
              <button key={c.id} className="row" style={{ gridTemplateColumns: 'minmax(0,1fr) 70px auto 64px', padding: '7px 0' }} onClick={() => open(`com_${c.id}`)} title={`${c.label} · ${c.source} · ${c.asof}`}>
                <span className="m">{c.label} <span className="muted text-[12px]">{c.unit}</span></span>
                <Spark data={h.slice(-60).map((p) => p.v)} tone={tono} h={20} />
                <span className="num font-semibold">{nf(c.value, dd)}</span>
                <span className={`num text-right text-[12.5px] ${tono}`}>{c.chgMensual == null ? '—' : `${c.chgMensual > 0 ? '+' : ''}${nf(c.chgMensual, 1)}%`}</span>
              </button>
            );
          })}
        </div>
      </Blk>

      <Blk title="Deuda externa pública · % PIB" right={<button className="linkbtn" onClick={() => open('deuda_externa')}>Ampliar</button>} style={{ gridColumn: '1 / 5', gridRow: '3 / 4' }} className="tall">
        <TimeChart series={[{ id: 'de', label: 'Deuda externa', data: deuda?.history ?? [] }]} fmt={(v) => nf(v, 1)} unit="% PIB" per="trimestral" />
      </Blk>

      <Blk title="Servicio de la deuda · M USD" style={{ gridColumn: '5 / 8', gridRow: '3 / 4' }} className="tall">
        <BarChart data={[{ label: '2026', v: ex.servicio.y2026 ?? 0 }, { label: '2027', v: ex.servicio.y2027 ?? 0, hi: true }, { label: '2028', v: ex.servicio.y2028 ?? 0 }]} fmt={(v) => nf(v, 0)} unit="M USD" showValues />
      </Blk>

      <Blk title="Combustibles y FMI" style={{ gridColumn: '8 / 13', gridRow: '3 / 4' }} body={false}>
        <div className="flex flex-col gap-3 min-h-0 overflow-hidden">
          <div className="grid grid-cols-3 gap-3">
            {([['Especial', ex.combustibles.especial], ['Premium', ex.combustibles.premium], ['Diésel', ex.combustibles.diesel]] as const).map(([l, v]) => (
              <div key={l}>
                <div className="lbl">{l}</div>
                <div className="num text-[20px] font-semibold">{v == null ? '—' : nf(v, 2)} <small className="muted text-[12px] font-medium">Bs/l</small></div>
              </div>
            ))}
          </div>
          <div className="text-[13px] fg2 clamp2" title={ex.combustibles.nota}>{ex.combustibles.nota}</div>
          <div className="flex items-baseline gap-3 pt-2 border-t" style={{ borderColor: 'var(--line)' }}>
            <span className="lbl">FMI</span>
            <span className="text-[13px] font-semibold">{an.fmiEstado}</span>
            {an.fmiMonto != null && <span className="num text-[13px]">~USD {nf(an.fmiMonto, 0)} M</span>}
          </div>
          <div className="text-[13px] fg2 clamp2" title={an.fmiNota}>{an.fmiNota}</div>
        </div>
      </Blk>
    </div>
  );
}

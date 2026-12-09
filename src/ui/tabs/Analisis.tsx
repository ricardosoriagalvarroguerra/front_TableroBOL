// Pestaña Análisis: derivados calculados, proyecciones de consenso, escenarios
// 2027 y riesgos/oportunidades. Sin párrafos: el detalle va en el tooltip.

import { useMemo } from 'react';
import { Blk, FitList, KpiTile } from '../blocks';
import { BarChart } from '../charts';
import { nf } from '../format';
import { derivados } from '../../analytics';
import { CAMBIARIO } from '../../data/mockData';
import type { TabCtx } from './ctx';
import type { RiesgoItem } from '../../types';

const cell = (v: number | null, d = 1) => (v == null ? <span className="muted">—</span> : nf(v, d));
const IMPACTO = { alto: 3, medio: 2, bajo: 1 } as const;

export function Analisis({ d, open }: TabCtx) {
  const der = useMemo(() => derivados(d.indicadores, d.externo, CAMBIARIO), [d.indicadores, d.externo]);
  const pr = d.analisis.proyecciones;
  const rango = (k: 'pib2026' | 'pib2027' | 'ipc2026' | 'ipc2027' | 'tc2026' | 'fiscal2026') => {
    const vs = pr.map((p) => p[k]).filter((v): v is number => v != null);
    return vs.length ? (vs.length === 1 ? nf(vs[0], 1) : `${nf(Math.min(...vs), 1)} a ${nf(Math.max(...vs), 1)}`) : '—';
  };
  const bol = (id: string) =>
    (d.region.datos[id]?.BOL ?? []).filter((p) => p.anio >= 2015 && p.anio <= 2027).map((p) => ({ label: `’${String(p.anio).slice(2)}`, v: p.valor, proj: p.proyeccion, hi: p.anio === 2026 }));
  const pib = bol('NGDP_RPCH');
  const ipc = bol('PCPIEPCH');
  const riesgos = d.analisis.riesgos.filter((r) => r.tipo === 'riesgo').sort((a, b) => IMPACTO[b.impacto] - IMPACTO[a.impacto]);
  const oport = d.analisis.riesgos.filter((r) => r.tipo === 'oportunidad').sort((a, b) => IMPACTO[b.impacto] - IMPACTO[a.impacto]);

  const Item = ({ r }: { r: RiesgoItem }) => (
    <div className="row" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }} title={`${r.detalle} · ${r.horizonte}`}>
      <span className="m">{r.titulo}</span>
      <span className={`pips ${r.tipo === 'riesgo' ? 'dn' : 'up'}`} aria-label={`impacto ${r.impacto}`}>
        {[1, 2, 3].map((i) => <i key={i} className={i <= IMPACTO[r.impacto] ? 'on' : ''} />)}
      </span>
    </div>
  );

  return (
    <div className="grid-v" style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gridTemplateRows: 'auto minmax(0, 1.15fr) minmax(0, 0.85fr)' }}>
      <div className="kpis" style={{ gridColumn: '1 / -1', ['--n' as string]: der.length }}>
        {der.map((x) => (
          <KpiTile
            key={x.id}
            label={x.label}
            value={x.value == null ? '—' : nf(x.value, 1)}
            unit={x.unit}
            tone={x.estado === 'pos' ? 'up' : x.estado === 'neg' ? 'dn' : ''}
            sub={<span className={x.estado === 'pos' ? 'up' : x.estado === 'neg' ? 'dn' : 'muted'}>{x.estado === 'pos' ? 'holgado' : x.estado === 'neg' ? 'frágil' : 'en vigilancia'}</span>}
            title={`${x.formula}\n${x.lectura}`}
          />
        ))}
      </div>

      <Blk
        title="Proyecciones de consenso"
        right={<button className="linkbtn" onClick={() => open('proy_pib')}>Ver gráfico</button>}
        style={{ gridColumn: '1 / 7', gridRow: '2 / 3' }}
        body={false}
      >
        <div className="min-h-0 overflow-hidden">
          <table className="tbl" title="PIB e IPC en %, fiscal en % del PIB · «—» sin dato publicado">
            <thead>
              <tr>
                <th>Fuente</th>
                <th>PIB 26</th>
                <th>PIB 27</th>
                <th>IPC 26</th>
                <th>IPC 27</th>
                <th>Fiscal 26</th>
              </tr>
            </thead>
            <tbody>
              {pr.map((p) => (
                <tr key={p.fuente}>
                  <td>
                    {p.fuente} <span className="muted text-[12px]">{p.fecha}</span>
                  </td>
                  <td className={p.pib2026 != null && p.pib2026 < 0 ? 'dn' : ''}>{cell(p.pib2026)}</td>
                  <td className={p.pib2027 != null && p.pib2027 < 0 ? 'dn' : ''}>{cell(p.pib2027)}</td>
                  <td>{cell(p.ipc2026)}</td>
                  <td>{cell(p.ipc2027)}</td>
                  <td>{cell(p.fiscal2026)}</td>
                </tr>
              ))}
              <tr>
                <td className="strong">Rango</td>
                <td className="strong">{rango('pib2026')}</td>
                <td className="strong">{rango('pib2027')}</td>
                <td className="strong">{rango('ipc2026')}</td>
                <td className="strong">{rango('ipc2027')}</td>
                <td className="strong">{rango('fiscal2026')}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Blk>

      <Blk
        title="PIB real · FMI"
        right={<><span>% anual · hueco = proyección</span><button className="linkbtn" onClick={() => open('reg_NGDP_RPCH')}>Ampliar</button></>}
        style={{ gridColumn: '1 / 4', gridRow: '3 / 4' }}
        className="tall"
      >
        <BarChart data={pib} fmt={(v) => nf(v, 1)} unit="%" signPol="up" />
      </Blk>
      <Blk
        title="Inflación dic/dic · FMI"
        right={<button className="linkbtn" onClick={() => open('reg_PCPIEPCH')}>Ampliar</button>}
        style={{ gridColumn: '4 / 7', gridRow: '3 / 4' }}
        className="tall"
      >
        <BarChart data={ipc} fmt={(v) => nf(v, 1)} unit="%" />
      </Blk>

      <Blk title="Escenarios 2027" right={<span>probabilidad subjetiva</span>} style={{ gridColumn: '7 / 13', gridRow: '2 / 3' }} body={false}>
        <div className="grid grid-cols-3 gap-5 min-h-0 overflow-hidden content-start">
          {d.analisis.escenarios.map((e) => {
            const tono = e.id === 'optimista' ? 'up' : e.id === 'riesgo' ? 'dn' : '';
            return (
              <div key={e.id} title={`${e.narrativa}\nGatillos: ${e.gatillos.join(' · ')}`}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[14px] font-semibold ell">{e.nombre}</span>
                  <span className={`num text-[20px] font-semibold ${tono}`}>{e.probabilidad}%</span>
                </div>
                <div className="hbar mt-1.5">
                  <span style={{ width: `${e.probabilidad}%`, background: tono === 'up' ? 'var(--up)' : tono === 'dn' ? 'var(--dn)' : 'var(--fg)' }} />
                </div>
                <div className="mt-1.5 text-[12.5px] muted num">
                  PIB {e.pib2027 == null ? '—' : `${nf(e.pib2027, 1)}%`} · IPC {e.ipc2027 == null ? '—' : `${nf(e.ipc2027, 0)}%`}
                </div>
                <ul className="text-[12.5px] fg2 mt-1 mb-0 pl-0 list-none">
                  {e.gatillos.slice(0, 3).map((g) => <li key={g} className="ell">· {g}</li>)}
                </ul>
              </div>
            );
          })}
        </div>
      </Blk>

      <Blk title="Riesgos" right={<span>impacto</span>} style={{ gridColumn: '7 / 10', gridRow: '3 / 4' }}>
        <FitList items={riesgos} rowH={32} render={(r) => <Item key={r.titulo} r={r} />} />
      </Blk>
      <Blk title="Oportunidades" right={<span>impacto</span>} style={{ gridColumn: '10 / 13', gridRow: '3 / 4' }}>
        <FitList items={oport} rowH={32} render={(r) => <Item key={r.titulo} r={r} />} />
      </Blk>
    </div>
  );
}

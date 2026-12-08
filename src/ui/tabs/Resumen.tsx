// Pestaña Resumen: la coyuntura en una pantalla — KPIs, lectura, semáforo,
// tipo de cambio, alertas, noticias y agenda.

import { useMemo } from 'react';
import { Blk, FitList, KpiTile } from '../blocks';
import { TimeChart } from '../charts';
import { MESES, nf } from '../format';
import { tile, type TabCtx } from './ctx';
import type { Estado, Tendencia } from '../../types';

const ARROW: Record<Tendencia, string> = { mejora: '↗', estable: '→', empeora: '↘' };
const tonoEstado = (e: Estado) => (e === 'pos' ? 'up' : e === 'neg' ? 'dn' : '');

export function Resumen({ d, by, open, openNews, leidas, base }: TabCtx) {
  const ids = ['usdbob_oficial', 'usdbob_paralelo', 'ipc', 'rin', 'embi', 'pib', 'exportaciones', 'fiscal'];
  const tiles = ids.map((id) => tile(by[id], open)).filter(Boolean);
  const t = d.analisis.tesis;

  const tc = useMemo(() => {
    const cut = (h = by['usdbob_oficial']?.history ?? []) => {
      const last = h.length ? Date.parse(h[h.length - 1].f) : 0;
      return h.filter((p) => Date.parse(p.f) >= last - 183 * 86_400_000);
    };
    return [
      { id: 'of', label: 'Oficial', data: cut(by['usdbob_oficial']?.history), color: 'var(--fg)' },
      { id: 'pa', label: 'Paralelo', data: cut(by['usdbob_paralelo']?.history), color: 'var(--up)', width: 1.4 },
    ];
  }, [by]);

  const eventos = useMemo(
    () =>
      [...d.eventos].sort((a, b) => a.d - b.d).map((e) => {
        const f = new Date(base.getTime() + e.d * 86_400_000);
        return { ...e, fecha: `${f.getDate()} ${MESES[f.getMonth()]}` };
      }),
    [d.eventos, base],
  );

  return (
    <div
      className="grid-v"
      style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gridTemplateRows: 'auto minmax(0, 1.15fr) minmax(0, 0.85fr)' }}
    >
      <div className="kpis" style={{ gridColumn: '1 / -1', ['--n' as string]: tiles.length }}>
        {tiles.map((p) => p && <KpiTile key={p.label} {...p} />)}
      </div>

      <div style={{ gridColumn: '1 / 5', gridRow: '2 / 4', display: 'flex', flexDirection: 'column', gap: 16, minHeight: 0 }}>
        <Blk title={`Lectura al ${d.analisis.asof}`} style={{ flex: 'none' }} body={false}>
          <div className="flex flex-col gap-3">
            <p className="m-0 text-[19px] leading-snug font-semibold clamp3" title={t.bajada}>{t.titulo}</p>
            <ul className="m-0 p-0 list-none flex flex-col gap-2">
              {t.puntos.slice(0, 3).map((p) => (
                <li key={p} className="text-[13.5px] fg2 clamp2 pl-3 relative" title={p}>
                  <span className="absolute left-0 muted">·</span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </Blk>

        <Blk title="Semáforo" right={<span>puntaje 1–5 · tendencia</span>} style={{ flex: '1 1 0' }} body={false}>
          <div className="grid min-h-0 overflow-hidden" style={{ gridAutoRows: 'minmax(0, 34px)', flex: '1 1 0' }}>
            {d.analisis.semaforo.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 border-b min-h-0" style={{ borderColor: 'var(--line)' }} title={`${s.ancla} — ${s.lectura}`}>
                <span className="text-[13px] ell">{s.dimension}</span>
                <span className="text-[12px] muted ell flex-1 text-right pr-2 hidden xl:inline">{s.ancla}</span>
                <span className="flex items-center gap-2 shrink-0">
                  <span className={`pips ${tonoEstado(s.estado)}`} aria-label={`${s.score} de 5`}>
                    {[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= s.score ? 'on' : ''} />)}
                  </span>
                  <span className={`text-[13px] w-3 text-center ${s.tendencia === 'mejora' ? 'up' : s.tendencia === 'empeora' ? 'dn' : 'muted'}`} aria-label={s.tendencia}>
                    {ARROW[s.tendencia]}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </Blk>
      </div>

      <Blk
        title="Tipo de cambio · 6 meses"
        right={
          <>
            <span className="key"><span><i />Oficial {by['usdbob_oficial'] && nf(by['usdbob_oficial'].value, 2)}</span><span><i style={{ background: 'var(--up)' }} />Paralelo {by['usdbob_paralelo'] && nf(by['usdbob_paralelo'].value, 2)}</span></span>
            <button className="linkbtn" onClick={() => open('tc_oficial_paralelo')}>Ampliar</button>
          </>
        }
        style={{ gridColumn: '5 / 10', gridRow: '2 / 3' }}
      >
        <TimeChart series={tc} fmt={(v) => nf(v, 2)} unit="Bs" per="diaria" />
      </Blk>

      <Blk title="Alertas" right={<span>reglas sobre el último dato</span>} style={{ gridColumn: '5 / 10', gridRow: '3 / 4' }}>
        <FitList
          items={d.alertas}
          rowH={34}
          empty={<p className="muted text-[13px]">Ninguna regla de alerta activa.</p>}
          render={(a) => {
            const can = a.indicador && by[a.indicador];
            return (
              <button key={a.id} className="row" style={{ gridTemplateColumns: 'auto auto minmax(0,1fr)' }} onClick={() => can && open(a.indicador!)} title={a.detalle} disabled={!can}>
                <span className={`dot ${a.nivel === 'alta' ? 'dn' : a.nivel === 'media' ? '' : ''}`} style={a.nivel === 'info' ? { background: 'var(--axis)' } : undefined} />
                <span className="font-semibold whitespace-nowrap">{a.titulo}</span>
                <span className="m muted">{a.detalle}</span>
              </button>
            );
          }}
        />
      </Blk>

      <Blk title="Noticias" right={<span>{d.noticias.length} titulares</span>} style={{ gridColumn: '10 / 13', gridRow: '2 / 3' }}>
        <FitList
          items={d.noticias}
          rowH={47}
          render={(n) => (
            <button key={n.id} className="row" style={{ gridTemplateColumns: 'minmax(0,1fr)', gap: 1, padding: '6px 0', opacity: leidas.has(n.id) ? 0.55 : 1 }} onClick={() => openNews(n)} title={n.titular}>
              <span className="k ell">{n.t.replace('−', 'hace ').replace(/h$/, ' h').replace(/d$/, ' d')} · {n.fuente}{n.breaking ? ' · destacada' : ''}</span>
              <span className="m">{n.titular}</span>
            </button>
          )}
        />
      </Blk>

      <Blk title="Agenda" right={<span>próximas semanas</span>} style={{ gridColumn: '10 / 13', gridRow: '3 / 4' }}>
        <FitList
          items={eventos}
          rowH={33}
          empty={<p className="muted text-[13px]">Sin eventos agendados.</p>}
          render={(e, i) => (
            <div key={i} className="row" title={`${e.title} · ${e.tag}`}>
              <span className="k" style={{ minWidth: 40 }}>{e.fecha}</span>
              <span className="m">{e.title}</span>
              <span className="r">{e.tag}</span>
            </div>
          )}
        />
      </Blk>
    </div>
  );
}

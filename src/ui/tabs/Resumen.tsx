// Resumen: la conclusión, siete indicadores y la coyuntura en seis paneles.

import { useMemo } from 'react';
import { Area, Lead, Panel, TabGrid } from '../ui';
import { MESES } from '../format';
import { FitList, G, Kpis, type TabCtx } from './common';

const UNA: React.CSSProperties = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };

export function Resumen(ctx: TabCtx) {
  const { d, by, open, openNews, leidas, base } = ctx;
  const t = d.analisis.tesis;
  const eventos = useMemo(
    () => [...d.eventos].sort((a, b) => a.d - b.d).map((e) => {
      const f = new Date(base.getTime() + e.d * 86_400_000);
      return { ...e, fecha: `${f.getUTCDate()} ${MESES[f.getUTCMonth()]}` };
    }),
    [d.eventos, base],
  );
  const lectura = useMemo(
    () => [
      ...d.alertas.filter((a) => a.nivel !== 'info').map((a) => ({ id: a.id, t: a.titulo, d: a.detalle, alta: a.nivel === 'alta', ind: a.indicador })),
      ...t.puntos.map((p) => ({ id: p, t: p, d: p, alta: null, ind: undefined })),
    ],
    [d.alertas, t.puntos],
  );
  return (
    <TabGrid
      areas={['l l l', 'k k k', 'c s n', 'r p a']}
      cols="minmax(0, 1.25fr) minmax(0, 1fr) minmax(0, 1fr)"
      rows="auto auto minmax(0, 1fr) minmax(0, 1fr)"
    >
      <Lead area="l" title={t.titulo} fecha={d.analisis.asof}>{t.bajada}</Lead>
      <Area area="k"><Kpis ctx={ctx} ids={['usdbob_oficial', 'ipc', 'pib', 'rin', 'balanza_saldo', 'fiscal', 'embi']} /></Area>
      <G ctx={ctx} id="tc_oficial_paralelo" area="c" meta="Bs por dólar · ago 2024–hoy" mh={280} />
      <G ctx={ctx} id="rin" area="r" vista="anual" mh={240} />
      <G ctx={ctx} id="semaforo" area="s" mh={300} />
      <Panel area="p" title="Lectura" meta={`${d.alertas.length} alertas`} mh={260}>
        <FitList
          items={lectura}
          rowH={31}
          render={(p) => {
            const abre = p.ind && by[p.ind];
            return (
              <div key={p.id} className="py-1.5 text-[13px] leading-snug" title={p.d} onClick={abre ? () => open(p.ind!) : undefined}
                style={{ color: p.alta == null ? 'var(--fg-2)' : 'var(--fg)', cursor: abre ? 'pointer' : undefined }}>
                {p.alta != null && <i className="dot mr-2" style={{ background: p.alta ? 'var(--dn)' : 'var(--fg-2)' }} />}
                {p.t}
              </div>
            );
          }}
        />
      </Panel>
      <Panel area="n" title="Noticias" meta={`${d.noticias.length} titulares`} mh={280}>
        <FitList
          items={d.noticias}
          rowH={48}
          render={(n) => (
            <button key={n.id} className="block w-full text-left py-1.5" onClick={() => openNews(n)} style={{ background: 'none', border: 0, borderBottom: '1px solid var(--line)', cursor: 'pointer', opacity: leidas.has(n.id) ? 0.55 : 1 }}>
              <span className="block text-[13px] leading-snug" style={UNA} title={n.titular}>{n.titular}</span>
              <span className="block text-[11.5px] subtle">{n.fuente} · {n.t.replace('−', 'hace ').replace(/h$/, ' h').replace(/d$/, ' d')}</span>
            </button>
          )}
        />
      </Panel>
      <Panel area="a" title="Agenda" meta="próximas semanas" mh={260}>
        <FitList
          items={eventos}
          rowH={31}
          empty={<p className="subtle text-[13px]">Sin eventos agendados.</p>}
          render={(e, i) => (
            <div key={i} className="row" title={`${e.title} · ${e.tag}`}>
              <span className="k">{e.title}</span>
              <span className="subtle num shrink-0">{e.fecha}</span>
            </div>
          )}
        />
      </Panel>
    </TabGrid>
  );
}

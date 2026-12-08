// Pestaña Mercados: riesgo país, bonos soberanos y calificaciones.

import { useMemo, useState } from 'react';
import { Blk, KpiTile } from '../blocks';
import { TimeChart } from '../charts';
import { notchLabel } from '../catalog';
import { nf } from '../format';
import { tile, type TabCtx } from './ctx';
import type { SeriePunto } from '../../types';

const RANGOS = [{ k: '3M', d: 95 }, { k: '1A', d: 370 }, { k: '3A', d: 1100 }, { k: 'Máx', d: 0 }];
const ESC = ['D', 'C', 'CC', 'CCC-', 'CCC', 'CCC+', 'B-', 'B', 'B+', 'BB-', 'BB', 'BB+'];
const MOO = ['', 'C', 'Ca', 'Caa3', 'Caa2', 'Caa1', 'B3', 'B2', 'B1', 'Ba3', 'Ba2', 'Ba1'];
const notch = (r: string | null) => {
  if (!r) return null;
  const s = r.replace('−', '-');
  const i = ESC.indexOf(s);
  return i >= 0 ? i : MOO.indexOf(s) > 0 ? MOO.indexOf(s) : null;
};

export function Mercados({ d, by, open }: TabCtx) {
  const [rango, setRango] = useState('1A');
  const m = d.mercados;
  const embi = by['embi'];
  const dias = RANGOS.find((r) => r.k === rango)?.d ?? 0;
  const serie = useMemo(() => {
    const h = embi?.history ?? m.embi.history ?? [];
    if (!dias) return h;
    const last = h.length ? Date.parse(h[h.length - 1].f) : 0;
    return h.filter((p) => Date.parse(p.f) >= last - dias * 86_400_000);
  }, [embi, m.embi.history, dias]);

  const hoy = new Date().toISOString().slice(0, 10);
  const califs = useMemo(() => {
    const rh = m.ratingsHistoria ?? [];
    const mk = (k: 'sp' | 'moodys' | 'fitch') =>
      rh.map((r) => ({ f: r.anio.includes('*') ? hoy : `${r.anio}-12-31`, v: notch(r[k]) })).filter((p): p is SeriePunto => p.v != null);
    return [
      { id: 'sp', label: 'S&P', data: mk('sp'), step: true },
      { id: 'mo', label: 'Moody’s', data: mk('moodys'), step: true, color: 'var(--up)', width: 1.4 },
      { id: 'fi', label: 'Fitch', data: mk('fitch'), step: true, color: 'var(--fg-3)', dash: true, width: 1.4 },
    ];
  }, [m.ratingsHistoria, hoy]);

  const rt = (a: string) => m.ratings.find((r) => r.agencia.toLowerCase().startsWith(a));
  const tiles = [
    tile(embi, open, { label: 'Riesgo país · EMBI' }),
    ...m.bonos.map((b) => ({
      label: b.name,
      value: nf(b.price, 2),
      unit: 'USD',
      tone: (b.chg > 0 ? 'up' : b.chg < 0 ? 'dn' : '') as 'up' | 'dn' | '',
      sub: <>rend. {nf(b.yield, 1)}% <span className="muted">· spread {nf(b.spread, 0)} pb</span></>,
      onClick: () => open('bonos'),
    })),
    ...(['fitch', 'moody', 's&p'] as const).map((a) => {
      const r = rt(a);
      const pos = r?.outlook?.toLowerCase().startsWith('positiv');
      const neg = r?.outlook?.toLowerCase().startsWith('negativ');
      return {
        label: r?.agencia ?? a,
        value: r?.rating ?? '—',
        tone: (pos ? 'up' : neg ? 'dn' : '') as 'up' | 'dn' | '',
        sub: <>{r?.outlook && r.outlook !== '—' ? `perspectiva ${r.outlook.toLowerCase().replace(/o$/, 'a')}` : 'sin perspectiva'} <span className="muted when">· {r?.actualizado}</span></>,
        onClick: () => open('calificaciones'),
      };
    }),
  ];

  return (
    <div className="grid-v" style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gridTemplateRows: 'auto minmax(0, 1.2fr) minmax(0, 0.8fr)' }}>
      <div className="kpis" style={{ gridColumn: '1 / -1', ['--n' as string]: tiles.length }}>
        {tiles.map((t) => t && <KpiTile key={t.label} {...t} />)}
      </div>

      <Blk
        title="Riesgo país (EMBI) · puntos básicos"
        right={
          <span className="seg" role="group" aria-label="Rango">
            {RANGOS.map((r) => <button key={r.k} aria-pressed={rango === r.k} onClick={() => setRango(r.k)}>{r.k}</button>)}
          </span>
        }
        style={{ gridColumn: '1 / 9', gridRow: '2 / 4' }}
        className="tall"
      >
        <TimeChart series={[{ id: 'embi', label: 'EMBI', data: serie }]} fmt={(v) => nf(v, 0)} unit="pb" per="diaria" endLabels refs={[{ v: 700, label: 'mercado cerrado ~700' }]} area />
      </Blk>

      <Blk title="Calificación soberana · fin de año" right={<button className="linkbtn" onClick={() => open('calificaciones')}>Ampliar</button>} style={{ gridColumn: '9 / 13', gridRow: '2 / 3' }} className="tall">
        <div className="fill" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="key mb-2">
            <span><i />S&P</span>
            <span><i style={{ background: 'var(--up)' }} />Moody’s</span>
            <span><i className="d" />Fitch</span>
          </div>
          <div className="relative flex-1 min-h-0">
            <TimeChart series={califs} fmt={notchLabel} per="anual" yDomain={[1, 11]} yTickFmt={notchLabel} />
          </div>
        </div>
      </Blk>

      <Blk title="Bonos soberanos" right={<span>último dato verificado</span>} style={{ gridColumn: '9 / 13', gridRow: '3 / 4' }} body={false}>
        <table className="tbl">
          <thead>
            <tr><th>Bono</th><th>Precio</th><th>Rend.</th><th>Spread</th></tr>
          </thead>
          <tbody>
            {m.bonos.map((b) => (
              <tr key={b.id}>
                <td>{b.name}</td>
                <td className="strong">{nf(b.price, 2)}</td>
                <td>{nf(b.yield, 1)}%</td>
                <td>{nf(b.spread, 0)}</td>
              </tr>
            ))}
            <tr>
              <td>CDS 5 años</td>
              <td colSpan={3} className="muted">{m.cds5y.value == null ? m.cds5y.note || 'sin mercado público líquido' : nf(m.cds5y.value, 0)}</td>
            </tr>
          </tbody>
        </table>
      </Blk>
    </div>
  );
}

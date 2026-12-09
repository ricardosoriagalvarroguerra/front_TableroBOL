// Pestaña Cambiario: cotizaciones, el gráfico oficial vs paralelo con rango,
// la brecha, la presión sobre las reservas y la cronología del régimen.

import { useMemo, useState } from 'react';
import { Blk, FitList, KpiTile } from '../blocks';
import { TimeChart } from '../charts';
import { Composicion } from '../catalog';
import { nf } from '../format';
import { tile, type TabCtx } from './ctx';
import { CAMBIARIO } from '../../data/mockData';
import type { SeriePunto } from '../../types';

const RANGOS = [{ k: '1M', d: 32 }, { k: '3M', d: 95 }, { k: '6M', d: 185 }, { k: '1A', d: 370 }, { k: 'Máx', d: 0 }];
const FLEX_INICIO = 9.73;

function recorte(s: SeriePunto[], dias: number) {
  if (!dias || s.length < 2) return s;
  const last = Date.parse(s[s.length - 1].f);
  const sub = s.filter((p) => Date.parse(p.f) >= last - dias * 86_400_000);
  return sub.length >= 2 ? sub : s;
}

export function Cambiario({ d, by, open }: TabCtx) {
  const [rango, setRango] = useState('6M');
  const of = by['usdbob_oficial'];
  const pa = by['usdbob_paralelo'];
  const br = by['brecha'];
  const dias = RANGOS.find((r) => r.k === rango)?.d ?? 0;

  const series = useMemo(
    () => [
      { id: 'of', label: 'Oficial (TCO)', data: recorte((of?.history ?? []).filter((p) => p.f >= '2024-06-01'), dias), color: 'var(--fg)' },
      { id: 'pa', label: 'Paralelo (P2P)', data: recorte((pa?.history ?? []).filter((p) => p.f >= '2024-06-01'), dias), color: 'var(--up)', width: 1.4 },
    ],
    [of, pa, dias],
  );
  const brecha = useMemo(() => [{ id: 'br', label: 'Brecha', data: recorte((br?.history ?? []).filter((p) => p.f >= '2026-06-29'), 0) }], [br]);

  const v = of?.value ?? 0;
  const vsFijo = (v / CAMBIARIO.fijoValor - 1) * 100;
  const desdeFlex = (v / FLEX_INICIO - 1) * 100;
  const ritmo = useMemo(() => {
    const h = of?.history ?? [];
    const ini = h.find((p) => p.f >= '2026-06-29');
    const fin = h[h.length - 1];
    if (!ini || !fin) return null;
    const sem = Math.max(1, (Date.parse(fin.f) - Date.parse(ini.f)) / (7 * 86_400_000));
    return ((fin.v / ini.v - 1) * 100) / sem;
  }, [of]);
  const p = CAMBIARIO.presion;
  const rz = d.mercados.reservas;

  const tiles = [
    tile(of, open, { label: 'Oficial · TCO' }),
    tile(pa, open, { label: 'Paralelo · P2P' }),
    tile(br, open, { label: 'Brecha', sub: <>paralelo ÷ oficial − 1 <span className="muted when">· {br?.asof}</span></> }),
    { label: 'vs fijo de 6,96', value: `+${nf(vsFijo, 1)}`, unit: '%', tone: 'dn' as const, sub: <span className="muted">depreciación desde jun-2026</span>, onClick: () => open('usdbob_oficial') },
    { label: 'Desde el 29-jun', value: `${desdeFlex >= 0 ? '+' : ''}${nf(desdeFlex, 1)}`, unit: '%', tone: (desdeFlex > 0 ? 'dn' : 'up') as 'dn' | 'up', sub: <span className="muted">arranque flexible en 9,73</span> },
    { label: 'Ritmo semanal', value: ritmo == null ? '—' : `${ritmo >= 0 ? '+' : ''}${nf(ritmo, 2)}`, unit: '%', tone: '' as const, sub: <span className="muted">promedio desde el 29-jun</span> },
  ];

  return (
    <div className="grid-v" style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gridTemplateRows: 'auto minmax(0, 1fr) minmax(0, 1fr)' }}>
      <div className="kpis" style={{ gridColumn: '1 / -1', ['--n' as string]: tiles.length }}>
        {tiles.map((t) => t && <KpiTile key={t.label} {...t} />)}
      </div>

      <Blk
        title="Oficial y paralelo · Bs por dólar"
        right={
          <>
            <span className="key"><span><i />Oficial</span><span><i style={{ background: 'var(--up)' }} />Paralelo</span></span>
            <span className="seg" role="group" aria-label="Rango">
              {RANGOS.map((r) => <button key={r.k} aria-pressed={rango === r.k} onClick={() => setRango(r.k)}>{r.k}</button>)}
            </span>
          </>
        }
        style={{ gridColumn: '1 / 9', gridRow: '2 / 4' }}
        className="tall"
      >
        <TimeChart series={series} fmt={(x) => nf(x, 2)} unit="Bs" per="diaria" refs={dias === 0 || dias > 200 ? [{ v: 6.96, label: 'fijo 6,96' }] : undefined} endLabels />
      </Blk>

      <Blk
        title="Brecha desde el régimen flexible"
        right={<button className="linkbtn" onClick={() => open('brecha')}>Ampliar</button>}
        style={{ gridColumn: '9 / 13', gridRow: '2 / 3' }}
        className="tall"
      >
        <TimeChart series={brecha} fmt={(x) => nf(x, 1)} unit="%" per="diaria" zero refs={[{ v: 3, label: '+3%' }, { v: -2, label: '−2%' }]} />
      </Blk>

      <div className="grid gap-4 min-h-0" style={{ gridColumn: '9 / 13', gridRow: '3 / 4', gridTemplateRows: 'auto minmax(0, 1fr)' }}>
        <Blk title="Reservas" right={<button className="linkbtn" onClick={() => open('rin')}>{nf(p.rinTotal, 0)} M USD</button>} body={false}>
          <div style={{ position: 'relative', height: 58 }}>
            <Composicion parts={[{ l: 'Oro', v: rz.oro }, { l: 'Divisas', v: rz.divisas }, { l: 'DEG', v: rz.deg }]} compact />
          </div>
        </Blk>
        <Blk title="Cronología del régimen">
          <FitList
            items={[...CAMBIARIO.hitos].reverse()}
            rowH={31}
            render={(h) => (
              <div key={h.etiqueta + h.titulo} className="row" title={h.titulo}>
                <span className="k" style={{ minWidth: 44 }}>{h.etiqueta}</span>
                <span className="m">{h.titulo}</span>
                <span className={`dot ${h.tono === 'pos' ? 'up' : h.tono === 'neg' ? 'dn' : ''}`} />
              </div>
            )}
          />
        </Blk>
      </div>
    </div>
  );
}

// Pestaña Región: Bolivia frente a Sudamérica (FMI WEO) — ranking de un año y
// trayectoria 2015–2027 con el país hermano y la mediana.

import { useMemo, useState } from 'react';
import { Blk } from '../blocks';
import { RankBars, TimeChart } from '../charts';
import { nf } from '../format';
import { PAIS } from '../../pais';
import type { TabCtx } from './ctx';
import type { SeriePunto } from '../../types';

const mediana = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export function Region({ d, open }: TabCtx) {
  const r = d.region;
  const [ind, setInd] = useState(r.indicadores[0]?.id ?? 'NGDP_RPCH');
  const meta = r.indicadores.find((i) => i.id === ind) ?? r.indicadores[0];
  const datos = r.datos[ind] ?? {};
  const anios = useMemo(() => [...new Set(Object.values(datos).flatMap((s) => s.map((p) => p.anio)))].sort((a, b) => a - b), [datos]);
  const propio = datos[PAIS.iso] ?? [];
  const ultimoReal = propio.filter((p) => !p.proyeccion).slice(-1)[0]?.anio ?? anios[anios.length - 1];
  const [anioSel, setAnio] = useState<number | null>(null);
  const anio = anioSel != null && anios.includes(anioSel) ? anioSel : ultimoReal;

  const filas = useMemo(() => {
    const rows = r.paises
      .map((p) => ({ p, v: datos[p.iso]?.find((x) => x.anio === anio) }))
      .filter((x) => x.v)
      .sort((a, b) => (meta?.polaridad === 'up' ? b.v!.valor - a.v!.valor : a.v!.valor - b.v!.valor));
    return rows.map((x) => ({
      label: x.p.nombre,
      v: x.v!.valor,
      mark: x.p.iso === PAIS.iso ? ('self' as const) : x.p.iso === PAIS.hermano.iso ? ('peer' as const) : undefined,
    }));
  }, [r.paises, datos, anio, meta]);
  const pos = filas.findIndex((f) => f.mark === 'self') + 1;
  const med = filas.length ? mediana(filas.map((f) => f.v)) : NaN;
  const esProy = datos[PAIS.iso]?.find((x) => x.anio === anio)?.proyeccion;

  const series = useMemo(() => {
    const toS = (pts: { anio: number; valor: number }[] = []) => pts.map((p) => ({ f: `${p.anio}-12-31`, v: p.valor }));
    const medS: SeriePunto[] = anios
      .map((a) => {
        const vs = Object.values(datos).map((s) => s.find((p) => p.anio === a)?.valor).filter((v): v is number => v != null);
        return vs.length >= 5 ? { f: `${a}-12-31`, v: mediana(vs) } : null;
      })
      .filter((p): p is SeriePunto => !!p);
    return [
      ...r.paises.filter((p) => p.iso !== PAIS.iso && p.iso !== PAIS.hermano.iso).map((p) => ({ id: p.iso, label: p.nombre, data: toS(datos[p.iso]), faint: true })),
      { id: 'med', label: 'Mediana', data: medS, color: 'var(--fg-3)', dash: true, width: 1.3 },
      { id: PAIS.hermano.iso, label: PAIS.hermano.nombre, data: toS(datos[PAIS.hermano.iso]), color: 'var(--up)', width: 1.5 },
      { id: PAIS.iso, label: PAIS.nombre, data: toS(propio), color: 'var(--fg)', width: 2.2 },
    ];
  }, [r.paises, datos, anios, propio]);
  const proj0 = propio.find((p) => p.proyeccion)?.anio;

  return (
    <div className="grid-v" style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gridTemplateRows: 'auto minmax(0, 1fr)' }}>
      <div className="flex flex-wrap items-baseline justify-between gap-3" style={{ gridColumn: '1 / -1' }}>
        <div className="seg flex-wrap" role="group" aria-label="Indicador" style={{ rowGap: 6 }}>
          {r.indicadores.map((i) => (
            <button key={i.id} aria-pressed={ind === i.id} onClick={() => setInd(i.id)}>{i.label}</button>
          ))}
        </div>
        <span className="muted text-[12px]">{r.vintage ?? 'FMI · WEO'} · {r.paises.length} países</span>
      </div>

      <Blk
        title={`Ranking ${anio}${esProy ? ' · proyección' : ''}`}
        right={
          <label className="flex items-center gap-2">
            <span>{meta?.polaridad === 'up' ? 'mayor es mejor' : 'menor es mejor'}</span>
            <select
              value={anio}
              onChange={(e) => setAnio(Number(e.target.value))}
              className="bg-transparent text-[12.5px]"
              style={{ color: 'var(--fg)', border: 0, borderBottom: '1px solid var(--axis)' }}
              aria-label="Año"
            >
              {anios.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
        }
        style={{ gridColumn: '1 / 6', gridRow: '2 / 3' }}
        body={false}
      >
        <div className="flex items-baseline gap-4 mb-3">
          <span className="num text-[26px] font-semibold">{pos ? `${pos}º` : '—'}</span>
          <span className="fg2 text-[13px]">de {filas.length} · {PAIS.nombre} {filas[pos - 1] ? `${nf(filas[pos - 1].v, 1)} ${meta?.unidad}` : ''} · mediana {Number.isFinite(med) ? nf(med, 1) : '—'}</span>
        </div>
        <div className="relative flex-1 min-h-0 tall">
          <RankBars rows={filas} fmt={(v) => nf(v, 1)} />
        </div>
      </Blk>

      <Blk
        title={`${meta?.label ?? ''} · ${meta?.unidad ?? ''}`}
        right={
          <>
            <span className="key">
              <span><i />{PAIS.nombre}</span>
              <span><i style={{ background: 'var(--up)' }} />{PAIS.hermano.nombre}</span>
              <span><i className="d" />Mediana</span>
              <span><i style={{ background: 'var(--axis)' }} />Resto</span>
            </span>
            <button className="linkbtn" onClick={() => open(`reg_${ind}`)}>Ampliar</button>
          </>
        }
        style={{ gridColumn: '6 / 13', gridRow: '2 / 3' }}
        className="tall"
      >
        <TimeChart series={series} fmt={(v) => nf(v, 1)} unit={meta?.unidad} per="anual" zero shade={proj0 ? { from: `${proj0 - 1}-12-31`, label: 'proyección FMI' } : undefined} />
      </Blk>
    </div>
  );
}

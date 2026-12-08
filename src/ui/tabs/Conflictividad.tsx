// Pestaña Conflictividad: mapa (bloqueos × elecciones), serie diaria de
// bloqueos de la ABC y episodios recientes.

import { useEffect, useMemo, useState } from 'react';
import { Blk, FitList, KpiTile } from '../blocks';
import { TimeChart } from '../charts';
import { nf } from '../format';
import { BoliviaMap } from '../../components/BoliviaMap';
import { deptSlug } from '../../data/boliviaGeo';
import { ELEC_BY_ID, CAND_LABEL, PARTIDO_COLOR_2025, PARTIDO_LABEL_2025, WINNER_COLOR } from '../../data/elecciones';
import { loadLocalidades, GRANULARIDADES, type Granularidad } from '../../data/localidadesLoader';
import { BLOQUEOS_INFO, BLOQUEOS } from '../../data/mockData';
import { BLOQUEOS_HISTORICO, BLOQUEOS_HISTORICO_META, PARO_TRANSPORTE } from '../../data/bloqueosHistorico';
import type { TabCtx } from './ctx';
import type { LocPunto, MapLayer } from '../../types';

const CAPAS: { id: MapLayer; label: string }[] = [
  { id: 'pres2025', label: 'Balotaje 2025' },
  { id: 'localidades', label: 'Localidades 2025' },
  { id: 'municipal', label: 'Municipal 2026' },
  { id: 'bloqueos', label: 'Bloqueos' },
];

export function Conflictividad({ d, open, onSelectBloqueo }: TabCtx & { onSelectBloqueo: (id: string) => void }) {
  const [capa, setCapa] = useState<MapLayer>('pres2025');
  const [gran, setGran] = useState<Granularidad>('municipio');
  const [loc, setLoc] = useState<LocPunto[]>([]);
  const [hover, setHover] = useState<string | null>(null);
  const activos = d.resumen.activos;
  // Sin bloqueos vigentes, el mapa muestra la última ola georreferenciada (mayo–junio) como contexto.
  const puntos = d.bloqueos.length ? d.bloqueos : capa === 'bloqueos' ? BLOQUEOS : [];

  useEffect(() => {
    if (capa !== 'localidades') return;
    let vivo = true;
    loadLocalidades(gran).then((x) => vivo && setLoc(x));
    return () => {
      vivo = false;
    };
  }, [capa, gran]);

  const cruce = useMemo(() => {
    const base = BLOQUEOS;
    const paz = base.filter((b) => ELEC_BY_ID[deptSlug(b.dept)]?.ro_winner === 'paz').length;
    return { pct: Math.round((paz / Math.max(1, base.length)) * 100), n: base.length };
  }, []);

  const serie = useMemo(
    () => [
      { id: 'ola', label: 'Ola de mayo–junio', data: BLOQUEOS_HISTORICO.map((x) => ({ f: x.f, v: x.total })), color: 'var(--dn)' },
      { id: 'paro', label: 'Paro del transporte', data: PARO_TRANSPORTE.map((x) => ({ f: x.f, v: x.total })), color: 'var(--dn)' },
    ],
    [],
  );
  const vig = BLOQUEOS_INFO.vigentes;
  const puntosHoy = activos || vig.puntos;
  const picoParo = Math.max(...PARO_TRANSPORTE.map((x) => x.total));
  const e = hover ? ELEC_BY_ID[hover] : null;

  const tiles = [
    {
      label: 'Puntos de bloqueo hoy',
      value: nf(puntosHoy, 0),
      tone: (puntosHoy ? 'dn' : 'up') as 'dn' | 'up',
      sub: activos ? <>{d.resumen.departamentos} departamentos <span className="muted when">· ABC</span></> : <>{vig.lugar} · {vig.motivo} <span className="muted when">· {vig.fuente}</span></>,
      title: activos ? undefined : `${vig.puntos} puntos al ${vig.fecha} según ${vig.fuente}; sin georreferenciar`,
    },
    { label: 'Paro del transporte', value: nf(picoParo, 0), unit: 'puntos', tone: '' as const, sub: <span className="muted">pico del 30-nov · diésel</span>, onClick: () => open('bloqueos_diarios') },
    { label: 'Pico de 2026', value: nf(BLOQUEOS_INFO.pico, 0), unit: 'puntos', tone: '' as const, sub: <span className="muted">{BLOQUEOS_INFO.picoFecha} · ola de mayo–junio</span>, onClick: () => open('bloqueos_diarios') },
    { label: 'Duración de la ola', value: nf(BLOQUEOS_HISTORICO_META.duracionDias, 0), unit: 'días', tone: '' as const, sub: <span className="muted">1-may → 23-jun</span> },
    { label: 'En dptos. que ganó Paz', value: `${cruce.pct}`, unit: '%', tone: '' as const, sub: <span className="muted">de {cruce.n} puntos de la ola</span> },
  ];

  return (
    <div className="grid-v" style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gridTemplateRows: 'auto minmax(0, 1fr) minmax(0, 1fr)' }}>
      <div className="kpis" style={{ gridColumn: '1 / -1', ['--n' as string]: tiles.length }}>
        {tiles.map((t) => <KpiTile key={t.label} {...t} />)}
      </div>

      <Blk
        title="Mapa"
        right={
          <span className="seg" role="group" aria-label="Capa">
            {CAPAS.map((c) => <button key={c.id} aria-pressed={capa === c.id} onClick={() => setCapa(c.id)}>{c.label}</button>)}
          </span>
        }
        style={{ gridColumn: '1 / 8', gridRow: '2 / 4' }}
        className="tall"
      >
        <div className="fill" style={{ display: 'grid', gridTemplateRows: 'auto minmax(0,1fr) auto', gap: 6 }}>
          <div className="key">
            {capa === 'pres2025' && (
              <>
                <span><i className="b" style={{ background: WINNER_COLOR.paz, opacity: 0.5 }} />ganó Paz</span>
                <span><i className="b" style={{ background: WINNER_COLOR.quiroga, opacity: 0.7 }} />ganó Quiroga</span>
                <span className="muted">intensidad = margen</span>
              </>
            )}
            {capa === 'localidades' && (
              <>
                {[8, 3, 7, 0, 2, 5].map((i) => (
                  <span key={i}><i className="b" style={{ background: PARTIDO_COLOR_2025[i] }} />{PARTIDO_LABEL_2025[i]}</span>
                ))}
                <span className="seg ml-auto" role="group" aria-label="Nivel">
                  {GRANULARIDADES.map((g) => <button key={g.id} aria-pressed={gran === g.id} onClick={() => setGran(g.id)}>{g.label}</button>)}
                </span>
              </>
            )}
            {capa === 'municipal' && <span>sigla = partido que ganó la alcaldía de la capital (mar-2026)</span>}
            {capa === 'bloqueos' && (
              <span>
                <i className="b" style={{ background: 'var(--dn)' }} />
                {d.bloqueos.length ? `${activos} puntos activos` : `se muestran los ${BLOQUEOS.length} puntos de la ola de mayo–junio · los ${vig.puntos} de hoy no están georreferenciados`}
              </span>
            )}
          </div>
          <div className="relative min-h-0">
            <BoliviaMap
              bloqueos={puntos}
              layer={capa}
              localidadesData={capa === 'localidades' ? loc : []}
              granularidad={gran}
              hoveredId={hover}
              setHoveredId={setHover}
              onSelect={onSelectBloqueo}
            />
          </div>
          <div className="text-[12.5px] fg2 ell" style={{ minHeight: 18 }}>
            {e
              ? `${e.nombre} · balotaje: ganó ${CAND_LABEL[e.ro_winner]} con ${nf(e.ro_winner === 'paz' ? e.ro_paz : e.ro_quiroga, 1)}% · alcaldía 2026: ${e.muni_partido}`
              : 'Pasa el cursor por un departamento · rueda para acercar, arrastra para mover.'}
          </div>
        </div>
      </Blk>

      <Blk
        title="Puntos de bloqueo por día · 2026"
        right={<button className="linkbtn" onClick={() => open('bloqueos_diarios')}>Ampliar</button>}
        style={{ gridColumn: '8 / 13', gridRow: '2 / 3' }}
        className="tall"
      >
        <TimeChart series={serie} fmt={(v) => nf(v, 0)} unit="puntos" per="diaria" area zero />
      </Blk>

      <Blk title="Episodios recientes" right={<span>prensa</span>} style={{ gridColumn: '8 / 13', gridRow: '3 / 4' }}>
        <FitList
          items={BLOQUEOS_INFO.episodios}
          rowH={33}
          render={(x) => (
            <div key={x.fecha + x.titulo} className="row" title={`${x.titulo} · ${x.lugar}`}>
              <span className="k" style={{ minWidth: 58 }}>{x.fecha}</span>
              <span className="m">{x.titulo}</span>
              <span className="r">{x.lugar}</span>
            </div>
          )}
        />
      </Blk>
    </div>
  );
}

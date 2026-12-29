// Pestaña Conflictividad: mapa (bloqueos × elecciones), serie diaria de
// bloqueos de la ABC y episodios recientes.

import { useEffect, useMemo, useState } from 'react';
import { Area, KpiRow, Lead, Panel, StatTile, TabGrid } from '../ui';
import { nf } from '../format';
import { BoliviaMap } from '../../components/BoliviaMap';
import { deptSlug } from '../../data/boliviaGeo';
import { ELEC_BY_ID, CAND_LABEL, PARTIDO_COLOR_2025, PARTIDO_LABEL_2025, WINNER_COLOR } from '../../data/elecciones';
import { loadLocalidades, GRANULARIDADES, type Granularidad } from '../../data/localidadesLoader';
import { BLOQUEOS_INFO, BLOQUEOS } from '../../data/mockData';
import { BLOQUEOS_HISTORICO_META, PARO_TRANSPORTE } from '../../data/bloqueosHistorico';
import { FitList, G, frases, type TabCtx } from './common';
import type { LocPunto, MapLayer } from '../../types';

const CAPAS: { id: MapLayer; label: string }[] = [
  { id: 'pres2025', label: 'Balotaje 2025' },
  { id: 'localidades', label: 'Localidades 2025' },
  { id: 'municipal', label: 'Municipal 2026' },
  { id: 'bloqueos', label: 'Bloqueos' },
];

export function Conflictividad({ onSelectBloqueo, ...ctx }: TabCtx & { onSelectBloqueo: (id: string) => void }) {
  const { d } = ctx;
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

  const vig = BLOQUEOS_INFO.vigentes;
  const puntosHoy = activos || vig.puntos;
  const picoParo = Math.max(...PARO_TRANSPORTE.map((x) => x.total));
  const e = hover ? ELEC_BY_ID[hover] : null;

  return (
    <TabGrid areas={['l l', 'k k', 'm s', 'm e']} cols="minmax(0, 1.2fr) minmax(0, 1fr)" rows="auto auto minmax(0, 1fr) minmax(0, 1fr)">
      <Lead area="l" title={puntosHoy ? `${nf(puntosHoy, 0)} puntos de bloqueo hoy, lejos del pico de ${nf(BLOQUEOS_INFO.pico, 0)}` : `Sin bloqueos en las carreteras al ${vig.fecha.replace(' ', '-')}, según la ABC`} fecha={d.analisis.asof}>
        {frases(d.analisis.lecturas?.bloqueos, 3)}
      </Lead>
      <Area area="k">
        <KpiRow n={5}>
          <StatTile label={activos ? 'Bloqueos hoy' : 'Último conteo de la ABC'} right={activos ? undefined : vig.fecha} value={nf(puntosHoy, 0)} unit="puntos" tone={puntosHoy ? 'neg' : 'pos'} sub={activos ? `${d.resumen.departamentos} departamentos` : vig.lugar} />
          <StatTile label="Paro del transporte" right="30-nov" value={nf(picoParo, 0)} unit="puntos" sub="pico, por el diésel" />
          <StatTile label="Pico de 2026" right={BLOQUEOS_INFO.picoFecha} value={nf(BLOQUEOS_INFO.pico, 0)} unit="puntos" sub="ola de mayo y junio" />
          <StatTile label="Duración de la ola" value={nf(BLOQUEOS_HISTORICO_META.duracionDias, 0)} unit="días" sub="1-may a 23-jun" />
          <StatTile label="En departamentos que ganó Paz" value={`${cruce.pct}`} unit="%" sub={`de ${cruce.n} puntos de la ola`} />
        </KpiRow>
      </Area>
      <Panel area="m" title="Mapa" mh={460}
        meta={
          <span className="seg" role="group" aria-label="Capa">
            {CAPAS.map((c) => <button key={c.id} aria-pressed={capa === c.id} onClick={() => setCapa(c.id)}>{c.label}</button>)}
          </span>
        }>
        <div className="absolute inset-0" style={{ display: 'grid', gridTemplateRows: 'auto minmax(0,1fr) auto', gap: 6 }}>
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
                {d.bloqueos.length ? `${activos} puntos activos` : `se muestran los ${BLOQUEOS.length} puntos de la ola de mayo–junio · ${vig.puntos ? `los ${vig.puntos} vigentes no están georreferenciados` : `al ${vig.fecha} no había bloqueos (ABC)`}`}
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
      </Panel>
      <G ctx={ctx} id="bloqueos_diarios" area="s" meta="2026" mh={260} />
      <Panel area="e" title="Episodios recientes" meta="prensa" mh={300}>
        <FitList
          items={BLOQUEOS_INFO.episodios}
          rowH={32}
          render={(x) => (
            <div key={x.fecha + x.titulo} className="row" title={`${x.titulo} · ${x.lugar}`}>
              <span className="k"><span className="subtle num inline-block" style={{ width: 66 }}>{x.fecha}</span>{x.titulo}</span>
              <span className="subtle shrink-0">{x.lugar}</span>
            </div>
          )}
        />
      </Panel>
    </TabGrid>
  );
}

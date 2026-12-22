// Región: Bolivia frente a Sudamérica (FMI · WEO), año por año.

import { useMemo, useState } from 'react';
import { Area, Lead, Panel, TabGrid } from '../ui';
import { RankBars } from '../charts';
import { RegionPanorama, mediana } from '../catalog';
import { nf } from '../format';
import { PAIS } from '../../pais';
import { G, type TabCtx } from './common';

export function Region(ctx: TabCtx) {
  const { d, open } = ctx;
  const r = d.region;
  const [indId, setInd] = useState(r.indicadores[0]?.id ?? 'NGDP_RPCH');
  const ind = r.indicadores.find((i) => i.id === indId) ?? r.indicadores[0];
  const datos = r.datos[ind?.id ?? ''] ?? {};
  const anios = useMemo(() => [...new Set(Object.values(datos).flatMap((s) => s.map((p) => p.anio)))].sort((a, b) => a - b), [datos]);
  const propio = datos[PAIS.iso] ?? [];
  const esReal = (a: number) => propio.some((p) => p.anio === a && !p.proyeccion);
  const [anioSel, setAnio] = useState<number | null>(null);
  const anio = anioSel != null && anios.includes(anioSel) ? anioSel : [...anios].reverse().find(esReal) ?? anios[anios.length - 1];
  if (!ind || !anios.length) return <div className="subtle text-[13px] pt-10 text-center">Sin datos regionales todavía.</div>;
  const filas = r.paises
    .flatMap((p) => { const v = datos[p.iso]?.find((x) => x.anio === anio)?.valor; return v == null ? [] : [{ iso: p.iso, label: p.nombre, v, strong: p.iso === PAIS.iso }]; })
    .sort((a, b) => (ind.polaridad === 'up' ? b.v - a.v : a.v - b.v));
  const pos = filas.findIndex((f) => f.strong);
  const med = filas.length ? mediana(filas.map((f) => f.v)) : null;
  const yo = filas[pos]?.v ?? null;
  const u = ind.unidad === '%' ? '%' : '% del PIB';
  const mejor = yo != null && med != null && (ind.polaridad === 'up' ? yo >= med : yo <= med);
  const nombre = ind.label.charAt(0).toLowerCase() + ind.label.slice(1);
  return (
    <TabGrid areas={['l l', 'c c', 'r t', 'p x']} cols="minmax(0, 1fr) minmax(0, 1.15fr)" rows="auto auto minmax(0, 1fr) minmax(0, 1fr)">
      <Lead area="l" title={pos >= 0 ? `${PAIS.nombre} es ${pos + 1}.º de ${filas.length} en ${nombre} (${anio}${esReal(anio) ? '' : ', proyección'})` : `${ind.label} en la región`}>
        {yo != null && med != null && `${nf(yo, 1)}${u} frente a una mediana regional de ${nf(med, 1)}${u}: ${mejor ? 'mejor' : 'peor'} que la mitad de los países.`}
      </Lead>
      <Area area="c" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {r.indicadores.map((i) => <button key={i.id} className="chip" aria-pressed={i.id === ind.id} onClick={() => setInd(i.id)}>{i.label}</button>)}
        </div>
        <div className="seg" role="group" aria-label="Año">
          {anios.map((a) => (
            <button key={a} aria-pressed={a === anio} onClick={() => setAnio(a)} className="num" title={esReal(a) ? 'dato' : 'proyección FMI'}>{String(a).slice(2)}{esReal(a) ? '' : '*'}</button>
          ))}
        </div>
      </Area>
      <Panel area="r" title={`${ind.label}, ${anio}`} meta={ind.unidad} mh={300}>
        <RankBars rows={filas} fmt={(v) => `${nf(v, 1)}${ind.unidad === '%' ? '%' : ''}`} />
      </Panel>
      <G ctx={ctx} id={`reg_${ind.id}`} area="t" title={`${PAIS.nombre} frente a la región`} meta="FMI · WEO" mh={300} />
      <Panel area="p" title={`Panorama ${anio}`} meta="color: distancia a la mediana" onTitle={() => open('region_panorama')} mh={270}>
        <RegionPanorama data={r} anio={anio} />
      </Panel>
      <G ctx={ctx} id="region_fiscal" area="x" mh={300} />
    </TabGrid>
  );
}

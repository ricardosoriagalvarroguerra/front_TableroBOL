// Biblioteca de gráficos: todos los gráficos del tablero en una galería con
// búsqueda (sin tildes), filtro por forma y por tema. Pinchar abre el visor.

import { useEffect, useMemo, useRef, useState } from 'react';
import { CATS, FORMAS, matches, type Cat, type ChartDef, type Forma } from './catalog';
import { ChartBody, Leyenda, defaultVista } from './Viewer';

interface Props {
  catalog: ChartDef[];
  query: string;
  setQuery: (q: string) => void;
  onOpen: (id: string, list: ChartDef[]) => void;
}

export function Biblioteca({ catalog, query, setQuery, onOpen }: Props) {
  const [cat, setCat] = useState<Cat | null>(null);
  const [forma, setForma] = useState<Forma | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus({ preventScroll: true }), []);
  const lista = useMemo(
    () => catalog.filter((d) => (!cat || d.cat === cat) && (!forma || d.forma === forma) && (!query.trim() || matches(d, query))),
    [catalog, cat, forma, query],
  );
  const cuenta = (c: Cat) => catalog.filter((d) => d.cat === c).length;
  return (
    <div className="lib fade">
      <div className="lib-bar">
        <label className="search" style={{ width: 'min(420px, 100%)', height: 34 }}>
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden style={{ color: 'var(--fg-3)' }}>
            <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <line x1="11" y1="11" x2="15" y2="15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input ref={input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar: inflación, reservas, oro, riesgo país…" aria-label="Buscar gráficos"
            onKeyDown={(e) => { if (e.key === 'Enter' && lista[0]) onOpen(lista[0].id, lista); if (e.key === 'Escape') { setQuery(''); e.currentTarget.blur(); } }} />
          {query && <button className="linkbtn" onClick={() => setQuery('')}>limpiar</button>}
        </label>
        <div className="seg" role="group" aria-label="Forma del gráfico">
          <button aria-pressed={!forma} onClick={() => setForma(null)}>Todas</button>
          {FORMAS.map((f) => <button key={f} aria-pressed={forma === f} onClick={() => setForma(forma === f ? null : f)}>{f}</button>)}
        </div>
        <span className="ml-auto text-[12.5px] subtle num">{lista.length} de {catalog.length} gráficos</span>
        <div className="w-full flex flex-wrap gap-1.5">
          <button className="chip" aria-pressed={!cat} onClick={() => setCat(null)}>Todos</button>
          {CATS.filter(cuenta).map((c) => (
            <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(cat === c ? null : c)}>{c} <span style={{ opacity: 0.6 }}>{cuenta(c)}</span></button>
          ))}
        </div>
      </div>
      <div className="lib-grid">
        {lista.map((d) => {
          const varias = d.serie && defaultVista(d) === 'serie' && d.serie.series.filter((s) => !s.faint).length > 1;
          return (
            <button key={d.id} type="button" className="card" onClick={() => onOpen(d.id, lista)} aria-label={`${d.title}: ampliar`}>
              <span className="m"><span>{d.cat}</span><span>{d.forma}</span></span>
              <h3 className="truncate" title={d.title}>{d.title}</h3>
              <span className="thumb flex flex-col gap-1">
                {varias && <Leyenda series={d.serie!.series} />}
                <span className="relative flex-1 min-h-0 block"><ChartBody def={d} /></span>
              </span>
              <span className="m"><span className="truncate">{d.source}</span><span className="shrink-0">{(d.date ?? '').split(' · ')[0]}</span></span>
            </button>
          );
        })}
        {!lista.length && <div className="subtle text-[13px] col-span-full pt-6">Sin gráficos para «{query}». Prueba con otra palabra o quita los filtros.</div>}
      </div>
    </div>
  );
}

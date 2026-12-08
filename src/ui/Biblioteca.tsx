// Pestaña «Biblioteca de gráficos»: todos los gráficos del tablero en una galería
// con búsqueda y filtro por tema. Pinchar una tarjeta abre el visor grande.

import { forwardRef, useMemo } from 'react';
import { CATS, matches, type Cat, type ChartDef } from './catalog';
import { ChartBody, defaultVista } from './Viewer';

interface Props {
  catalog: ChartDef[];
  query: string;
  setQuery: (q: string) => void;
  cat: Cat | 'Todos';
  setCat: (c: Cat | 'Todos') => void;
  selected: string | null;
  onOpen: (id: string, list: ChartDef[]) => void;
}

export const Biblioteca = forwardRef<HTMLInputElement, Props>(function Biblioteca(
  { catalog, query, setQuery, cat, setCat, selected, onOpen },
  inputRef,
) {
  const porTexto = useMemo(() => (query.trim() ? catalog.filter((d) => matches(d, query)) : catalog), [catalog, query]);
  const lista = useMemo(() => (cat === 'Todos' ? porTexto : porTexto.filter((d) => d.cat === cat)), [porTexto, cat]);
  const cuenta = (c: Cat) => porTexto.filter((d) => d.cat === c).length;

  return (
    <div className="grid-v" style={{ gridTemplateRows: 'auto minmax(0, 1fr)', gap: 14 }}>
      <div className="flex flex-col gap-3">
        <div className="flex items-end gap-6 flex-wrap">
          <label className="search flex-1" style={{ minWidth: 260, maxWidth: 620 }}>
            <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" style={{ flex: 'none' }}>
              <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M11 11l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar gráfico: inflación, reservas, oro, riesgo país, región…"
              aria-label="Buscar gráfico"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && lista[0]) onOpen(lista[0].id, lista);
                if (e.key === 'Escape') {
                  setQuery('');
                  (e.target as HTMLInputElement).blur();
                }
              }}
            />
            {query && (
              <button className="linkbtn text-[12px]" onClick={() => setQuery('')}>
                Borrar
              </button>
            )}
          </label>
          <span className="muted text-[12.5px] pb-1 num">
            {lista.length} de {catalog.length} gráficos
          </span>
        </div>
        <div className="seg flex-wrap" role="group" aria-label="Tema" style={{ rowGap: 6 }}>
          <button aria-pressed={cat === 'Todos'} onClick={() => setCat('Todos')}>
            Todos <span className="muted num">{porTexto.length}</span>
          </button>
          {CATS.map((c) => {
            const n = cuenta(c);
            return (
              <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)} disabled={!n} style={!n ? { opacity: 0.4 } : undefined}>
                {c} <span className="muted num">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="scroll-y tall" style={{ minHeight: 0, paddingRight: 4 }}>
        {lista.length === 0 ? (
          <p className="muted">Ningún gráfico coincide con «{query}». Prueba con otra palabra o elige «Todos».</p>
        ) : (
          <div className="gallery">
            {lista.map((d) => (
              <button key={d.id} type="button" className="gcard" aria-pressed={selected === d.id} onClick={() => onOpen(d.id, lista)}>
                <span className="c">{d.cat}{d.date ? ` · ${d.date}` : ''}</span>
                <span className="t" title={d.title}>{d.title}</span>
                <span className="th" aria-hidden="true">
                  <ChartBody def={d} vista={defaultVista(d)} meses={d.per === 'diaria' ? 12 : undefined} compact />
                </span>
                <span className="f">
                  <b className="ell">{d.value}</b>
                  {d.delta && <span className={`${d.delta.tone} ell`}>{d.delta.txt}</span>}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

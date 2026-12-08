// Tablero BOL — una pantalla por pestaña, sin scroll de página.
// Cabecera (fecha de corte, origen de datos, acciones) · barra de pestañas con
// una línea de lectura · vista. Los gráficos se amplían en el visor común; la
// pestaña «Biblioteca de gráficos» reúne todo el catálogo con búsqueda.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ThemeContext } from './theme';
import { useDashboardData } from './useDashboardData';
import { api } from './api';
import { SNAPSHOT, BLOQUEOS } from './data/mockData';
import { NewsModal } from './components/overlays/NewsModal';
import { BloqueoDrawer } from './components/overlays/BloqueoDrawer';
import { NotaEjecutiva } from './components/overlays/NotaEjecutiva';
import { buildCatalog, type Cat, type ChartDef } from './ui/catalog';
import { Viewer } from './ui/Viewer';
import { Biblioteca } from './ui/Biblioteca';
import { fechaLarga } from './ui/format';
import type { TabCtx } from './ui/tabs/ctx';
import { Resumen } from './ui/tabs/Resumen';
import { Analisis } from './ui/tabs/Analisis';
import { Cambiario } from './ui/tabs/Cambiario';
import { Externo } from './ui/tabs/Externo';
import { Mercados } from './ui/tabs/Mercados';
import { Region } from './ui/tabs/Region';
import { Conflictividad } from './ui/tabs/Conflictividad';
import type { Kpi, Noticia, Theme } from './types';

type TabId = 'resumen' | 'analisis' | 'cambiario' | 'externo' | 'mercados' | 'region' | 'conflictividad' | 'biblioteca';

const TABS: { id: TabId; label: string }[] = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'analisis', label: 'Análisis' },
  { id: 'cambiario', label: 'Cambiario' },
  { id: 'externo', label: 'Externo y deuda' },
  { id: 'mercados', label: 'Mercados' },
  { id: 'region', label: 'Región' },
  { id: 'conflictividad', label: 'Conflictividad' },
  { id: 'biblioteca', label: 'Biblioteca de gráficos' },
];

/** Clave de `analisis.lecturas` para la línea de lectura de cada pestaña. */
const LECTURA_KEY: Partial<Record<TabId, string>> = {
  cambiario: 'cambiario',
  externo: 'externo',
  mercados: 'mercados',
  region: 'region',
  conflictividad: 'bloqueos',
};

const primeraFrase = (s = '') => {
  const m = s.match(/^.+?[.:](?=\s|$)/);
  return (m ? m[0] : s).replace(/[.:]$/, '');
};

function leerLocal<T>(k: string, def: T): T {
  try {
    const v = localStorage.getItem(k);
    return v == null ? def : (JSON.parse(v) as T);
  } catch {
    return def;
  }
}

function initTab(): TabId {
  const h = window.location.hash.replace('#', '') as TabId;
  return TABS.some((t) => t.id === h) ? h : 'resumen';
}

export default function App() {
  const data = useDashboardData();
  const { indicadores, bloqueos, analisis, alertas, eventos, fuentes, source, reload } = data;

  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'));
  const [tab, setTab] = useState<TabId>(initTab);
  const [viewer, setViewer] = useState<{ id: string; list: ChartDef[] } | null>(null);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<Cat | 'Todos'>('Todos');
  const [news, setNews] = useState<Noticia | null>(null);
  const [bloqueoId, setBloqueoId] = useState<string | null>(null);
  const [nota, setNota] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [leidas, setLeidas] = useState<Set<string>>(() => new Set(leerLocal<string[]>('bol_leidas', [])));
  const searchRef = useRef<HTMLInputElement>(null);

  // tema
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem('bol_tema', theme);
    } catch {
      /* sin almacenamiento */
    }
  }, [theme]);

  // pestaña en la URL (enlace directo y botón «atrás»)
  useEffect(() => {
    if (window.location.hash !== `#${tab}`) history.replaceState(null, '', `#${tab}`);
  }, [tab]);
  useEffect(() => {
    const onHash = () => setTab(initTab());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // ancla del calendario: hoy con la BDR en vivo; el corte con datos embebidos
  const base = useMemo(() => (source === 'api' ? new Date() : new Date(`${SNAPSHOT.iso}T12:00:00Z`)), [source]);
  const hoyISO = base.toISOString().slice(0, 10);

  const by = useMemo(() => Object.fromEntries(indicadores.map((k) => [k.id, k])) as Record<string, Kpi>, [indicadores]);
  const catalog = useMemo(
    () => buildCatalog({ kpis: indicadores, mercados: data.mercados, externo: data.externo, region: data.region, analisis, hoyISO }),
    [indicadores, data.mercados, data.externo, data.region, analisis, hoyISO],
  );

  const open = useCallback(
    (id: string) => {
      if (catalog.some((c) => c.id === id)) setViewer({ id, list: catalog });
    },
    [catalog],
  );

  const openNews = useCallback(async (n: Noticia) => {
    if (n.body != null || source !== 'api') {
      setNews(n);
      return;
    }
    try {
      setNews(await api.noticia(n.id));
    } catch {
      setNews(n);
    }
  }, [source]);

  function marcarLeida(id: string) {
    setLeidas((prev) => {
      const next = new Set(prev).add(id);
      try {
        localStorage.setItem('bol_leidas', JSON.stringify([...next]));
      } catch {
        /* sin almacenamiento */
      }
      return next;
    });
    setNews(null);
  }

  function refrescar() {
    if (refreshing) return;
    setRefreshing(true);
    reload();
    setTimeout(() => setRefreshing(false), 800);
  }

  // atajos de teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      const escribiendo = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (escribiendo || viewer || news || nota || bloqueoId) return;
      const n = Number(e.key);
      if (n >= 1 && n <= TABS.length) {
        setTab(TABS[n - 1].id);
      } else if (e.key === '/') {
        e.preventDefault();
        setTab('biblioteca');
        setTimeout(() => searchRef.current?.focus(), 0);
      } else if (e.key === 'd' || e.key === 'D') {
        setTheme((x) => (x === 'dark' ? 'light' : 'dark'));
      } else if (e.key === 'n' || e.key === 'N') {
        setNota(true);
      } else if (e.key === 'r' || e.key === 'R') {
        refrescar();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // cabecera
  const alDia = fuentes.filter((f) => f.status === 'ok' || f.status === 'live').length;
  const criticas = alertas.filter((a) => a.nivel === 'alta').length;
  const fechaCorte = source === 'api' ? fechaLarga(new Date()) : SNAPSHOT.fecha;
  const origen =
    source === 'api' ? (
      <span><i className="dot up" />BDR en vivo</span>
    ) : source === 'loading' ? (
      <span><i className="dot" />conectando…</span>
    ) : (
      <span title="El API no respondió: se muestran los datos embebidos del último corte."><i className="dot dn" />datos embebidos</span>
    );

  const lead = (() => {
    if (tab === 'resumen' || tab === 'analisis') return analisis.tesis.titulo;
    if (tab === 'biblioteca') return `${catalog.length} gráficos · busca, filtra y abre cualquiera a pantalla completa`;
    const k = LECTURA_KEY[tab];
    return k ? primeraFrase(analisis.lecturas[k]) : '';
  })();
  const leadFull = (() => {
    const k = LECTURA_KEY[tab];
    if (k) return analisis.lecturas[k];
    if (tab === 'resumen' || tab === 'analisis') return analisis.tesis.bajada;
    return lead;
  })();

  const ctx: TabCtx = { d: data, by, open, openNews, leidas, base };
  // sin bloqueos vigentes, el mapa muestra la ola de mayo–junio: su ficha también se abre
  const bloqueoSel = [...bloqueos, ...BLOQUEOS].find((b) => b.id === bloqueoId) ?? null;

  return (
    <ThemeContext.Provider value={theme}>
      <div className="app">
        <header className="top wrap-x">
          <div className="min-w-0">
            <h1>Tablero BOL</h1>
            <div className="meta">
              <span>Bolivia · monitor macro, mercados y conflictividad</span>
              <span>datos al <b>{fechaCorte}</b></span>
              {origen}
              <span title={fuentes.map((f) => `${f.name}: ${f.last}`).join('\n')}>{alDia}/{fuentes.length} fuentes al día</span>
              {alertas.length > 0 && (
                <button className="linkbtn" onClick={() => setTab('resumen')} title={alertas.map((a) => a.titulo).join('\n')}>
                  <i className={`dot ${criticas ? 'dn' : ''}`} />
                  {alertas.length} alertas
                </button>
              )}
            </div>
          </div>
          <div className="actions">
            <button className="linkbtn" onClick={() => setNota(true)} title="Nota ejecutiva imprimible (N)">Nota ejecutiva</button>
            <button className="linkbtn" onClick={refrescar} disabled={refreshing} title="Volver a consultar el API (R)">
              {refreshing ? 'Actualizando…' : 'Actualizar'}
            </button>
            <button className="linkbtn" onClick={() => setTheme((x) => (x === 'dark' ? 'light' : 'dark'))} title="Cambiar tema (D)">
              {theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
            </button>
          </div>
        </header>

        <nav className="tabbar wrap-x">
          <div className="tabs" role="tablist" aria-label="Secciones">
            {TABS.map((t, i) => (
              <button
                key={t.id}
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="vista"
                title={`${t.label} (${i + 1})`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          {lead && <div className="lead" title={leadFull}>{lead}</div>}
        </nav>

        <main className="view wrap-x" id="vista" role="tabpanel" aria-labelledby={`tab-${tab}`} key={tab}>
          {tab === 'resumen' && <Resumen {...ctx} />}
          {tab === 'analisis' && <Analisis {...ctx} />}
          {tab === 'cambiario' && <Cambiario {...ctx} />}
          {tab === 'externo' && <Externo {...ctx} />}
          {tab === 'mercados' && <Mercados {...ctx} />}
          {tab === 'region' && <Region {...ctx} />}
          {tab === 'conflictividad' && <Conflictividad {...ctx} onSelectBloqueo={setBloqueoId} />}
          {tab === 'biblioteca' && (
            <Biblioteca
              ref={searchRef}
              catalog={catalog}
              query={query}
              setQuery={setQuery}
              cat={cat}
              setCat={setCat}
              selected={viewer?.id ?? null}
              onOpen={(id, list) => setViewer({ id, list })}
            />
          )}
        </main>

        {/* overlays: hijos directos de .app (la impresión oculta el resto) */}
        <Viewer
          list={viewer?.list ?? catalog}
          id={viewer?.id ?? null}
          onClose={() => setViewer(null)}
          onNav={(id) => setViewer((v) => (v ? { ...v, id } : v))}
        />
        <NewsModal noticia={news} onClose={() => setNews(null)} onMarcarLeida={marcarLeida} leida={news ? leidas.has(news.id) : false} />
        <BloqueoDrawer bloqueo={bloqueoSel} onClose={() => setBloqueoId(null)} />
        <NotaEjecutiva
          open={nota}
          onClose={() => setNota(false)}
          snapshot={fechaCorte}
          analisis={analisis}
          kpis={indicadores}
          alertas={alertas}
          eventos={eventos}
          base={base}
          origen={source === 'api' ? 'BDR en vivo' : 'datos embebidos'}
        />
      </div>
    </ThemeContext.Provider>
  );
}

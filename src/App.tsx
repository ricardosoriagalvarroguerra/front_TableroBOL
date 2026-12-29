// Tablero BOL — una pantalla por pestaña, sin scroll de página.
// Cabecera (fecha de corte, origen de datos, acciones) · barra de pestañas con
// una línea de lectura · vista. Los gráficos se amplían en el visor común; la
// pestaña «Biblioteca de gráficos» reúne todo el catálogo con búsqueda.

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ThemeContext } from './theme';
import { useDashboardData } from './useDashboardData';
import { api } from './api';
import { SNAPSHOT, BLOQUEOS } from './data/mockData';
import { NewsModal } from './components/overlays/NewsModal';
import { BloqueoDrawer } from './components/overlays/BloqueoDrawer';
import { NotaEjecutiva } from './components/overlays/NotaEjecutiva';
import { buildCatalog, type ChartDef } from './ui/catalog';
import { Viewer } from './ui/Viewer';
import { Biblioteca } from './ui/Biblioteca';
import { fechaLarga } from './ui/format';
import type { TabCtx } from './ui/tabs/common';
import { Resumen } from './ui/tabs/Resumen';
import { Analisis } from './ui/tabs/Analisis';
import { Cambiario } from './ui/tabs/Cambiario';
import { Precios } from './ui/tabs/Precios';
import { Fiscal } from './ui/tabs/Fiscal';
import { Externo } from './ui/tabs/Externo';
import { Mercados } from './ui/tabs/Mercados';
import { Region } from './ui/tabs/Region';
import { Conflictividad } from './ui/tabs/Conflictividad';
import { Historico } from './ui/tabs/Historico';
import type { Kpi, Noticia, Theme } from './types';

type TabId = 'resumen' | 'cambiario' | 'precios' | 'fiscal' | 'externo' | 'mercados' | 'region' | 'conflictividad' | 'analisis' | 'historico' | 'biblioteca';

const TABS: { id: TabId; label: string; key: string }[] = [
  { id: 'resumen', label: 'Resumen', key: '1' },
  { id: 'cambiario', label: 'Cambiario', key: '2' },
  { id: 'precios', label: 'Precios y actividad', key: '3' },
  { id: 'fiscal', label: 'Fiscal y deuda', key: '4' },
  { id: 'externo', label: 'Externo', key: '5' },
  { id: 'mercados', label: 'Mercados', key: '6' },
  { id: 'region', label: 'Región', key: '7' },
  { id: 'conflictividad', label: 'Conflictividad', key: '8' },
  { id: 'analisis', label: 'Análisis', key: '9' },
  { id: 'historico', label: 'Histórico', key: 'h' },
  { id: 'biblioteca', label: 'Biblioteca de gráficos', key: '0' },
];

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
    // en el móvil la fila de pestañas se desplaza: la activa siempre queda a la vista
    document.getElementById(`tab-${tab}`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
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
      const k = e.key.toLowerCase();
      const destino = TABS.find((x) => x.key === (k === 'b' ? '0' : k));
      if (destino) {
        e.preventDefault(); // la tecla no debe escribirse en el buscador de la biblioteca
        setTab(destino.id);
      } else if (e.key === '/') {
        e.preventDefault();
        searchRef.current?.focus();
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

  // cabecera: la fecha es la del dato más reciente, no la del día en que se mira
  const criticas = alertas.filter((a) => a.nivel === 'alta').length;
  const ultima = indicadores.reduce((m, k) => (k.fecha && k.fecha > m ? k.fecha : m), '');
  const fechaCorte = ultima ? fechaLarga(ultima) : SNAPSHOT.fecha;
  const origen = source === 'api' ? 'BDR en vivo' : source === 'loading' ? 'conectando…' : 'datos locales';
  const C = useMemo(() => Object.fromEntries(catalog.map((c) => [c.id, c])) as Record<string, ChartDef>, [catalog]);
  const ctx: TabCtx = { d: data, by, C, open, openNews, leidas, base };
  // sin bloqueos vigentes, el mapa muestra la ola de mayo–junio: su ficha también se abre
  const bloqueoSel = [...bloqueos, ...BLOQUEOS].find((b) => b.id === bloqueoId) ?? null;

  return (
    <ThemeContext.Provider value={theme}>
      <div className="app">
        <header className="top">
          <div className="brand">
            <h1>Tablero BOL</h1>
            <p>
              Economía de Bolivia · datos al <b>{fechaCorte}</b> ·{' '}
              <span title={`Fuentes:\n${fuentes.map((f) => `${f.name}: ${f.last}`).join('\n')}`}>
                <i className="dot" style={{ background: source === 'api' ? 'var(--up)' : 'var(--axis-cur)', marginRight: 5, marginTop: -2 }} />
                {origen}
              </span>
            </p>
          </div>
          <div className="flex-1" />
          <label className="search" title="Buscar en la biblioteca de gráficos [/]">
            <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden style={{ color: 'var(--fg-3)' }}>
              <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <line x1="11" y1="11" x2="15" y2="15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input ref={searchRef} value={query} placeholder="Buscar gráfico o indicador…" aria-label="Buscar gráficos"
              onChange={(e) => { setQuery(e.target.value); if (e.target.value) setTab('biblioteca'); }} />
            <span className="kbd">/</span>
          </label>
          <nav className="flex items-center gap-4" aria-label="Acciones">
            <button className="linkbtn" onClick={() => setTab('resumen')} title={alertas.map((a) => a.titulo).join('\n')}>
              Alertas {alertas.length > 0 && <b style={{ color: criticas ? 'var(--dn)' : undefined }}>{alertas.length}</b>}
            </button>
            <button className="linkbtn" onClick={() => setNota(true)} title="Nota ejecutiva imprimible [N]">Nota</button>
            <button className="linkbtn" onClick={refrescar} disabled={refreshing} title="Volver a consultar los datos [R]">{refreshing ? 'Actualizando…' : 'Actualizar'}</button>
            <button className="linkbtn" onClick={() => setTheme((x) => (x === 'dark' ? 'light' : 'dark'))} title="Cambiar tema [D]">{theme === 'dark' ? 'Claro' : 'Oscuro'}</button>
          </nav>
        </header>

        <nav className="tabs" role="tablist" aria-label="Secciones">
          {TABS.map((t) => (
            <Fragment key={t.id}>
              {t.id === 'biblioteca' && <span className="sep" aria-hidden />}
              <button role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls="vista" title={`${t.label} [${t.key.toUpperCase()}]`} onClick={() => setTab(t.id)}>{t.label}</button>
            </Fragment>
          ))}
        </nav>

        <main className="view" id="vista" role="tabpanel" aria-labelledby={`tab-${tab}`} key={tab}>
          {tab === 'resumen' && <Resumen {...ctx} />}
          {tab === 'cambiario' && <Cambiario {...ctx} />}
          {tab === 'precios' && <Precios {...ctx} />}
          {tab === 'fiscal' && <Fiscal {...ctx} />}
          {tab === 'externo' && <Externo {...ctx} />}
          {tab === 'mercados' && <Mercados {...ctx} />}
          {tab === 'region' && <Region {...ctx} />}
          {tab === 'conflictividad' && <Conflictividad {...ctx} onSelectBloqueo={setBloqueoId} />}
          {tab === 'analisis' && <Analisis {...ctx} />}
          {tab === 'historico' && <Historico {...ctx} />}
          {tab === 'biblioteca' && <Biblioteca catalog={catalog} query={query} setQuery={setQuery} onOpen={(id, list) => setViewer({ id, list })} />}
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

# Tablero Inteligente BOL · Command Center

Dashboard de inteligencia estratégica sobre Bolivia: un *command center* que
consolida, en una sola vista, las señales relevantes para decisiones
financieras, institucionales y de planificación.

Implementación del **frontend** en **React 18 + TypeScript + Vite + Tailwind CSS**.
Sistema de diseño «tinta sobre papel» (v1.1): tipografía Archivo, fondo claro u oscuro, paneles
sin cajas (un título y una línea fina) y color sólo donde cambia el dato (**azul = mejora**,
**naranja = empeora**).

**Cada pestaña abre con una conclusión** de una frase, calculada con los datos vigentes, y llena la
ventana sin scroll; las listas muestran sólo las filas que entran («+N» indica cuántas quedan). En
pantallas chicas (< 1100 px de ancho o < 600 px de alto) los paneles se apilan. Todo gráfico se
amplía en un visor común (rango, vista serie/anual, estadísticas, CSV) y la **Biblioteca de
gráficos** reúne el catálogo completo con búsqueda.

Reglas de los gráficos: un solo eje por gráfico, líneas rectas entre datos observados (nunca
suavizadas), huecos donde falta el dato y cada punto anual sobre su propio año.

## Estado del proyecto

- [x] **v1.1, más minimalista** — conclusión por pestaña, pestañas nuevas **Precios y actividad**,
  **Fiscal y deuda** e **Histórico** (15 series 2015→hoy en una pantalla), «hoy frente a su
  historia» y proyecciones por fuente en Análisis, dispersión déficit–deuda y panorama regional.
- [x] **Datos y textos al 28-dic-2026** — TCO 11,68 y P2P, RIN al 21-dic (cierres mensuales del BCB
  desde 2021), EMBI diario, 1ª revisión del FMI aprobada, fin del paro por el diésel, PGE 2027,
  56 noticias reales y agenda de enero; cada lectura muestra su fecha (procedencia en [`docs/SOURCES.md`](docs/SOURCES.md)).
- [x] **Rediseño v1.0** — sistema de diseño «tinta sobre papel», pestañas sin scroll y pestaña
  **Biblioteca de gráficos** (búsqueda + galería + visor) que reemplaza a «Histórico».
- [x] **Capa analítica** — pestaña Análisis: tesis, semáforo de 8 dimensiones, indicadores
  derivados en vivo ([`src/analytics.ts`](src/analytics.ts)), proyecciones, escenarios 2027 y
  riesgos; lecturas por pestaña y por KPI ([`src/data/analisis.ts`](src/data/analisis.ts)).
- [x] **Series 2015→hoy** — vista anual en el visor de cada gráfico
  ([`src/data/historico.ts`](src/data/historico.ts)); calificaciones a fin de año en Mercados.
- [x] **BDR** — PostgreSQL: [`db/schema.sql`](db/schema.sql) + [`db/seed.sql`](db/seed.sql), generado
  desde `src/data/` con `node db/generate-seed.mjs`. El backend
  ([Back_TableroBOL](https://github.com/ricardosoriagalvarroguerra/Back_TableroBOL)) la aprovisiona
  sola al arrancar.
- [x] **Tablero vivo (v0.9)** — ingesta automática de 8 fuentes (BCB, Binance P2P, INE IPC y
  comercio, EMBI del BCRD, commodities, noticias RSS, FMI WEO), pestaña **Región**
  (comparador con 8 países de Sudamérica), **alertas** por reglas explícitas, **frescura** de cada
  dato y **nota ejecutiva** imprimible ([`docs/ANALISIS.md`](docs/ANALISIS.md) § 0.5).
- [ ] **Sin conector posible por ahora** — ABC (captcha, no accesible desde fuera de Bolivia) y
  producción de gas de YPFB (sólo boletines en PDF).

## Arquitectura (full-stack)

```
React (este repo) ──fetch──> Fastify (Back_TableroBOL) ──pg──> PostgreSQL (vistas v_*)
        │                                                         ▲
        └── fallback a src/data/ si la API no responde            │
db/schema.sql + db/seed.sql ──npm run sync:db──> Back_TableroBOL/db ── auto-seed al arrancar
```

Flujo para publicar datos nuevos:

```bash
node scripts/traer-series.mjs              # 1) suma a series.ts las observaciones diarias de producción
node db/generate-seed.mjs                  # 2) regenera db/seed.sql desde src/data/
cd ../Back_TableroBOL && npm run sync:db   # 3) copia schema + seed al backend
git commit -am "data: …" && git push       # 4) al desplegar, la API aplica el seed nuevo
```

Si la API no responde, el frontend usa los datos embebidos; el encabezado y el pie indican el
origen («BDR en vivo» / «datos embebidos») y la fecha de corte.

## Pestañas

| Pestaña | Qué muestra |
|---|---|
| Resumen `1` | Tesis del día, 7 indicadores, dólar oficial y paralelo, reservas 2015→hoy, semáforo, lectura, noticias y agenda. |
| Cambiario `2` | Oficial y paralelo (3M–Todo), brecha, reservas en meses de importación, composición de la RIN y cronología del régimen. |
| Precios y actividad `3` | Inflación desde 2018, mensual, PIB, pobreza, desempleo y salario mínimo. |
| Fiscal y deuda `4` | Resultado fiscal, deuda pública y externa, servicio 2026–2028, déficit y deuda en la región, FMI y combustibles. |
| Externo `5` | Exportaciones, saldo mensual, cuenta corriente, gas y precios de exportación. |
| Mercados `6` | EMBI diario y a fin de año, calificaciones desde 2015 y bonos soberanos. |
| Región `7` | Ranking por año, trayectoria, panorama por indicador y déficit–deuda frente a 8 países (FMI, WEO). |
| Conflictividad `8` | Mapa (balotaje, localidades, municipal, bloqueos), bloqueos por día y episodios recientes. |
| Análisis `9` | Derivados, hoy frente a su historia, PIB e inflación según cada fuente, escenarios 2027, riesgos y oportunidades. |
| Histórico `H` | Las 15 series anuales 2015→hoy, una al lado de la otra. |
| Biblioteca de gráficos `0` | Todo el catálogo: búsqueda por texto, filtro por tema y por forma, visor a pantalla completa. |

## Atajos de teclado

- `1`–`9`, `H`, `0` — cambiar de pestaña
- `N` — nota ejecutiva
- `/` — ir a la Biblioteca y buscar
- `D` — alternar modo claro/oscuro
- `R` — refrescar
- `Esc` — cerrar el visor / overlays
- `←` `→` — gráfico anterior / siguiente en el visor

## Desarrollo

```bash
npm install
npm run dev        # servidor de desarrollo (http://localhost:5173)
npm run build      # type-check + build de producción a dist/
npm run preview    # previsualizar el build
npm run typecheck  # solo verificación de tipos
```

## Estructura

```
scripts/
├── bolivia-adm1.geojson           # fuente: límites departamentales (geoBoundaries ADM1)
├── generate-bolivia-map.mjs       # GeoJSON → proyección Mercator → SVG paths (build-time)
└── traer-series.mjs               # producción → src/data/series.ts (antes de regenerar el seed: aplicarlo
                                   #   recarga la base y sólo sobreviven las observaciones del seed)
src/
├── main.tsx                  # punto de entrada
├── App.tsx                   # cabecera, pestañas, visor y atajos
├── useDashboardData.ts       # API → datos; fallback a src/data/
├── analytics.ts · alertas.ts # derivados y reglas de alerta
├── index.css                 # tokens del sistema de diseño + layout sin scroll
├── data/                     # snapshot embebido (fuente del seed de la BDR)
├── ui/
│   ├── ui.tsx                # TabGrid, Panel, Lead, KpiTile, StatTile
│   ├── charts.tsx            # TimeChart, BarChart, RankBars, Sparkline (D3, se adaptan al panel)
│   ├── catalog.tsx           # catálogo de gráficos (Biblioteca + visor)
│   ├── Viewer.tsx            # visor a pantalla completa
│   ├── Biblioteca.tsx        # búsqueda + galería
│   └── tabs/                 # una vista por pestaña (common.tsx: panel de gráfico, listas)
├── viz/                      # piezas de gráfico: barras, puntos en escala, calor, dispersión
└── components/
    ├── BoliviaMap.tsx        # 9 departamentos reales; bloqueos proyectados desde lon/lat
    └── overlays/             # NewsModal, BloqueoDrawer, NotaEjecutiva
```

## Mapa de Bolivia · datos geográficos

El mapa usa **geometría cartográfica real** de los 9 departamentos, no una
silueta dibujada a mano. Pipeline (build-time, `npm run gen:map`):

1. Fuente: **geoBoundaries ADM1** (`scripts/bolivia-adm1.geojson`).
2. Simplificación Douglas–Peucker + corrección de winding (d3-geo es esférico).
3. Proyección **Mercator** ajustada al viewBox → paths SVG compactos.
4. Salida: [`src/data/boliviaGeo.ts`](src/data/boliviaGeo.ts) (~18 KB) con los paths,
   los centroides de etiqueta y `project(lon, lat)`.

Los bloqueos guardan su `[lon, lat]` real en `mockData.ts` y se proyectan en
runtime con la **misma** proyección, así caen sobre su ubicación geográfica
correcta. Para añadir/mover un bloqueo basta con su lon/lat; no hay coordenadas
de pantalla codificadas a mano.

> **Atribución:** límites departamentales de
> [geoBoundaries](https://www.geoboundaries.org/) (Runfola et al.), licencia
> **CC-BY 4.0**. `d3-geo` se usa solo en build-time; no entra al bundle.

## Integración de datos reales (próxima fase)

Los puntos de conexión están marcados con `// TODO` en `src/data/mockData.ts`:

- **BCB** (`bcb.gob.bo`) — tipo de cambio, RIN, IPC.
- **INE** — PIB, inflación, cuentas nacionales.
- **YPFB** — producción de hidrocarburos.
- **ABC** (`transitabilidad.abc.gob.bo`) — bloqueos / transitabilidad RVF.
- **EMBI / mercados** — Bloomberg / Refinitiv / cbonds.
- **Agregador RSS** — La Razón, El Deber, Página Siete, Los Tiempos, ABI, Bloomberg, Reuters.

Las interfaces en `src/types.ts` están pensadas para mapear 1:1 con los
endpoints del backend y las tablas de la base de datos relacional.

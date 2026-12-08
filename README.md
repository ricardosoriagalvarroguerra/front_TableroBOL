# Tablero Inteligente BOL · Command Center

Dashboard de inteligencia estratégica sobre Bolivia: un *command center* que
consolida, en una sola vista, las señales relevantes para decisiones
financieras, institucionales y de planificación.

Implementación del **frontend** en **React 18 + TypeScript + Vite + Tailwind CSS**.
Sistema de diseño «tinta sobre papel» (v1.0): tipografía Archivo, fondo claro u oscuro,
bloques sin cajas separados por aire y una línea fina, etiquetas cortas en mayúscula y color
sólo donde cambia el dato (**azul = mejora**, **naranja = empeora**).

**Una pantalla por pestaña, sin scroll de página:** cada pestaña es una grilla de 12 columnas
que llena el alto de la ventana; los gráficos se adaptan a su bloque y las listas muestran sólo
las filas que entran. En pantallas chicas (< 1024 px de ancho o < 620 px de alto) vuelve al
scroll normal. Todo gráfico se amplía en un visor común (rango, vista serie/anual, estadísticas,
CSV) y la pestaña **Biblioteca de gráficos** reúne el catálogo completo con búsqueda.

## Estado del proyecto

- [x] **Datos al 8-dic-2026** — TCO 12,10 y P2P, IPC de noviembre, RIN al 13-nov, EMBI diario,
  comercio ene–oct, commodities, acuerdo técnico con el FMI, paro del transporte por el diésel,
  37 noticias reales y agenda 8-dic → 12-ene (procedencia en [`docs/SOURCES.md`](docs/SOURCES.md)).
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
node db/generate-seed.mjs                  # 1) regenera db/seed.sql desde src/data/
cd ../Back_TableroBOL && npm run sync:db   # 2) copia schema + seed al backend
git commit -am "data: …" && git push       # 3) al desplegar, la API aplica el seed nuevo
```

Si la API no responde, el frontend usa los datos embebidos; el encabezado y el pie indican el
origen («BDR en vivo» / «datos embebidos») y la fecha de corte.

## Pestañas

| Pestaña | Qué muestra |
|---|---|
| Resumen | 8 indicadores clave, lectura del día, semáforo, tipo de cambio 6 meses, alertas, noticias y agenda. |
| Análisis | Indicadores derivados, proyecciones de consenso, escenarios 2027, PIB e inflación (FMI), riesgos y oportunidades. |
| Cambiario | TCO y paralelo (1M–Máx), brecha desde el régimen flexible, composición de la RIN y cronología. |
| Externo y deuda | Saldo comercial mensual, precios de exportación, deuda externa, servicio de la deuda, combustibles y FMI. |
| Mercados | EMBI (3M–Máx), calificaciones a fin de año, bonos soberanos. |
| Región | Ranking y trayectoria de Bolivia frente a 8 países (FMI, WEO). |
| Conflictividad | Mapa (balotaje, localidades, municipal, bloqueos), bloqueos por día y episodios recientes. |
| Biblioteca de gráficos | Todos los gráficos del tablero: búsqueda por texto, filtro por categoría y visor a pantalla completa. |

## Atajos de teclado

- `1`–`8` — cambiar de pestaña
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
└── generate-bolivia-map.mjs       # GeoJSON → proyección Mercator → SVG paths (build-time)
src/
├── main.tsx                  # punto de entrada
├── App.tsx                   # cabecera, pestañas, visor y atajos
├── useDashboardData.ts       # API → datos; fallback a src/data/
├── analytics.ts · alertas.ts # derivados y reglas de alerta
├── index.css                 # tokens del sistema de diseño + layout sin scroll
├── data/                     # snapshot embebido (fuente del seed de la BDR)
├── ui/
│   ├── charts.tsx            # TimeChart, BarChart, RankBars, Spark (D3, se adaptan al bloque)
│   ├── catalog.tsx           # catálogo de gráficos (Biblioteca + visor)
│   ├── Viewer.tsx            # visor a pantalla completa
│   ├── Biblioteca.tsx        # búsqueda + galería
│   ├── blocks.tsx            # Blk, KpiTile, FitList
│   └── tabs/                 # una vista por pestaña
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

// Datos del "Tablero Inteligente BOL" — snapshot REAL de Bolivia al 28-dic-2026.
// Revisado contra fuentes OFICIALES/primarias (BCB, INE, MEFP, YPFB, ABC, ANH) y
// medios reputados que las citan. Las SERIES históricas usan valores reales
// (corroborados) donde existen; los puntos indicativos se señalan en docs.
// Lo no verificable se marca (s/d, "sector no detallado"). Ver docs/SOURCES.md.
// Coyuntura: primer año de Rodrigo Paz (presidente desde 8-nov-2025), régimen
// cambiario FLEXIBLE (TCO diario del BCB) desde el 29-jun-2026, EFF del FMI aprobado
// el 2-oct (1ª revisión aprobada el 17-dic), recesión por los bloqueos de mayo–junio.
// Al cambiar el corte: `node scripts/traer-series.mjs` y luego `node db/generate-seed.mjs`.

import type {
  Kpi, Bloqueo, Mercados, Noticia, Evento, Fuente, ExternoData, CambiarioData,
} from '../types';
import { HISTORY, PERIODICIDAD, sparkFrom } from './series.ts';
import { HISTORICO, RATINGS_HIST } from './historico.ts';
import { ANALISIS } from './analisis.ts';

export { HISTORICO, ANALISIS };

/** Fecha de corte del snapshot (ancla del calendario y del encabezado). */
export const SNAPSHOT = { iso: '2026-12-28', fecha: '28-dic-2026' } as const;

// ─────────────────────────────────────────────────────────────────────
// MÓDULO A — Indicadores macro (19 KPIs; series fechadas + serie anual 2015→hoy)
// ─────────────────────────────────────────────────────────────────────
const c1 = (v: number) => v.toFixed(1).replace('.', ',');
const c2 = (v: number) => v.toFixed(2).replace('.', ',');
const miles = (v: number) => Math.round(v).toLocaleString('es-BO');

const RAW_KPIS: Kpi[] = [
  {
    id: 'usdbob_oficial',
    label: 'Dólar oficial (TCO)',
    value: 11.68,
    unit: 'Bs',
    fmt: c2,
    delta: -1.9,
    deltaLabel: '−1,9% vs 14 dic',
    sentiment: 'neutral',
    spark: [],
    source: 'BCB · TCO',
    asof: '28 dic',
    def: 'Tipo de Cambio Oficial del BCB: promedio ponderado diario de las compras de dólares del sistema financiero, vigente al día siguiente. Régimen flexible desde el 29-jun-2026 (arrancó en Bs 9,73). Desde la RD 142/2026 (24-sep) el precio de venta de los bancos es libre. Máximo del régimen: Bs 12,64 (9-sep); mínimo después de ese pico: Bs 9,83 (17-sep). Desde octubre se mueve entre 11,67 y 12,12.',
    extra: { label: 'vs fijo 6,96', value: '+67,8%', tone: 'neg' },
  },
  {
    id: 'usdbob_paralelo',
    label: 'Dólar paralelo',
    value: 11.95,
    unit: 'Bs',
    fmt: c2,
    delta: -0.1,
    deltaLabel: '−0,1%',
    sentiment: 'neutral',
    spark: [],
    source: 'Binance P2P · USDT/BOB',
    asof: '28 dic · P2P',
    def: 'Cotización informal de venta: mediana de los primeros avisos de Binance P2P (USDT/BOB), una observación por día. No hay una cotización paralela única; los monitores difieren en unos centavos.',
    extra: { label: 'Brecha', value: '+2,3%', tone: 'neutral' },
  },
  {
    id: 'brecha',
    label: 'Brecha cambiaria',
    value: 2.3,
    unit: '%',
    fmt: c1,
    delta: 0.9,
    deltaLabel: '+0,9 pp',
    sentiment: 'neutral',
    spark: [],
    source: 'derivado · paralelo/TCO',
    asof: '28 dic',
    def: 'Paralelo (venta) ÷ TCO − 1. Con el régimen flexible el premio colapsó de ~42% a cerca de 0; desde agosto oscila entre −3% y +3%: mercado unificado de facto.',
  },
  {
    id: 'rin',
    label: 'Reservas internacionales',
    value: 4126,
    unit: 'M USD',
    fmt: miles,
    delta: 11.1,
    deltaLabel: '+11,1% vs dic',
    sentiment: 'pos',
    spark: [],
    source: 'BCB · RIN',
    asof: '21 dic',
    def: 'Reservas internacionales del BCB al 21-dic-2026: USD 4.126,1 M, con USD 1.232,3 M en divisas (29,9%), tras el segundo desembolso del FMI por USD 207,2 M (BCB, NP 31/2026). El resto es oro (~69%) y DEG y tramo del FMI (~1,5%). Cierres mensuales: 3.965 M en octubre y 3.694 M en noviembre (BCB). En 2025 parte del oro estaba comprometido en operaciones a futuro (USD 742 M a diciembre); ese pasivo está en cero desde octubre.',
    extra: { label: 'Divisas', value: '1.232 M', tone: 'neutral' },
  },
  {
    id: 'cobertura_importaciones',
    label: 'Cobertura de importaciones',
    value: 4.4,
    unit: 'meses',
    fmt: c1,
    delta: 0.5,
    deltaLabel: '+0,5 m vs nov',
    sentiment: 'pos',
    spark: [],
    source: 'derivado · RIN/importaciones',
    asof: '21 dic',
    def: 'Reservas ÷ importaciones mensuales promedio de ene–oct 2026 (USD 941 M). Sin el oro, las divisas (1.232 M) cubren ~1,3 meses.',
    extra: { label: 'En divisas', value: '1,3 m', tone: 'neg' },
  },
  {
    id: 'embi',
    label: 'Riesgo país (EMBI)',
    value: 645,
    unit: 'pb',
    fmt: miles,
    delta: 42,
    deltaLabel: '+42 pb',
    sentiment: 'neg',
    spark: [],
    source: 'JP Morgan · serie del BCRD',
    asof: '24 dic',
    def: 'Diferencial del EMBI de Bolivia sobre los bonos del Tesoro de EE.UU. (JP Morgan, serie del BCRD). Bajó de 2.087 pb (fin de 2024) a 673 (fin de 2025) y a ~400 en agosto de 2026; subió desde mediados de noviembre y tocó 656 pb el 18-dic, el valor más alto desde enero.',
  },
  {
    id: 'ipc',
    label: 'Inflación interanual',
    value: 7.83,
    unit: '%',
    fmt: c2,
    delta: 0.75,
    deltaLabel: '+0,75 pp',
    sentiment: 'neg',
    spark: [],
    source: 'INE · IPC',
    asof: 'nov 2026',
    def: 'Variación del IPC a doce meses (INE). Noviembre: 7,83% interanual, +1,10% mensual y 7,2% acumulado en el año. Bajó desde 20,4% (dic-2025) por efecto base y sube desde agosto, con el fin del subsidio al diésel (19-sep) y la suba de pasajes. La inflación núcleo es de 3,86% (BCB, noviembre).',
    extra: { label: 'Mensual', value: '+1,10%', tone: 'neg' },
  },
  {
    id: 'ipc_mensual',
    label: 'Inflación mensual',
    value: 1.10,
    unit: '%',
    fmt: c2,
    delta: -0.97,
    deltaLabel: '−0,97 pp',
    sentiment: 'neg',
    // INE, var. mensual: jun 2,15 · jul −2,79 · ago 1,10 · sep 0,85 · oct 2,07 · nov 1,10
    spark: [2.15, -2.79, 1.1, 0.85, 2.07, 1.1],
    source: 'INE · IPC',
    asof: 'nov 2026',
    def: 'Variación mensual del IPC. Julio fue negativa (−2,79%) por la normalización del abastecimiento tras los bloqueos; desde agosto vuelve a subir: +2,07% en octubre (diésel, pasajes) y +1,10% en noviembre.',
  },
  {
    id: 'pib',
    label: 'PIB real',
    value: -3.27,
    unit: '% 1S',
    fmt: c2,
    delta: -1.69,
    deltaLabel: '−1,7 pp',
    sentiment: 'neg',
    spark: [],
    source: 'INE · cuentas nacionales',
    asof: '1S 2026',
    def: 'PIB real acumulado ene–jun 2026: −3,27% (INE, 30-oct). El 2T cayó −5,94% interanual por los 53 días de bloqueos de mayo–junio. 2025 cerró en −1,58%. El BCB estima −3,2% acumulado al 3T; el INE lo publica a fin de enero. Proyección 2026: FMI −3,0% · Banco Mundial −2,8% · BCB −3,4% · CEPAL +0,2%.',
    extra: { label: '2T', value: '−5,94%', tone: 'neg' },
  },
  {
    id: 'gas',
    label: 'Producción de gas',
    value: 27.34,
    unit: 'MMm³/d',
    fmt: c1,
    delta: -5.9,
    deltaLabel: '−5,9% a/a',
    sentiment: 'neg',
    spark: [],
    source: 'YPFB',
    asof: 'dic 2025 · sin actualizar',
    def: 'Producción de gas natural a dic-2025 (27,34 MMm³/d), en declive estructural desde ~59 en 2015. Sin dato mensual oficial de 2026; el Ministerio estima 25,25 MMm³/d de promedio. Reservas probadas: 2,30 TCF, mínimo en 20 años (Fundación Milenio). Exportaciones de gas ene–oct 2026: USD 917 M (−1,9% a/a).',
  },
  {
    id: 'salario_minimo',
    label: 'Salario mínimo',
    value: 3300,
    unit: 'Bs',
    fmt: miles,
    delta: 20,
    deltaLabel: '+20%',
    sentiment: 'pos',
    spark: [],
    source: 'DS 5516',
    asof: 'ene 2026',
    def: 'Salario mínimo nacional de Bs 3.300 desde enero de 2026 (+20% sobre Bs 2.750). El ajuste de 2027 se negocia desde enero en mesas con sindicatos y empresarios; hay pedidos de hasta 60% y de Bs 7.000 de mínimo.',
  },
  {
    id: 'fiscal',
    label: 'Resultado fiscal',
    value: -12.2,
    unit: '% PIB',
    fmt: c1,
    delta: -2.1,
    deltaLabel: '−2,1 pp',
    sentiment: 'neg',
    spark: [],
    source: 'MEFP',
    asof: 'cierre 2025',
    def: 'Déficit del SPNF de 2025: −12,2% del PIB. Meta 2026 (PGE reformulado y programa con el FMI): −9,2%. El PGE 2027 apunta a −6,7% y a cero financiamiento del BCB; la Asamblea entró en receso sin votarlo y rige desde el 1-ene-2027 por fuerza de ley.',
    extra: { label: 'Meta 2026', value: '−9,2%', tone: 'neutral' },
  },
  {
    id: 'deuda_externa',
    label: 'Deuda externa pública',
    value: 26.1,
    unit: '% PIB',
    fmt: c1,
    delta: -0.4,
    deltaLabel: '−0,4 pp',
    sentiment: 'pos',
    spark: [],
    source: 'BCB · deuda externa',
    asof: 'sep 2026',
    def: 'Deuda externa pública de mediano y largo plazo: USD 14.117,2 M al 30-sep-2026 (26,1% del PIB, último ratio publicado). Saldo preliminar al 31-oct: USD 14.586,6 M (incluye FMI USD 211 M y bonos USD 2.287 M). El 21-dic se sumaron USD 207 M del FMI y se promulgaron créditos por USD 845 M.',
    extra: { label: 'Stock oct', value: '14.587 M', tone: 'neutral' },
  },
  {
    id: 'exportaciones',
    label: 'Exportaciones',
    value: 11733.4,
    unit: 'M USD',
    fmt: miles,
    delta: 52.4,
    deltaLabel: '+52%',
    sentiment: 'pos',
    spark: [],
    source: 'INE · comercio exterior',
    asof: 'ene–oct 2026',
    def: 'Exportaciones acumuladas ene–oct 2026: USD 11.733 M (+52% interanual), ya por encima de todo 2025 (USD 9.702 M), impulsadas por la minería (oro) y la soya. Octubre: USD 1.367 M. Los exportadores (Caneb) proyectan casi USD 14.000 M para el año.',
  },
  {
    id: 'balanza_saldo',
    label: 'Balanza comercial',
    value: 99,
    unit: 'M USD',
    fmt: miles,
    delta: -72.4,
    deltaLabel: '−72 M',
    sentiment: 'neg',
    spark: [],
    source: 'INE',
    asof: 'oct 2026',
    def: 'Saldo comercial de octubre: superávit de USD 99 M (X 1.366,7 · M 1.267,7). Acumulado ene–oct: +USD 2.320 M, frente a déficits en 2023–2025. Sólo julio (−4 M) quedó en rojo en los últimos 13 meses.',
    extra: { label: 'Ene–oct', value: '+2.320 M', tone: 'pos' },
  },
  {
    id: 'cuenta_corriente',
    label: 'Cuenta corriente',
    value: -2.1,
    unit: '% PIB',
    fmt: c1,
    delta: 0.6,
    deltaLabel: '+0,6 pp',
    sentiment: 'pos',
    spark: [],
    source: 'BCB · balanza de pagos',
    asof: '2025',
    def: 'Saldo de la cuenta corriente de 2025: déficit de USD 1.218 M (~2,1% del PIB). En el 1S-2026 giró a superávit de USD 1.376 M por el auge exportador y la caída de importaciones.',
  },
  {
    id: 'deuda_publica',
    label: 'Deuda pública total',
    value: 83.3,
    unit: '% PIB',
    fmt: c1,
    delta: 0.1,
    deltaLabel: '+0,1 pp',
    sentiment: 'neg',
    spark: [],
    source: 'FMI · WEO oct-2026',
    asof: '2025 (est.)',
    def: 'Deuda bruta del gobierno general en % del PIB (FMI, WEO oct-2026): pasó de 34% en 2015 a ~83% en 2025, impulsada por la deuda interna con el BCB. El FMI proyecta ~100% para 2026 por la depreciación y la recesión.',
  },
  {
    id: 'desempleo',
    label: 'Desempleo urbano',
    value: 3.4,
    unit: '%',
    fmt: c1,
    delta: 0.3,
    deltaLabel: '+0,3 pp',
    sentiment: 'neg',
    spark: [],
    source: 'INE · ECE',
    asof: '2T 2026',
    def: 'Tasa de desempleo urbano (Encuesta Continua de Empleo del INE): 3,4% en el 2T-2026. La informalidad es alta, así que el desempleo abierto subestima el deterioro laboral.',
  },
  {
    id: 'pobreza',
    label: 'Pobreza moderada',
    value: 44.7,
    unit: '%',
    fmt: c1,
    delta: 6.6,
    deltaLabel: '+6,6 pp',
    sentiment: 'neg',
    spark: [],
    source: 'INE',
    asof: '2025',
    def: 'Población bajo la línea de pobreza moderada (INE, metodología con base 2016): 44,7% en 2025, desde 38,1% en 2024, por la inflación de 20%. Pobreza extrema: 16,7%.',
  },
];

// Adjunta a cada KPI su cadencia real (periodicidad) y su SERIE HISTÓRICA fechada
// real y validada (src/data/series.ts). El sparkline corto de las tarjetas se deriva
// de esa misma serie, así tarjeta y modal son siempre coherentes.
// Fecha del último dato de los KPIs sin serie fechada (el resto la toma de la serie).
const FECHA_DATO: Record<string, string> = {
  exportaciones: '2026-10-31',
  cuenta_corriente: '2025-12-31',
  pobreza: '2025-12-31',
  deuda_publica: '2025-12-31',
  desempleo: '2026-06-30',
};
const PERIODICIDAD_EXTRA: Record<string, Kpi['periodicidad']> = {
  exportaciones: 'mensual',
  cuenta_corriente: 'anual',
  pobreza: 'anual',
  deuda_publica: 'anual',
  desempleo: 'trimestral',
};

export const KPIS: Kpi[] = RAW_KPIS.map((k) => {
  const h = HISTORY[k.id];
  k = { ...k, fecha: FECHA_DATO[k.id] ?? h?.[h.length - 1]?.f };
  const an = HISTORICO[k.id];
  const base = { ...k, periodicidad: PERIODICIDAD[k.id] ?? PERIODICIDAD_EXTRA[k.id], historico: an?.serie, historicoNota: an?.nota };
  if (h && h.length) return { ...base, history: h, spark: sparkFrom(h) };
  // sin serie fechada: el sparkline usa la serie anual (si existe)
  return !k.spark.length && an ? { ...base, spark: an.serie.map((p) => p.valor) } : base;
});

// ─────────────────────────────────────────────────────────────────────
// MÓDULO B — Bloqueos (ABC · última ola georreferenciada, junio 2026)
// Conteo real ABC: 78 (6-jun) → 93 (8-jun, pico) → 79 (9) → 77 (13) → 68 (14) →
// 52 (15). Abajo: MUESTRA georreferenciada representativa de 22 puntos reales
// (coords aprox. de la localidad/tramo), con concentración occidente andino +
// Chapare. Liderazgo: cocaleros del trópico, COB, Túpac Katari, afines a Evo.
// Ver docs/SOURCES.md.
// ─────────────────────────────────────────────────────────────────────
export const BLOQUEOS: Bloqueo[] = [
  { id: 'b1', dept: 'Cochabamba', ruta: 'Ruta 4 (corredor Cochabamba–Santa Cruz, tramo trópico)', km: 'Chimoré – Villa Tunari (trópico/Chapare)', lon: -65.13, lat: -16.87, sector: 'Seis Federaciones del Trópico (cocaleros afines a Evo Morales)', motivo: 'Exigir la renuncia de Rodrigo Paz; rechazo al Estado de Excepción', dia: 36, severidad: 'alta', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b2', dept: 'Cochabamba', ruta: 'Ruta 4 (Cochabamba–Santa Cruz, tramo Colomi–Sacaba)', km: 'Sacaba · cruce Tiraque (Colomi–Sacaba)', lon: -66.04, lat: -17.4, sector: 'Cocaleros / sectores afines a Evo Morales', motivo: 'Bloqueo por renuncia de Rodrigo Paz', dia: 41, severidad: 'alta', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b3', dept: 'Cochabamba', ruta: 'Ruta 4 (Cochabamba–Oruro, sector Parotani)', km: 'Parotani – Llavini', lon: -66.36, lat: -17.55, sector: 'Mineros / sectores movilizados', motivo: 'Medida de presión; renuncia de Paz', dia: 39, severidad: 'alta', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b4', dept: 'Cochabamba', ruta: 'Ruta 4 (Cochabamba–Oruro, sector El Confital)', km: 'Confital · sector Japo Kasa', lon: -66.78, lat: -17.62, sector: 'Sectores afines a Evo Morales / campesinos', motivo: 'Bloqueo por renuncia de Paz', dia: 40, severidad: 'alta', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b5', dept: 'Cochabamba', ruta: 'Ruta departamental Independencia–Tiquipaya (valle)', km: 'Independencia – Tiquipaya', lon: -66.81, lat: -17.07, sector: 'Campesinos / sectores movilizados', motivo: 'Medida de presión por renuncia de Paz', dia: 39, severidad: 'media', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b6', dept: 'Cochabamba', ruta: 'Ruta del valle alto Tarata–Anzaldo', km: 'Tarata – Anzaldo', lon: -66.02, lat: -17.61, sector: 'Campesinos del valle / afines a Evo', motivo: 'Bloqueo por renuncia de Paz', dia: 38, severidad: 'media', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b7', dept: 'Cochabamba', ruta: 'Ruta 4 (límite interdepartamental Oruro–Cochabamba)', km: 'Límite Oruro–Cochabamba · sector Tukiña', lon: -66.95, lat: -17.68, sector: 'Sectores movilizados afines a Evo', motivo: 'Medida de presión; renuncia de Paz', dia: 38, severidad: 'media', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b8', dept: 'La Paz', ruta: 'Ruta 19 / corredor a frontera Perú (Desaguadero)', km: 'Desaguadero – Patamanta', lon: -68.66, lat: -16.56, sector: 'COB / juntas vecinales / afines a Evo', motivo: 'Exigir la renuncia de Rodrigo Paz', dia: 36, severidad: 'alta', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b9', dept: 'La Paz', ruta: 'Ruta 1 · carretera La Paz–Oruro', km: 'Patacamaya – Sica Sica · La Huachaca', lon: -67.92, lat: -17.25, sector: 'Confederación Túpac Katari / campesinos', motivo: 'Bloqueo por renuncia de Paz', dia: 40, severidad: 'alta', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b10', dept: 'La Paz', ruta: 'Ruta hacia Colquiri (zona minera)', km: 'Alcantarilla – Colquiri', lon: -67.34, lat: -17.36, sector: 'Mineros / sectores afines a Evo', motivo: 'Medida de presión; renuncia de Paz', dia: 39, severidad: 'media', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b11', dept: 'La Paz', ruta: 'Ruta altiplánica Tiwanaku–Guaqui (hacia Desaguadero)', km: 'Tiwanaku – Guaqui', lon: -68.78, lat: -16.59, sector: 'Túpac Katari / campesinos del altiplano', motivo: 'Bloqueo por renuncia de Paz', dia: 37, severidad: 'media', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b12', dept: 'La Paz', ruta: 'Salidas de El Alto hacia Laja / Copacabana', km: 'Alto Lima – Río Seco (El Alto)', lon: -68.2, lat: -16.49, sector: 'Juntas vecinales / COB / afines a Evo', motivo: 'Bloqueo y disturbios; renuncia de Paz', dia: 34, severidad: 'alta', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b13', dept: 'La Paz', ruta: 'Ruta 1 · sector Panduro (La Paz–Oruro)', km: 'Luribay – límite La Paz/Oruro · Panduro', lon: -67.55, lat: -17.42, sector: 'Campesinos / sectores movilizados', motivo: 'Medida de presión por renuncia de Paz', dia: 38, severidad: 'media', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b14', dept: 'Oruro', ruta: 'Ruta 1 y Ruta 0052 (Oruro–La Paz / Caihuasi)', km: 'Caracollo · marcha por la vida (San Andrés)', lon: -67.2, lat: -17.69, sector: 'Sectores evistas / mineros / COD Oruro', motivo: 'Exigir la renuncia de Paz', dia: 42, severidad: 'alta', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b15', dept: 'Oruro', ruta: 'Ruta 1 · Oruro–Potosí (sector Challapata)', km: 'Challapata – Crucero · Aguas Calientes', lon: -66.77, lat: -18.9, sector: 'Campesinos / sectores afines a Evo', motivo: 'Bloqueo por renuncia de Paz', dia: 39, severidad: 'alta', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b16', dept: 'Oruro', ruta: 'Ruta 0052 / Ruta 1 (norte de Oruro)', km: 'Paria – Caihuasi · Ocatavi / Lequepalca', lon: -67.1, lat: -17.85, sector: 'Sectores movilizados afines a Evo', motivo: 'Medida de presión; renuncia de Paz', dia: 39, severidad: 'media', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b17', dept: 'Potosí', ruta: 'Ruta hacia el norte de Potosí', km: 'Puente Río Colorado – Chakapuco', lon: -66.3, lat: -19.3, sector: 'Cooperativistas mineros / sectores movilizados', motivo: 'Medida de presión por renuncia de Paz', dia: 36, severidad: 'media', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b18', dept: 'Potosí', ruta: 'Ruta 5 / acceso a la ciudad de Potosí (Tarapaya)', km: 'Yocalla – Tarapaya', lon: -65.85, lat: -19.5, sector: 'Sectores movilizados afines a Evo', motivo: 'Bloqueo por renuncia de Paz', dia: 36, severidad: 'media', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b19', dept: 'Potosí', ruta: 'Ruta 14 · sur de Potosí (hacia Tarija)', km: 'Vitichi – Totoca', lon: -65.48, lat: -20.48, sector: 'Campesinos / sectores movilizados', motivo: 'Medida de presión; renuncia de Paz', dia: 35, severidad: 'baja', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b20', dept: 'Chuquisaca', ruta: 'Ruta 6 · Sucre–Tarabuco–Zudáñez', km: 'Yamparáez – Tarabuco · Montera', lon: -64.92, lat: -19.18, sector: 'Campesinos / sectores afines a Evo', motivo: 'Exigir la renuncia de Paz', dia: 37, severidad: 'media', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b21', dept: 'Santa Cruz', ruta: 'Ruta 4 · corredor Cochabamba–Santa Cruz (puente Ichilo)', km: 'San Germán · cercanías al Puente Ichilo', lon: -64.3, lat: -17.42, sector: 'Sectores movilizados afines a Evo', motivo: 'Bloqueo en frontera departamental; renuncia de Paz', dia: 34, severidad: 'media', fuente: 'ABC · transitabilidad RVF' },
  { id: 'b22', dept: 'Santa Cruz', ruta: 'Ruta 4 / Ruta 9 · Santa Cruz–Trinidad (San Julián)', km: 'Los Troncos – Núcleo I (San Julián)', lon: -62.5, lat: -17.1, sector: 'Sectores movilizados / interculturales', motivo: 'Medida de presión por renuncia de Paz', dia: 33, severidad: 'baja', fuente: 'ABC · transitabilidad RVF' },
];

// Conteo real ABC (transitabilidad RVF). Los 22 puntos de arriba son la muestra
// georreferenciada del conflicto (mayo–jun 2026), ya resuelto. Ver docs/SOURCES.md.
export const BLOQUEOS_INFO = {
  asof: '28 dic 2026',
  total: 0,
  pico: 93,
  picoFecha: '8 jun',
  tendencia: 'baja' as const,
  fuente: 'ABC · transitabilidad RVF + prensa',
  /** Último conteo publicado (prensa, sin georreferenciar). `total` queda en 0: la
   *  lista BLOQUEOS es la ola de mayo–junio y no está activa. */
  vigentes: { puntos: 0, fecha: '13 dic', lugar: 'red vial expedita, según la ABC', motivo: '', fuente: 'ABC vía eju.tv (13-dic)' },
  nota: 'Sin ola nacional de bloqueos desde el 23-jun (fin de los 54 días de mayo–junio; pico de 93 puntos el 8-jun). El paro del transporte por el precio del diésel (DS 5716) empezó el 30-nov con 11 puntos (ABC) y se desactivó con el acuerdo del 9-dic; los últimos cortes, en Santa Cruz, se levantaron el 12-dic. El 13-dic la ABC no registraba bloqueos; las restricciones informadas el 28-dic son por derrumbes.',
  /** Episodios de conflictividad posteriores a la ola de mayo–junio (prensa). */
  episodios: [
    { fecha: '27 dic', titulo: 'Sindicatos piden hasta 60% de aumento; la COB evalúa un ampliado', lugar: 'Nacional', tono: 'neg' as const },
    { fecha: '17 dic', titulo: 'Termina el estado de excepción tras 180 días', lugar: 'Nacional', tono: 'accent' as const },
    { fecha: '12-13 dic', titulo: 'La Policía levanta los últimos cortes; la ABC no registra bloqueos', lugar: 'Santa Cruz', tono: 'pos' as const },
    { fecha: '11 dic', titulo: 'Interculturales mantienen 5 bloqueos (ABC)', lugar: 'Santa Cruz', tono: 'neg' as const },
    { fecha: '9 dic', titulo: 'Acuerdo Gobierno–choferes: se modificará el DS 5716 y su fórmula', lugar: 'Cochabamba', tono: 'pos' as const },
    { fecha: '5-8 dic', titulo: 'El paro se debilita: persisten 3–4 bloqueos', lugar: 'Santa Cruz', tono: 'neg' as const },
    { fecha: '4 dic', titulo: 'Se rompe el diálogo Gobierno–choferes; diésel baja a Bs 18,55', lugar: 'Santa Cruz', tono: 'neg' as const },
    { fecha: '2 dic', titulo: 'Tercer día de paro: 6 bloqueos; preacuerdo con el transporte pesado paceño', lugar: '4 dptos.', tono: 'neg' as const },
    { fecha: '30 nov', titulo: 'Paro indefinido del transporte: 11 puntos de bloqueo (ABC)', lugar: '4 dptos.', tono: 'neg' as const },
    { fecha: '27 nov', titulo: 'Marcha nacional de la COB contra el alza del diésel', lugar: 'La Paz', tono: 'neg' as const },
    { fecha: '24-26 nov', titulo: 'Choferes bloquean ~40 puntos en Sucre; 27 aprehendidos', lugar: 'Chuquisaca', tono: 'neg' as const },
    { fecha: '20 nov', titulo: 'Marcha y bloqueos del magisterio contra la descentralización', lugar: 'Nacional', tono: 'neg' as const },
    { fecha: '11-12 nov', titulo: 'Choques en el puesto antidroga El Castillo; cocaleros lo queman', lugar: 'Chapare', tono: 'neg' as const },
  ],
};

// ─────────────────────────────────────────────────────────────────────
// MÓDULO C — Mercados (revisados al 28-dic-2026)
// ─────────────────────────────────────────────────────────────────────
export const MERCADOS: Mercados = {
  // Bonos: sin cotización pública corroborada desde junio (último dato verificado).
  bonos: [
    { id: 'BOL28', name: 'BOL 4,50% 2028', price: 94.88, yield: 7.68, spread: 368, chg: +0.53 },
    { id: 'BOL31', name: 'BOL 9,45% 2031', price: 96.6, yield: 10.3, spread: 640, chg: -0.5 },
  ],
  embi: {
    value: 645,
    chg: 42,
    series: sparkFrom(HISTORY['embi']),
    history: HISTORY['embi'],
    fecha: '2026-12-24',
  },
  cds5y: { value: null, chg: 0, note: 'sin mercado público líquido' },
  ratings: [
    // sin acciones publicadas entre el 17-nov y el 28-dic. Fitch no asigna perspectiva en CCC.
    { agencia: 'Moody’s', rating: 'Caa2', outlook: 'Positiva', actualizado: 'sep 2026' },
    { agencia: 'S&P', rating: 'CCC+', outlook: 'Estable', actualizado: 'mar 2026' },
    { agencia: 'Fitch', rating: 'CCC', outlook: '—', actualizado: 'ene 2026' },
  ],
  // composición al 21-dic-2026: total 4.126,1 y divisas 1.232,3 (BCB, NP 31/2026); DEG y
  // tramo del FMI, 59,9 (BCB, semanal al 18-dic); el oro sale por diferencia (~2.834).
  reservas: { oro: 68.7, divisas: 29.9, deg: 1.4 },
  ratingsHistoria: RATINGS_HIST,
};

// ─────────────────────────────────────────────────────────────────────
// MÓDULO Externo & Deuda (datos oficiales al 28-dic-2026)
// ─────────────────────────────────────────────────────────────────────
export const EXTERNO: ExternoData = {
  // cierres del 24-dic-2026 (copia de la ingesta en vivo del API). polarity 'up' = mayor precio favorece a Bolivia.
  // Variaciones: sólo las publicadas; el resto queda s/d.
  commodities: [
    { id: 'oro', label: 'Oro', value: 3646.7, unit: 'USD/oz', chgMensual: 2.38, chgAnual: -19.01, polarity: 'up', source: 'COMEX (Yahoo Finance)', asof: '24 dic' },
    { id: 'plata', label: 'Plata', value: 42.424, unit: 'USD/oz', chgMensual: 4.08, chgAnual: -40.27, polarity: 'up', source: 'COMEX (Yahoo Finance)', asof: '24 dic' },
    { id: 'zinc', label: 'Zinc', value: 3688, unit: 'USD/t', chgMensual: 0.63, chgAnual: null, polarity: 'up', source: 'LME cash (Westmetall)', asof: '24 dic' },
    { id: 'estano', label: 'Estaño', value: 41505, unit: 'USD/t', chgMensual: 1.67, chgAnual: null, polarity: 'up', source: 'LME cash (Westmetall)', asof: '24 dic' },
    { id: 'gas_hh', label: 'Gas natural (Henry Hub)', value: 3.444, unit: 'USD/MMBtu', chgMensual: 3.64, chgAnual: -18.81, polarity: 'none', source: 'NYMEX (Yahoo Finance)', asof: '24 dic', nota: 'referencia EE.UU.' },
    { id: 'soya', label: 'Soya', value: 12.79, unit: 'USD/bushel', chgMensual: 3.65, chgAnual: 20.29, polarity: 'up', source: 'CBOT (Yahoo Finance)', asof: '24 dic' },
  ],
  deuda: { externaStock: 14117.2, externaPct: 26.1, totalPct: null, asof: 'sep 2026', source: 'BCB' },
  balanza: { exportaciones: 1366.7, importaciones: 1267.7, saldo: 99, periodo: 'octubre 2026', source: 'INE' },
  combustibles: {
    especial: 6.96, premium: 11.0, diesel: 17.18,
    nota: 'Diésel con precio de fórmula (DS 5716): 17,95 (18-sep) → 20,57 (24-nov) → 18,86 (30-nov) → 18,55 (4-dic) → 17,83 (10-dic) → 17,67 (15-dic) → 17,18 (24-dic), según la ANH. La gasolina sigue subsidiada: YPFB había anunciado el fin para el 12-ene-2027 y el 27-dic el Gobierno negó un alza en esa fecha.',
    source: 'ANH · DS 5716 · YPFB',
  },
  servicio: { y2026: 1967, y2027: 1670, y2028: 1945, source: 'BCB' },
  analitica: {
    gasExportUsd: 917.3, gasExportPeriodo: 'ene–oct 2026', gasExportVar: -1.9,
    ccPct: null, ccUsd: 1376, ccPeriodo: '1S 2026',
    remesasUsd: 752.6, remesasPeriodo: 'ene–ago 2026',
    bolivianizacion: 90.1, bolivPeriodo: '18 dic 2026',
    finMonetarioFlujo: 5894, finMonetarioProg: 826, finMonetarioPeriodo: 'ene–abr 2026',
    fmiEstado: '1ª revisión aprobada · 17 dic', fmiMonto: 1900,
    fmiNota: 'EFF de 36 meses (DEG 1.369 M) aprobado el 2-oct. El Directorio concluyó la 1ª revisión el 17-dic. Desembolsos recibidos por el BCB: USD 211,3 M en octubre y 207,2 M el 21-dic. El 21-dic se promulgaron además créditos por USD 845 M: Banco Mundial 500, BID 250 y CAF 95.',
    source: 'BCB · INE · FMI · BID · BM',
  },
};

// ─────────────────────────────────────────────────────────────────────
// MÓDULO G — Monitor cambiario (metadatos del régimen flexible)
// Las cotizaciones vivas salen de los KPIs usdbob_* y sus series diarias
// (src/data/series.ts); esto aporta régimen, cronología y lectura.
// ─────────────────────────────────────────────────────────────────────
export const CAMBIARIO: CambiarioData = {
  fijoValor: 6.96,
  fijoDesde: 'nov-2011',
  flexDesde: '29-jun-2026',
  reglas: [
    'El BCB publica el TCO cada día hábil; rige la jornada siguiente.',
    'TCO = promedio ponderado de las compras de dólares del sistema financiero.',
    'Desde la RD 142 (24-sep) la venta bancaria es libre: no hay tope TCO + Bs 0,10.',
    'El FMI admite intervención sólo ante condiciones desordenadas.',
  ],
  hitos: [
    { etiqueta: '26 jun', titulo: 'Fin del tipo de cambio fijo de Bs 6,96', tono: 'neg' },
    { etiqueta: '29 jun', titulo: 'Arranca el TCO flexible en Bs 9,73', tono: 'accent' },
    { etiqueta: '9 sep', titulo: 'Máximo del régimen: Bs 12,64', tono: 'neg' },
    { etiqueta: '17 sep', titulo: 'Mínimo tras la caída abrupta: Bs 9,83', tono: 'pos' },
    { etiqueta: '24 sep', titulo: 'RD 142: venta bancaria libre, TCO único', tono: 'accent' },
    { etiqueta: '2 oct', titulo: 'El FMI aprueba el EFF (USD 1.900 M)', tono: 'pos' },
    { etiqueta: '25 nov', titulo: 'Acuerdo técnico con el FMI en la 1ª revisión', tono: 'pos' },
    { etiqueta: '8 dic', titulo: 'TCO en Bs 12,10; el paralelo cotiza por debajo', tono: 'neutral' },
    { etiqueta: '17 dic', titulo: 'El Directorio del FMI aprueba la 1ª revisión', tono: 'pos' },
    { etiqueta: '21 dic', titulo: 'Entran USD 207 M del FMI; divisas en 1.232 M', tono: 'pos' },
    { etiqueta: '28 dic', titulo: 'TCO en Bs 11,68, piso de la banda desde octubre', tono: 'neutral' },
  ],
  umbralCombustible: 10.4003,
  presion: {
    rinTotal: 4126,
    rinLiquidas: 1232.3,
    coberturaDivisas: '~1,3 meses',
    nota: 'Las reservas cerraron noviembre en 3.694 M y llegaron a 4.126 M el 21-dic (BCB): las divisas pasaron de 776 a 1.232 M, con 207 M del FMI. Cerca de 70% sigue siendo oro.',
  },
  lectura: [
    { titulo: 'Unificación, no flotación libre', texto: 'El TCO se mueve desde octubre en una banda estrecha (11,7–12,1) y la brecha no pasa de 3%.' },
    { titulo: 'El traspaso a precios sigue', texto: 'La inflación interanual sube por cuarto mes (7,83% en noviembre); la baja del diésel en diciembre ayuda.' },
    { titulo: 'La gasolina, pendiente', texto: 'Con el TCO sobre Bs 10,40 el subsidio sigue activo; el programa con el FMI prevé retirarlo en 2027.' },
    { titulo: 'El ancla se renovó', texto: 'El FMI aprobó la 1ª revisión el 17-dic y desembolsó USD 207 M el 21-dic.' },
  ],
  source: 'BCB · MEFP · INE · FMI',
};

// ─────────────────────────────────────────────────────────────────────
// MÓDULO D — Feed de noticias (titulares reales sep–dic 2026)
// ─────────────────────────────────────────────────────────────────────
export const NOTICIAS: Noticia[] = [
  {"id": "n135", "t": "−3h", "mins": 182, "fuente": "eju.tv", "tag": "Económico", "titular": "Vuelven las filas en la refinería de Santa Cruz y la Gobernación exige reformas en YPFB", "resumen": "El Gobierno anuncia para la primera semana de enero los resultados de la intervención a YPFB y la ANH.", "breaking": true, "keywords": ["YPFB", "combustibles", "Santa Cruz"], "url": "https://eju.tv/2026/12/vuelven-las-filas-en-la-refineria-guillermo-elder-bell-y-la-gobernacion-crucena-exige-reformas-en-ypfb/"},
  {"id": "n134", "t": "−8h", "mins": 485, "fuente": "eju.tv", "tag": "Económico", "titular": "Seis cambios en el precio del diésel reabren el debate sobre un fondo de estabilización", "resumen": "De Bs 17,95 en septiembre a 20,57 en noviembre y 17,18 desde el 24-dic; el transporte pide amortiguar las alzas.", "breaking": false, "keywords": ["diésel", "ANH", "DS 5716"], "relacionados": ["IPC"], "url": "https://eju.tv/2026/12/seis-cambios-en-el-precio-del-diesel-reabren-debate-sobre-un-fondo-de-estabilizacion/"},
  {"id": "n133", "t": "−1d", "mins": 1937, "fuente": "eju.tv", "tag": "Social", "titular": "Organizaciones sindicales unen propuestas por un incremento salarial del 60%", "resumen": "Los empresarios ven inviable más de 20%; el Gobierno instalará las mesas en enero.", "breaking": false, "keywords": ["salario mínimo", "COB"], "url": "https://eju.tv/2026/12/organizaciones-unen-propuestas-por-un-incremento-salarial-del-60/"},
  {"id": "n132", "t": "−1d", "mins": 1987, "fuente": "eju.tv", "tag": "Económico", "titular": "El Gobierno desmiente que vaya a levantar en enero la subvención a la gasolina", "resumen": "Califica de «falso» que el litro suba a Bs 19 desde el 12-ene; el programa con el FMI prevé retirar el subsidio en 2027.", "breaking": true, "keywords": ["gasolina", "subsidio", "FMI"], "relacionados": ["IPC"], "url": "https://eju.tv/2026/12/gobierno-desmiente-version-de-que-levantaria-en-enero-la-subvencion-a-la-gasolina/"},
  {"id": "n131", "t": "−2d", "mins": 2942, "fuente": "eju.tv", "tag": "Económico", "titular": "Caneb proyecta exportaciones por casi USD 14.000 M al cierre de 2026", "resumen": "La minería aporta más de la mitad de lo exportado hasta octubre.", "breaking": false, "keywords": ["exportaciones", "minería"], "url": "https://eju.tv/2026/12/caneb-proyecta-exportaciones-por-casi-us-14-000-mm-al-cierre-de-2026/"},
  {"id": "n130", "t": "−2d", "mins": 2996, "fuente": "eju.tv", "tag": "Económico", "titular": "Espinoza: la verdadera prueba del régimen económico será el precio de la gasolina", "resumen": "El exministro señala como pendientes la gasolina, los topes de tasas y las medidas sobre ingresos.", "breaking": false, "keywords": ["gasolina", "FMI", "tasas"], "url": "https://eju.tv/2026/12/espinoza-la-verdadera-prueba-del-regimen-economico-sera-el-precio-de-la-gasolina-eliminar-topes-de-tasas-y-las-medidas-sobre-ingresos/"},
  {"id": "n129", "t": "−4d", "mins": 6060, "fuente": "eju.tv", "tag": "Económico", "titular": "El diésel baja a Bs 17,18 por litro, la quinta rebaja seguida", "resumen": "El presidente Paz lo presenta como señal de estabilidad económica.", "breaking": false, "keywords": ["diésel", "ANH"], "relacionados": ["IPC"], "url": "https://eju.tv/2026/12/paz-asegura-que-baja-del-diesel-a-bs-1718-es-senal-de-estabilidad-economica-y-afirma-que-2027-sera-mejor/"},
  {"id": "n128", "t": "−6d", "mins": 8940, "fuente": "BCB", "tag": "Económico", "titular": "Las reservas llegan a USD 4.126 M con el segundo desembolso del FMI", "resumen": "Entraron USD 207,2 M el 21-dic; las divisas suman USD 1.232,3 M.", "breaking": true, "keywords": ["BCB", "reservas", "FMI"], "relacionados": ["RIN"], "url": "https://www.bcb.gob.bo/webdocs/files_noticias/NP%2031-22%20DICIEMBRE.pdf"},
  {"id": "n127", "t": "−6d", "mins": 10020, "fuente": "eju.tv", "tag": "Económico", "titular": "El Gobierno promulga tres leyes de créditos por USD 845 M", "resumen": "Banco Mundial (USD 500 M), BID (250 M) y CAF (95 M).", "breaking": false, "keywords": ["Banco Mundial", "BID", "financiamiento"], "relacionados": ["RIN"], "url": "https://eju.tv/2026/12/gobierno-promulga-tres-leyes-de-creditos-por-us-845-millones-para-bolivia/"},
  {"id": "n126", "t": "−7d", "mins": 10200, "fuente": "eju.tv", "tag": "Económico", "titular": "El PGE 2027 entrará en vigor por «fuerza de ley» desde el 1 de enero", "resumen": "La Asamblea entró en receso hasta el 4-ene sin votar el presupuesto.", "breaking": false, "keywords": ["PGE 2027", "Asamblea"], "relacionados": ["fiscal"], "url": "https://eju.tv/2026/12/pge-2027-entrara-en-vigencia-por-fuerza-de-ley-desde-el-1-de-enero-senala-viceministro/"},
  {"id": "n125", "t": "−7d", "mins": 10342, "fuente": "eju.tv", "tag": "Internacional", "titular": "Cepal: Bolivia crecerá 0,2% en 2026 y 0,6% en 2027", "resumen": "La región crecería 1,9% y 2,4%.", "breaking": false, "keywords": ["CEPAL", "proyecciones"], "relacionados": ["PIB"], "url": "https://eju.tv/2026/12/ranking-cepal-bolivia-tendra-el-menor-crecimiento-economico-de-latinoamerica-y-el-caribe-en-este-2026/"},
  {"id": "n124", "t": "−10d", "mins": 14700, "fuente": "Prensa Latina", "tag": "Económico", "titular": "El presidente Paz promulga la Ley de Inversiones", "resumen": "Ley 1806; la reglamentación queda pendiente.", "breaking": false, "keywords": ["inversión", "Asamblea"], "url": "https://www.prensa-latina.cu/2026/12/18/presidente-boliviano-promulga-ley-de-inversiones/"},
  {"id": "n123", "t": "−10d", "mins": 15637, "fuente": "eju.tv", "tag": "Internacional", "titular": "El FMI aprueba la primera revisión y un desembolso inmediato de unos USD 214 M", "resumen": "El Directorio destaca el avance en contener el costo de los subsidios a los combustibles.", "breaking": true, "keywords": ["FMI", "EFF", "revisión"], "relacionados": ["RIN", "EMBI"], "url": "https://eju.tv/2026/12/fmi-aprueba-desembolso-inmediato-de-us-214-millones-para-bolivia-luego-de-una-primera-revision-del-acuerdo/"},
  {"id": "n122", "t": "−11d", "mins": 16380, "fuente": "Correo del Sur", "tag": "Político", "titular": "Termina el estado de excepción tras seis meses", "resumen": "No puede renovarse este año; el Gobierno evaluará en enero si pide otro.", "breaking": false, "keywords": ["estado de excepción"], "url": "https://correodelsur.com/seguridad/20261217/las-5-claves-sobre-el-fin-del-estado-de-excepcion-en-bolivia-y-lo-que-viene-para-2027.html"},
  {"id": "n121", "t": "−12d", "mins": 17433, "fuente": "eju.tv", "tag": "Económico", "titular": "El Gobierno sostiene que emitir hasta USD 3.500 M en bonos en 2027 no requiere aval legislativo", "resumen": "La autorización está en el proyecto de PGE 2027.", "breaking": false, "keywords": ["bonos", "PGE 2027"], "relacionados": ["EMBI"], "url": "https://eju.tv/2026/12/gobierno-ratifica-que-emision-de-bonos-en-2027-por-hasta-us-3-500-millones-no-necesita-aval-previo-del-legislativo/"},
  {"id": "n120", "t": "−15d", "mins": 22080, "fuente": "eju.tv", "tag": "Social", "titular": "La ABC reporta que no hay bloqueos y que las carreteras están expeditas", "resumen": "Los últimos cortes, en Santa Cruz, se levantaron el 12-dic.", "breaking": false, "keywords": ["bloqueos", "ABC"], "url": "https://eju.tv/2026/12/agenda-informativa-carreteras-expeditas-en-todo-el-pais-y-el-futbol-define-hoy-al-campeon-nacional/"},
  {"id": "n119", "t": "−15d", "mins": 22118, "fuente": "eju.tv", "tag": "Económico", "titular": "Las ventas de cemento caen 16,1% y la construcción pierde 70 mil empleos", "resumen": "Datos del INE para enero–septiembre.", "breaking": false, "keywords": ["construcción", "empleo", "INE"], "relacionados": ["PIB"], "url": "https://eju.tv/2026/12/ventas-de-cemento-caen-161-y-la-construccion-pierde-70-mil-empleos/"},
  {"id": "n118", "t": "−19d", "mins": 27660, "fuente": "Correo del Sur", "tag": "Social", "titular": "Gobierno y choferes acuerdan modificar el decreto del diésel", "resumen": "El precio seguirá variable, con otra fórmula de costos.", "breaking": false, "keywords": ["diésel", "transporte", "DS 5716"], "url": "https://correodelsur.com/economia/20261209/nuevo-decreto-pondra-en-vigencia-el-precio-del-diesel-a-bs-17-90.html"},
  {"id": "n117", "t": "−19d", "mins": 28740, "fuente": "Correo del Sur", "tag": "Económico", "titular": "La comisión de Diputados aprueba el PGE 2027 con cambios en dos artículos", "resumen": "El pleno lo devolvió a la comisión una semana después.", "breaking": false, "keywords": ["PGE 2027", "Asamblea", "déficit"], "relacionados": ["fiscal"], "url": "https://correodelsur.com/politica/20261208/comision-de-diputados-aprueba-el-pge-2027-con-cambios-en-dos-articulos.html"},
  {"id": "n116", "t": "−20d", "mins": 29340, "fuente": "Visión 360", "tag": "Social", "titular": "Gobierno lleva una propuesta técnica a los choferes; congelar el diésel «es posible»", "resumen": "Reunión en Cochabamba: los choferes exigen fijar Bs 17,95 y abrogar el DS 5716.", "breaking": false, "keywords": ["diésel", "transporte", "DS 5716"], "url": "https://www.vision360.bo/noticias/2026/12/08/80876-choferes-exigen-congelar-el-diesel-abrogar-el-ds-5716-y-aprobar-nueva-normativa-el-gobierno-los-escuchara-y-alista-propuesta-tecnica"},
  {"id": "n115", "t": "−21d", "mins": 30660, "fuente": "La Razón", "tag": "Económico", "titular": "La comisión de Diputados aplaza al martes el debate del PGE 2027", "resumen": "El presupuesto prevé un déficit de 6,7% del PIB; si no se aprueba en 60 días, rige por ley.", "breaking": false, "keywords": ["PGE 2027", "Asamblea", "déficit"], "url": "https://larazon.bo/economia-y-empresa/2026/12/07/comision-de-diputados-aplaza-hasta-el-martes-el-debate-del-pge-2027/"},
  {"id": "n114", "t": "−22d", "mins": 32460, "fuente": "Correo del Sur", "tag": "Social", "titular": "Diésel: el conflicto sigue latente pero el paro se debilita", "resumen": "Quedan tres bloqueos, todos en Santa Cruz (San Julián, Villa Paraíso y Cuatro Cañadas).", "breaking": false, "keywords": ["bloqueos", "transporte", "Santa Cruz"], "url": "https://correodelsur.com/politica/20261206/diesel-el-conflicto-sigue-latente-el-paro-se-debilita.html"},
  {"id": "n113", "t": "−24d", "mins": 34920, "fuente": "eju.tv", "tag": "Económico", "titular": "La ANH baja el diésel a Bs 18,55 y se rompe el diálogo con los choferes", "resumen": "Tercera modificación del precio de fórmula en diez días; críticas en la Asamblea.", "breaking": false, "keywords": ["diésel", "ANH", "DS 5716"], "url": "https://eju.tv/2026/12/nueva-modificacion-en-el-precio-del-diesel-desata-criticas-en-la-alp/"},
  {"id": "n112", "t": "−26d", "mins": 37920, "fuente": "Correo del Sur", "tag": "Social", "titular": "Preacuerdo con el transporte pesado paceño: diésel a Bs 17,95 por tres meses", "resumen": "El resto de la Confederación de Choferes mantiene el paro.", "breaking": false, "keywords": ["diésel", "transporte pesado"], "url": "https://correodelsur.com/politica/20261202/transporte-pesado-y-gobierno-alcanzan-preacuerdo-para-mantener-el-diesel-a-bs-17-95-por-tres-meses.html"},
  {"id": "n111", "t": "−28d", "mins": 40620, "fuente": "Correo del Sur", "tag": "Social", "titular": "La ABC reporta 11 puntos de bloqueo en cuatro departamentos", "resumen": "Primer día del paro indefinido del transporte; la ANH baja el diésel a Bs 18,86.", "breaking": false, "keywords": ["bloqueos", "ABC", "paro"], "url": "https://correodelsur.com/sociedad/20261130/abc-reporta-11-puntos-de-bloqueo-en-cuatro-departamentos.html"},
  {"id": "n110", "t": "−31d", "mins": 45180, "fuente": "Correo del Sur", "tag": "Social", "titular": "La marcha de la COB llega al centro de La Paz", "resumen": "Contra el alza del diésel, el Código Minero y la descentralización educativa.", "breaking": false, "keywords": ["COB", "marcha", "diésel"], "url": "https://correodelsur.com/politica/20261127/la-marcha-de-la-cob-llega-al-centro-de-la-paz.html"},
  {"id": "n109", "t": "−32d", "mins": 46920, "fuente": "Correo del Sur", "tag": "Político", "titular": "El Gobierno aún no define si ampliará el estado de excepción", "resumen": "El DS 5707 vence el 17 de diciembre.", "breaking": false, "keywords": ["estado de excepción"], "url": "https://correodelsur.com/politica/20261126/gobierno-aun-no-define-si-ampliara-el-estado-de-excepcion.html"},
  {"id": "n108", "t": "−33d", "mins": 47880, "fuente": "FMI", "tag": "Internacional", "titular": "FMI y Bolivia logran un acuerdo técnico en la primera revisión del EFF", "resumen": "Metas de fin de septiembre cumplidas; el Directorio decidirá un desembolso de ~USD 212 M.", "breaking": false, "keywords": ["FMI", "EFF", "revisión"], "url": "https://www.imf.org/es/news/articles/2026/11/25/pr26380-imf-staff-level-agreement-first-review-under-bolivias-extended-fund-facility-arrange"},
  {"id": "n107", "t": "−33d", "mins": 48120, "fuente": "Correo del Sur", "tag": "Económico", "titular": "El Ejecutivo envía a la Asamblea créditos externos por USD 1.250 M", "resumen": "BID (USD 750 M) y Banco Mundial (USD 500 M) de apoyo presupuestario.", "breaking": false, "keywords": ["BID", "Banco Mundial", "Asamblea"], "url": "https://correodelsur.com/economia/20261125/ejecutivo-envia-tres-creditos-externos-por-us-1-250-millones-a-la-asamblea-legislativa.html"},
  {"id": "n106", "t": "−34d", "mins": 49380, "fuente": "BCB", "tag": "Económico", "titular": "BCB: reservas de USD 3.986 M a octubre y una inflación de 9,2% prevista para 2026", "resumen": "Informe de gestión: divisas de USD 855 M y caída del PIB de 3,39% en 2026.", "breaking": false, "keywords": ["BCB", "RIN", "inflación"], "url": "https://www.bcb.gob.bo/webdocs/files_noticias/NP%2028-24%20NOVIEMBRE%20%281%29.pdf"},
  {"id": "n105", "t": "−34d", "mins": 49740, "fuente": "Correo del Sur", "tag": "Económico", "titular": "La ANH sube el diésel a Bs 20,57 por litro con la fórmula del DS 5716", "resumen": "Primer ajuste del precio variable; los choferes anuncian medidas.", "breaking": false, "keywords": ["diésel", "ANH"], "url": "https://correodelsur.com/economia/20261124/anh-actualiza-el-precio-del-diesel-a-bs-20-57-por-litro.html"},
  {"id": "n104", "t": "−34d", "mins": 49860, "fuente": "eju.tv", "tag": "Económico", "titular": "El alza salarial de 2027 se negociará con trabajadores y empresarios", "resumen": "El MEFP no da cifra; la COB pide un mínimo de Bs 7.000.", "breaking": false, "keywords": ["salario mínimo", "COB"], "url": "https://eju.tv/2026/11/incremento-salarial-2027-gobierno-plantea-negociar-con-trabajadores-y-empresarios/"},
  {"id": "n103", "t": "−37d", "mins": 54120, "fuente": "Correo del Sur", "tag": "Económico", "titular": "Las reservas probadas de gas caen a su nivel más bajo en 20 años", "resumen": "Fundación Milenio las sitúa en 2,30 TCF.", "breaking": false, "keywords": ["gas", "reservas", "hidrocarburos"], "url": "https://correodelsur.com/economia/20261121/bolivia-tiene-reservas-probadas-de-gas-en-su-nivel-mas-bajo-en-20-anos-alerta-fundacion-milenio.html"},
  {"id": "n102", "t": "−41d", "mins": 59760, "fuente": "Correo del Sur", "tag": "Económico", "titular": "El Gobierno eleva los topes de interés de los créditos productivos", "resumen": "El DS 5776 sube las tasas máximas hasta 5,5 pp para la micro y pequeña empresa.", "breaking": false, "keywords": ["crédito", "tasas", "DS 5776"], "url": "https://correodelsur.com/economia/20261117/gobierno-eleva-limites-maximos-de-interes-para-creditos-productivos.html"},
  {"id": "n101", "t": "−42d", "mins": 61260, "fuente": "Correo del Sur", "tag": "Económico", "titular": "Ratifican que la subvención a la gasolina acaba en enero", "resumen": "YPFB: el precio subsidiado de Bs 6,96 rige hasta ~12-ene-2027 (DS 5652).", "breaking": false, "keywords": ["gasolina", "subsidio", "YPFB"], "url": "https://correodelsur.com/politica/20261116/ratifican-que-subvencion-de-gasolina-acaba-en-enero.html"},
  {"id": "n100", "t": "−42d", "mins": 60960, "fuente": "La Razón", "tag": "Social", "titular": "La COB convoca a un ampliado nacional de emergencia para este miércoles", "resumen": "La central obrera define el 18-nov su apoyo al magisterio urbano en huelga de hambre.", "breaking": false, "keywords": ["COB", "magisterio"], "url": "https://larazon.bo/nacional/2026/11/16/cob-convoca-a-ampliado-nacional-de-emergencia-para-este-miercoles/"},
  {"id": "n99", "t": "−42d", "mins": 60960, "fuente": "Resumen Latinoamericano", "tag": "Económico", "titular": "YPFB anuncia el fin del subsidio a la gasolina desde el 12 de enero", "resumen": "El Ministerio de Hidrocarburos niega que haya una fecha fijada.", "breaking": false, "keywords": ["subsidio", "gasolina", "YPFB"], "relacionados": ["IPC"], "url": "https://www.resumenlatinoamericano.org/2026/11/16/bolivia-ypfb-anuncia-fin-de-subvencion-a-la-gasolina-desde-el-12-de-enero"},
  {"id": "n98", "t": "−45d", "mins": 65280, "fuente": "BioBio", "tag": "Internacional", "titular": "Paro de camioneros en Chile golpea a Bolivia: el gremio declara emergencia", "resumen": "El bloqueo de los accesos a Arica e Iquique frena importaciones de diésel.", "breaking": false, "keywords": ["comercio", "Chile", "diésel"], "url": "https://www.biobiochile.cl/noticias/internacional/america-latina/2026/11/13/paro-de-camioneros-de-chile-golpea-a-bolivia-gremio-altiplanico-declara-emergencia-por-perdidas.shtml"},
  {"id": "n97", "t": "−46d", "mins": 66720, "fuente": "La Razón", "tag": "Económico", "titular": "El Banco Mundial aprueba un crédito de apoyo presupuestario de USD 500 millones", "resumen": "Primera de dos operaciones: sostenibilidad fiscal, electricidad y empleo.", "breaking": false, "keywords": ["Banco Mundial", "financiamiento"], "relacionados": ["RIN"]},
  {"id": "n96", "t": "−47d", "mins": 68160, "fuente": "Visión 360", "tag": "Social", "titular": "Umopar retoma el punto antidroga en el Chapare; Evo advierte de un levantamiento", "resumen": "Los cocaleros luego quemaron el puesto de El Castillo; tres policías heridos.", "breaking": false, "keywords": ["Chapare", "Evo Morales"], "url": "https://www.vision360.bo/noticias/2026/11/11/76796-umopar-retoma-punto-antidroga-en-el-chapare-evo-advierte-de-un-levantamiento-y-sube-la-tension"},
  {"id": "n95", "t": "−50d", "mins": 72480, "fuente": "El Día", "tag": "Político", "titular": "Rodrigo Paz entrega a la Asamblea el informe de su primer año de gestión", "resumen": "Anuncia rendición de cuentas de los 12 ministerios.", "breaking": false, "keywords": ["Rodrigo Paz", "Asamblea"], "url": "https://www.eldia.com.bo/2026-11-08/politica/rodrigo-paz-entrega-informe-de-su-primer-ano-a-la-asamblea-y-anuncia-rendicion-de-cuentas-de-los-12-ministerios.html"},
  {"id": "n94", "t": "−52d", "mins": 75360, "fuente": "La Razón", "tag": "Político", "titular": "Sin Lara, la Asamblea instala la sesión para clausurar la Legislatura", "resumen": "Se profundiza la ruptura entre el presidente y el vicepresidente.", "breaking": false, "keywords": ["Asamblea", "Lara"], "url": "https://larazon.bo/nacional/2026/11/06/sin-lara-la-asamblea-instala-sesion-para-clausurar-la-legislatura-2025-2026/"},
  {"id": "n93", "t": "−53d", "mins": 76800, "fuente": "La Razón", "tag": "Económico", "titular": "El BID aprueba USD 750 millones para Bolivia", "resumen": "Paquete de apoyo presupuestario atado a la racionalización de subsidios y reformas.", "breaking": false, "keywords": ["BID", "financiamiento"], "relacionados": ["RIN"]},
  {"id": "n92", "t": "−53d", "mins": 76800, "fuente": "Rio Times", "tag": "Económico", "titular": "La inflación de octubre sube 2,07% y la interanual llega a 7,08%", "resumen": "Pesan los pasajes urbanos (+14,6%) y los alimentos.", "breaking": false, "keywords": ["inflación", "INE"], "relacionados": ["IPC"], "url": "https://www.riotimesonline.com/bolivia-inflation-jumps-2-07-percent-october-2026/"},
  {"id": "n91", "t": "−58d", "mins": 84000, "fuente": "Correo del Sur", "tag": "Económico", "titular": "Bolivia registra una contracción de 3,27% entre enero y junio", "resumen": "El PIB del 2T cayó 5,94% por los 53 días de bloqueos.", "breaking": false, "keywords": ["PIB", "INE", "bloqueos"], "relacionados": ["PIB"], "url": "https://correodelsur.com/economia/20261031/bolivia-registra-una-contraccion-economica-del-3-27-entre-enero-y-junio.html"},
  {"id": "n90", "t": "−58d", "mins": 84000, "fuente": "La Razón", "tag": "Económico", "titular": "Las exportaciones mineras impulsan un superávit comercial de USD 183 M en septiembre", "resumen": "Las exportaciones del año ya superan los USD 10.000 M.", "breaking": false, "keywords": ["exportaciones", "minería"], "url": "https://larazon.bo/economia-y-empresa/2026/10/31/exportaciones-mineras-impulsan-superavit-comercial-de-us-183-mm-en-septiembre/"},
  {"id": "n89", "t": "−59d", "mins": 85440, "fuente": "Visión 360", "tag": "Económico", "titular": "El Presupuesto 2027 proyecta un déficit de 6,7% e inflación de 10,4%", "resumen": "Sin financiamiento del BCB y con Bs 11.000 M para subsidios a combustibles.", "breaking": false, "keywords": ["presupuesto", "déficit"], "relacionados": ["fiscal"], "url": "https://www.vision360.bo/noticias/2026/10/30/74868-presupuesto-de-2027-proyecta-deficit-de-6_7por_ciento-inflacion-de-10_4por_ciento-y-bs-14000-millones-para-la-proteccion-social"},
  {"id": "n88", "t": "−61d", "mins": 88320, "fuente": "Correo del Sur", "tag": "Político", "titular": "Los 13 audios de Cerimedo: injerencia, disputas de poder y operaciones en las sombras", "resumen": "El escándalo se amplía; Paz pregunta quién filtra los audios.", "breaking": false, "keywords": ["audios", "Cerimedo"], "url": "https://correodelsur.com/politica/20261028/los-13-audios-de-cerimedo-injerencia-disputas-de-poder-y-operaciones-en-las-sombras.html"},
  {"id": "n87", "t": "−75d", "mins": 108480, "fuente": "Correo del Sur", "tag": "Internacional", "titular": "FMI: Bolivia decrecerá 3% en 2026 y otro 1,5% en 2027", "resumen": "Es la única economía sudamericana que se contrae en ambos años.", "breaking": false, "keywords": ["FMI", "proyecciones"], "relacionados": ["PIB"], "url": "https://correodelsur.com/economia/20261014/fmi-bolivia-decrecera-un-3-en-2026-y-otro-1-5-en-2027.html"},
  {"id": "n86", "t": "−79d", "mins": 114240, "fuente": "El Deber", "tag": "Económico", "titular": "La deuda externa pública llega a USD 14.117 millones a septiembre", "resumen": "Equivale a 26,1% del PIB.", "breaking": false, "keywords": ["deuda externa", "BCB"], "url": "https://eldeber.com.bo/economia/deuda-externa-publica-bolivia-llega-14-117-millones-dolares-septiembre-2026_1791596345"},
  {"id": "n85", "t": "−83d", "mins": 120000, "fuente": "Unitel", "tag": "Económico", "titular": "El BCB confirma el primer desembolso de USD 211,3 millones del FMI", "resumen": "Los recursos se suman a las reservas internacionales.", "breaking": false, "keywords": ["FMI", "reservas"], "relacionados": ["RIN"], "url": "https://unitel.bo/noticias/agencias/banco-central-de-bolivia-confirma-primer-desembolso-de-2113-millones-de-dolares-del-fmi-FN23955880"},
  {"id": "n84", "t": "−87d", "mins": 125760, "fuente": "FMI", "tag": "Internacional", "titular": "El Directorio del FMI aprueba un acuerdo EFF de 36 meses para Bolivia", "resumen": "Unos USD 1.900 M, con un desembolso inmediato de ~USD 214 M.", "breaking": false, "keywords": ["FMI", "EFF"], "relacionados": ["RIN", "EMBI"], "url": "https://www.imf.org/en/news/articles/2026/10/02/pr26317-bolivia-imf-approves-36-month-eff-arrangement"},
  {"id": "n83", "t": "−88d", "mins": 127200, "fuente": "Correo del Sur", "tag": "Político", "titular": "Aprehenden al fiscal general Mariaca y al fiscal Zeballos", "resumen": "Investigación por presuntos vínculos con el narcotráfico tras la revocación de su visa de EE.UU.", "breaking": false, "keywords": ["Fiscalía", "narcotráfico"], "url": "https://correodelsur.com/seguridad/20261001/aprehenden-a-mariaca-y-del-castillo.html"},
  {"id": "n82", "t": "−89d", "mins": 128640, "fuente": "Visión 360", "tag": "Económico", "titular": "Moody’s sube la calificación de Bolivia a Caa2 con perspectiva positiva", "resumen": "Segunda mejora del año tras la de marzo.", "breaking": false, "keywords": ["Moody’s", "calificación"], "relacionados": ["EMBI"]},
  {"id": "n81", "t": "−98d", "mins": 141600, "fuente": "Infobae", "tag": "Social", "titular": "Sindicatos amenazan con protestas tras la eliminación del subsidio al diésel", "resumen": "El DS 5716 lleva el diésel a paridad de importación (Bs 17,95).", "breaking": false, "keywords": ["diésel", "subsidio", "COB"], "relacionados": ["IPC"], "url": "https://www.infobae.com/america/america-latina/2026/09/21/sindicatos-amenazaron-con-lanzar-nuevas-protestas-tras-la-eliminacion-del-subsidio-al-diesel-en-bolivia/"},
  {"id": "n80", "t": "−100d", "mins": 144480, "fuente": "Al Jazeera", "tag": "Político", "titular": "El Congreso de Bolivia aprueba el préstamo de USD 1.900 M del FMI", "resumen": "Primer programa plurianual con el FMI desde 2006.", "breaking": false, "keywords": ["FMI", "Asamblea"], "url": "https://www.aljazeera.com/news/2026/9/19/bolivias-congress-approves-1-9bn-imf-loan-amid-protest-threats"},
];

// ─────────────────────────────────────────────────────────────────────
// MÓDULO E — Calendario de eventos (ventana 28-dic-2026 → fines de enero)
// Sólo hitos corroborados o inferidos del calendario de publicación (marcados «estim.»).
// ─────────────────────────────────────────────────────────────────────
export const EVENTOS: Evento[] = [
  // d = días desde el corte (28-dic-2026). «estim.» = fecha inferida del calendario habitual.
  { d: 4, tag: 'Fiscal', title: 'Entra en vigor el PGE 2027, por fuerza de ley', tone: 'accent' },
  { d: 7, tag: 'Político', title: 'La Asamblea vuelve del receso', tone: 'info' },
  { d: 8, tag: 'INE', title: 'IPC de diciembre y cierre de 2026 (estim.)', tone: 'info' },
  { d: 9, tag: 'YPFB', title: 'Resultados de la intervención a YPFB y la ANH (estim.)', tone: 'neutral' },
  { d: 14, tag: 'BCB', title: 'Informe de política monetaria del 4T', tone: 'info' },
  { d: 15, tag: 'YPFB', title: 'Gasolina: fecha que anunció YPFB; el Gobierno la niega', tone: 'neg' },
  { d: 32, tag: 'INE', title: 'PIB del 3T (estim.)', tone: 'info' },
];

// ─────────────────────────────────────────────────────────────────────
// MÓDULO F — Fuentes (estado de la ingesta al 28-dic-2026)
// ─────────────────────────────────────────────────────────────────────
export const FUENTES: Fuente[] = [
  { id: 'abc', name: 'ABC · transitabilidad', latency: 74, status: 'lag', last: '24 jun' },
  { id: 'bcb', name: 'BCB · TCO y reservas', latency: 900, status: 'live', last: '28 dic' },
  { id: 'commodities', name: 'Commodities', latency: 6821, status: 'live', last: '28 dic' },
  { id: 'embi', name: 'EMBI · JP Morgan', latency: 3990, status: 'live', last: '28 dic' },
  { id: 'fmi', name: 'FMI · WEO', latency: 3388, status: 'live', last: '28 dic' },
  { id: 'ine', name: 'INE · IPC, PIB y comercio', latency: 3035, status: 'live', last: '28 dic' },
  { id: 'news', name: 'Agregador noticias', latency: 11414, status: 'live', last: '28 dic' },
  { id: 'p2p', name: 'Paralelo · P2P', latency: 347, status: 'live', last: '28 dic' },
  { id: 'rate', name: 'Calificadoras', latency: null, status: 'ok', last: 'sep 2026' },
  { id: 'ypfb', name: 'YPFB · producción', latency: 980, status: 'lag', last: 'dic 2025' },
];

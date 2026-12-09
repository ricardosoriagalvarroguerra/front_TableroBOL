// Datos del "Tablero Inteligente BOL" — snapshot REAL de Bolivia al 8-dic-2026.
// Revisado contra fuentes OFICIALES/primarias (BCB, INE, MEFP, YPFB, ABC, ANH) y
// medios reputados que las citan. Las SERIES históricas usan valores reales
// (corroborados) donde existen; los puntos indicativos se señalan en docs.
// Lo no verificable se marca (s/d, "sector no detallado"). Ver docs/SOURCES.md.
// Coyuntura: primer año de Rodrigo Paz (presidente desde 8-nov-2025), régimen
// cambiario FLEXIBLE (TCO diario del BCB) desde el 29-jun-2026, EFF del FMI aprobado
// el 2-oct, recesión por los bloqueos de mayo–junio. Reemplazar por ingesta en vivo.

import type {
  Kpi, Bloqueo, Mercados, Noticia, Evento, Fuente, ExternoData, CambiarioData,
} from '../types';
import { HISTORY, PERIODICIDAD, sparkFrom } from './series.ts';
import { HISTORICO, RATINGS_HIST } from './historico.ts';
import { ANALISIS } from './analisis.ts';

export { HISTORICO, ANALISIS };

/** Fecha de corte del snapshot (ancla del calendario y del encabezado). */
export const SNAPSHOT = { iso: '2026-12-08', fecha: '8-dic-2026' } as const;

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
    value: 12.10,
    unit: 'Bs',
    fmt: c2,
    delta: 2.7,
    deltaLabel: '+2,7% vs 24 nov',
    sentiment: 'neutral',
    spark: [],
    source: 'BCB · TCO',
    asof: '8 dic',
    def: 'Tipo de Cambio Oficial del BCB: promedio ponderado diario de las compras de dólares del sistema financiero, vigente al día siguiente. Régimen flexible desde el 29-jun-2026 (arrancó en Bs 9,73). Desde la RD 142/2026 (24-sep) el precio de venta de los bancos es libre. Máximo del régimen: Bs 12,64 (9-sep); mínimo: Bs 9,83 (17-sep). Desde el 24-nov subió de 11,78 a 12,10 (8-dic).',
    extra: { label: 'vs fijo 6,96', value: '+73,9%', tone: 'neg' },
  },
  {
    id: 'usdbob_paralelo',
    label: 'Dólar paralelo',
    value: 12.05,
    unit: 'Bs',
    fmt: c2,
    delta: 0.2,
    deltaLabel: '+0,2%',
    sentiment: 'neutral',
    spark: [],
    source: 'Binance P2P · USDT/BOB',
    asof: '8 dic · P2P',
    def: 'Cotización informal de venta (Binance P2P, USDT/BOB) del 8-dic: Bs 12,05, apenas por debajo del TCO (12,10). No hay una cotización paralela única; los monitores difieren en unos centavos.',
    extra: { label: 'Brecha', value: '−0,4%', tone: 'neutral' },
  },
  {
    id: 'brecha',
    label: 'Brecha cambiaria',
    value: -0.4,
    unit: '%',
    fmt: c1,
    delta: -1.0,
    deltaLabel: '−1,0 pp',
    sentiment: 'neutral',
    spark: [],
    source: 'derivado · paralelo/TCO',
    asof: '8 dic',
    def: 'Paralelo (venta) ÷ TCO − 1. Con el régimen flexible el premio colapsó de ~42% a cerca de 0 y desde entonces oscila entre −2% y +3%: mercado unificado de facto.',
  },
  {
    id: 'rin',
    label: 'Reservas internacionales',
    value: 3831,
    unit: 'M USD',
    fmt: miles,
    delta: 3.2,
    deltaLabel: '+3,2% vs dic',
    sentiment: 'pos',
    spark: [],
    source: 'BCB · RIN',
    asof: '13 nov',
    def: 'RIN del BCB al 13-nov-2026: USD 3.831 M (oro 3.045 M ≈ 79,5% · divisas 726 M ≈ 18,9% · DEG y otros ≈ 1,6%; datos del BCB citados por El Deber). Al 30-oct sumaban 3.986 M con 855 M en divisas (BCB, NP 28/2026). Bajan con el precio del oro; el segundo tramo del FMI (~USD 212 M) espera al Directorio.',
    extra: { label: 'Divisas', value: '726 M', tone: 'neutral' },
  },
  {
    id: 'cobertura_importaciones',
    label: 'Cobertura de importaciones',
    value: 4.1,
    unit: 'meses',
    fmt: c1,
    delta: -0.3,
    deltaLabel: '−0,3 m',
    sentiment: 'neg',
    spark: [],
    source: 'derivado · RIN/importaciones',
    asof: '13 nov',
    def: 'RIN ÷ importaciones mensuales promedio de ene–oct 2026 (USD 941 M). Sin el oro, las divisas (726 M) cubren apenas ~0,8 meses.',
    extra: { label: 'En divisas', value: '0,8 m', tone: 'neg' },
  },
  {
    id: 'embi',
    label: 'Riesgo país (EMBI)',
    value: 588,
    unit: 'pb',
    fmt: miles,
    delta: 90,
    deltaLabel: '+90 pb',
    sentiment: 'neg',
    spark: [],
    source: 'JP Morgan · serie del BCRD',
    asof: '4 dic',
    def: 'Diferencial del EMBI de Bolivia sobre los bonos del Tesoro de EE.UU. (JP Morgan, serie del BCRD). Bajó de 2.087 pb (fin de 2024) a 673 (fin de 2025) y a ~400 en agosto de 2026; osciló en 480–505 en sep–nov y saltó a 565–603 desde el 24-nov con el conflicto del diésel (588 pb el 4-dic).',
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
    def: 'Variación del IPC a doce meses (INE). Noviembre: 7,83% interanual, +1,10% mensual y ~7,2% acumulado en el año. Bajó desde 20,4% (dic-2025) por efecto base y vuelve a subir desde agosto con el fin del subsidio al diésel (19-sep) y la suba de pasajes.',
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
    // INE, var. mensual: may 2,13 · jun 2,15 · jul −2,79 · ago 1,10 · sep 0,85 · oct 2,07
    spark: [2.13, 2.15, -2.79, 1.1, 0.85, 2.07],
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
    def: 'PIB real acumulado ene–jun 2026: −3,27% (INE, 30-oct). El 2T cayó −5,94% interanual por los 53 días de bloqueos de mayo–junio. 2025 cerró en −1,58%. El indicador de actividad del BCB marca −3,01% a agosto; el 3T se publica a fin de enero. Proyección 2026: FMI −3,0% · Banco Mundial −2,8% · BCB −3,4%.',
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
    def: 'Salario mínimo nacional de Bs 3.300 desde enero de 2026 (+20% sobre Bs 2.750). Para 2027 el MEFP negociará en mesa tripartita sin cifra previa; la COB pide Bs 7.000.',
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
    def: 'Déficit del SPNF de 2025: −12,2% del PIB. Meta 2026 (PGE reformulado y programa con el FMI): −9,2%. El PGE 2027 apunta a −6,7% y a cero financiamiento del BCB; al 8-dic sigue en la comisión de Diputados (si no se aprueba en 60 días, rige por ley).',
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
    def: 'Deuda externa pública de mediano y largo plazo: USD 14.117,2 M al 30-sep-2026 (26,1% del PIB, último ratio publicado). Saldo preliminar al 31-oct: USD 14.586,6 M (incluye FMI USD 211 M y bonos USD 2.287 M).',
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
    def: 'Exportaciones acumuladas ene–oct 2026: USD 11.733 M (+52% interanual), ya por encima de todo 2025 (USD 9.702 M), impulsadas por la minería (oro) y la soya. Octubre: USD 1.367 M.',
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
  asof: '8 dic 2026',
  total: 0,
  pico: 93,
  picoFecha: '8 jun',
  tendencia: 'baja' as const,
  fuente: 'ABC · transitabilidad RVF + prensa',
  /** Puntos vigentes según prensa (sin georreferenciar). `total` queda en 0: la
   *  lista BLOQUEOS es la ola de mayo–junio y no está activa. */
  vigentes: { puntos: 4, fecha: '8 dic', lugar: 'Santa Cruz', motivo: 'paro del transporte por el diésel', fuente: 'El Deber (8-dic)' },
  nota: 'Sin ola nacional de bloqueos desde el 23-jun (fin de los 54 días de mayo–junio; pico de 93 puntos el 8-jun). El precio de fórmula del diésel (DS 5716) desató un paro indefinido del transporte desde el 30-nov: 11 puntos ese día (ABC), 3–4 en Santa Cruz al 5–8 dic.',
  /** Episodios de conflictividad posteriores a la ola de mayo–junio (prensa). */
  episodios: [
    { fecha: '8 dic', titulo: 'Nueva reunión Gobierno–choferes por el precio del diésel', lugar: 'Cochabamba', tono: 'accent' as const },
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
// MÓDULO C — Mercados (revisados al 8-dic-2026)
// ─────────────────────────────────────────────────────────────────────
export const MERCADOS: Mercados = {
  // Bonos: sin cotización pública corroborada desde junio (último dato verificado).
  bonos: [
    { id: 'BOL28', name: 'BOL 4,50% 2028', price: 94.88, yield: 7.68, spread: 368, chg: +0.53 },
    { id: 'BOL31', name: 'BOL 9,45% 2031', price: 96.6, yield: 10.3, spread: 640, chg: -0.5 },
  ],
  embi: {
    value: 588,
    chg: 90,
    series: sparkFrom(HISTORY['embi']),
    history: HISTORY['embi'],
    fecha: '2026-12-04',
  },
  cds5y: { value: null, chg: 0, note: 'sin mercado público líquido' },
  ratings: [
    // sin acciones entre el 17-nov y el 8-dic. Fitch no asigna perspectiva en CCC.
    { agencia: 'Moody’s', rating: 'Caa2', outlook: 'Positiva', actualizado: 'sep 2026' },
    { agencia: 'S&P', rating: 'CCC+', outlook: 'Estable', actualizado: 'mar 2026' },
    { agencia: 'Fitch', rating: 'CCC', outlook: '—', actualizado: 'ene 2026' },
  ],
  // composición de la RIN al 13-nov-2026 (oro 3.045 · divisas 726 · DEG y otros ≈ 60; BCB vía El Deber)
  reservas: { oro: 79.5, divisas: 18.9, deg: 1.6 },
  ratingsHistoria: RATINGS_HIST,
};

// ─────────────────────────────────────────────────────────────────────
// MÓDULO Externo & Deuda (datos oficiales al 8-dic-2026)
// ─────────────────────────────────────────────────────────────────────
export const EXTERNO: ExternoData = {
  // precios al 7–8 dic 2026 (copia de la ingesta en vivo del API). polarity 'up' = mayor precio favorece a Bolivia.
  // Variaciones: sólo las publicadas; el resto queda s/d.
  commodities: [
    { id: 'oro', label: 'Oro', value: 3789.9, unit: 'USD/oz', chgMensual: -6.99, chgAnual: -10.14, polarity: 'up', source: 'COMEX (Yahoo Finance)', asof: '8 dic' },
    { id: 'plata', label: 'Plata', value: 45.355, unit: 'USD/oz', chgMensual: -12.45, chgAnual: -21.5, polarity: 'up', source: 'COMEX (Yahoo Finance)', asof: '8 dic' },
    { id: 'zinc', label: 'Zinc', value: 3506, unit: 'USD/t', chgMensual: -6.73, chgAnual: null, polarity: 'up', source: 'LME cash (Westmetall)', asof: '7 dic' },
    { id: 'estano', label: 'Estaño', value: 41100, unit: 'USD/t', chgMensual: -11.28, chgAnual: null, polarity: 'up', source: 'LME cash (Westmetall)', asof: '7 dic' },
    { id: 'gas_hh', label: 'Gas natural (Henry Hub)', value: 3.596, unit: 'USD/MMBtu', chgMensual: 19.95, chgAnual: -26.79, polarity: 'none', source: 'NYMEX (Yahoo Finance)', asof: '8 dic', nota: 'referencia EE.UU.' },
    { id: 'soya', label: 'Soya', value: 12.645, unit: 'USD/bushel', chgMensual: 6.35, chgAnual: 15.61, polarity: 'up', source: 'CBOT (Yahoo Finance)', asof: '8 dic' },
  ],
  deuda: { externaStock: 14117.2, externaPct: 26.1, totalPct: null, asof: 'sep 2026', source: 'BCB' },
  balanza: { exportaciones: 1366.7, importaciones: 1267.7, saldo: 99, periodo: 'octubre 2026', source: 'INE' },
  combustibles: {
    especial: 6.96, premium: 11.0, diesel: 18.55,
    nota: 'Diésel con precio de fórmula (DS 5716): 17,95 → 20,57 (24-nov) → 18,86 (30-nov) → 18,55 (4-dic); los choferes piden fijarlo en 17,95. La gasolina sigue subsidiada hasta ~12-ene-2027 (DS 5652, YPFB).',
    source: 'ANH · DS 5716 · YPFB',
  },
  servicio: { y2026: 1967, y2027: 1670, y2028: 1945, source: 'BCB' },
  analitica: {
    gasExportUsd: 917.3, gasExportPeriodo: 'ene–oct 2026', gasExportVar: -1.9,
    ccPct: null, ccUsd: 1376, ccPeriodo: '1S 2026',
    remesasUsd: 752.6, remesasPeriodo: 'ene–ago 2026',
    bolivianizacion: 90, bolivPeriodo: 'mar 2026',
    finMonetarioFlujo: 5894, finMonetarioProg: 826, finMonetarioPeriodo: 'ene–abr 2026',
    fmiEstado: '1ª revisión · acuerdo técnico', fmiMonto: 1900,
    fmiNota: 'EFF de 36 meses (DEG 1.369 M) aprobado el 2-oct; primer desembolso de USD 211 M el 6-oct. Acuerdo técnico de la 1ª revisión el 25-nov (metas de septiembre cumplidas); el Directorio debe liberar ~USD 212 M. Créditos BID (USD 750 M) y Banco Mundial (USD 500 M) en la Asamblea desde el 25-nov.',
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
    { etiqueta: '17 nov', titulo: 'TCO en Bs 11,70, banda de 11,6–12,2 desde octubre', tono: 'neutral' },
    { etiqueta: '25 nov', titulo: 'Acuerdo técnico con el FMI en la 1ª revisión', tono: 'pos' },
    { etiqueta: '8 dic', titulo: 'TCO en Bs 12,10; el paralelo cotiza por debajo', tono: 'neutral' },
  ],
  umbralCombustible: 10.4003,
  presion: {
    rinTotal: 3831,
    rinLiquidas: 726,
    rinEfectivaJul: 3933,
    rinLiquidasJul: 474,
    coberturaDivisas: '~0,8 mes',
    nota: 'La RIN subió de 3.617 M (jun) a 3.986 M (30-oct) por compras de oro y el desembolso del FMI, y bajó a 3.831 M (13-nov) con el oro: ~80% sigue siendo oro.',
  },
  lectura: [
    { titulo: 'Unificación, no flotación libre', texto: 'El TCO cerró la brecha y se mueve en una banda estrecha: el BCB sigue presente.' },
    { titulo: 'El traspaso a precios sigue', texto: 'Con el diésel a precio de fórmula, la inflación sube por tercer mes (7,83% en noviembre).' },
    { titulo: 'Subsidio de gasolina en cuenta regresiva', texto: 'Con el TCO sobre Bs 10,40 el subsidio sigue activo; su retiro en enero es la prueba siguiente.' },
    { titulo: 'El ancla ya llegó', texto: 'Acuerdo técnico de la 1ª revisión del EFF (25-nov); el Directorio debe liberar ~USD 212 M en diciembre.' },
  ],
  source: 'BCB · MEFP · INE · FMI',
};

// ─────────────────────────────────────────────────────────────────────
// MÓDULO D — Feed de noticias (titulares reales sep–dic 2026)
// ─────────────────────────────────────────────────────────────────────
export const NOTICIAS: Noticia[] = [
  {"id": "n116", "t": "−4h", "mins": 240, "fuente": "Visión 360", "tag": "Social", "titular": "Gobierno lleva una propuesta técnica a los choferes; congelar el diésel «es posible»", "resumen": "Reunión en Cochabamba: los choferes exigen fijar Bs 17,95 y abrogar el DS 5716.", "breaking": true, "keywords": ["diésel", "transporte", "DS 5716"], "url": "https://www.vision360.bo/noticias/2026/12/08/80876-choferes-exigen-congelar-el-diesel-abrogar-el-ds-5716-y-aprobar-nueva-normativa-el-gobierno-los-escuchara-y-alista-propuesta-tecnica"},
  {"id": "n115", "t": "−1d", "mins": 1560, "fuente": "La Razón", "tag": "Económico", "titular": "La comisión de Diputados aplaza al martes el debate del PGE 2027", "resumen": "El presupuesto prevé un déficit de 6,7% del PIB; si no se aprueba en 60 días, rige por ley.", "breaking": false, "keywords": ["PGE 2027", "Asamblea", "déficit"], "url": "https://larazon.bo/economia-y-empresa/2026/12/07/comision-de-diputados-aplaza-hasta-el-martes-el-debate-del-pge-2027/"},
  {"id": "n114", "t": "−2d", "mins": 3360, "fuente": "Correo del Sur", "tag": "Social", "titular": "Diésel: el conflicto sigue latente pero el paro se debilita", "resumen": "Quedan tres bloqueos, todos en Santa Cruz (San Julián, Villa Paraíso y Cuatro Cañadas).", "breaking": false, "keywords": ["bloqueos", "transporte", "Santa Cruz"], "url": "https://correodelsur.com/politica/20261206/diesel-el-conflicto-sigue-latente-el-paro-se-debilita.html"},
  {"id": "n113", "t": "−4d", "mins": 5820, "fuente": "eju.tv", "tag": "Económico", "titular": "La ANH baja el diésel a Bs 18,55 y se rompe el diálogo con los choferes", "resumen": "Tercera modificación del precio de fórmula en diez días; críticas en la Asamblea.", "breaking": true, "keywords": ["diésel", "ANH", "DS 5716"], "url": "https://eju.tv/2026/12/nueva-modificacion-en-el-precio-del-diesel-desata-criticas-en-la-alp/"},
  {"id": "n112", "t": "−6d", "mins": 8820, "fuente": "Correo del Sur", "tag": "Social", "titular": "Preacuerdo con el transporte pesado paceño: diésel a Bs 17,95 por tres meses", "resumen": "El resto de la Confederación de Choferes mantiene el paro.", "breaking": false, "keywords": ["diésel", "transporte pesado"], "url": "https://correodelsur.com/politica/20261202/transporte-pesado-y-gobierno-alcanzan-preacuerdo-para-mantener-el-diesel-a-bs-17-95-por-tres-meses.html"},
  {"id": "n111", "t": "−8d", "mins": 11520, "fuente": "Correo del Sur", "tag": "Social", "titular": "La ABC reporta 11 puntos de bloqueo en cuatro departamentos", "resumen": "Primer día del paro indefinido del transporte; la ANH baja el diésel a Bs 18,86.", "breaking": true, "keywords": ["bloqueos", "ABC", "paro"], "url": "https://correodelsur.com/sociedad/20261130/abc-reporta-11-puntos-de-bloqueo-en-cuatro-departamentos.html"},
  {"id": "n110", "t": "−11d", "mins": 16080, "fuente": "Correo del Sur", "tag": "Social", "titular": "La marcha de la COB llega al centro de La Paz", "resumen": "Contra el alza del diésel, el Código Minero y la descentralización educativa.", "breaking": false, "keywords": ["COB", "marcha", "diésel"], "url": "https://correodelsur.com/politica/20261127/la-marcha-de-la-cob-llega-al-centro-de-la-paz.html"},
  {"id": "n109", "t": "−12d", "mins": 17820, "fuente": "Correo del Sur", "tag": "Político", "titular": "El Gobierno aún no define si ampliará el estado de excepción", "resumen": "El DS 5707 vence el 17 de diciembre.", "breaking": false, "keywords": ["estado de excepción"], "url": "https://correodelsur.com/politica/20261126/gobierno-aun-no-define-si-ampliara-el-estado-de-excepcion.html"},
  {"id": "n108", "t": "−13d", "mins": 18780, "fuente": "FMI", "tag": "Internacional", "titular": "FMI y Bolivia logran un acuerdo técnico en la primera revisión del EFF", "resumen": "Metas de fin de septiembre cumplidas; el Directorio decidirá un desembolso de ~USD 212 M.", "breaking": true, "keywords": ["FMI", "EFF", "revisión"], "url": "https://www.imf.org/es/news/articles/2026/11/25/pr26380-imf-staff-level-agreement-first-review-under-bolivias-extended-fund-facility-arrange"},
  {"id": "n107", "t": "−13d", "mins": 19020, "fuente": "Correo del Sur", "tag": "Económico", "titular": "El Ejecutivo envía a la Asamblea créditos externos por USD 1.250 M", "resumen": "BID (USD 750 M) y Banco Mundial (USD 500 M) de apoyo presupuestario.", "breaking": false, "keywords": ["BID", "Banco Mundial", "Asamblea"], "url": "https://correodelsur.com/economia/20261125/ejecutivo-envia-tres-creditos-externos-por-us-1-250-millones-a-la-asamblea-legislativa.html"},
  {"id": "n106", "t": "−14d", "mins": 20280, "fuente": "BCB", "tag": "Económico", "titular": "BCB: reservas de USD 3.986 M a octubre y una inflación de 9,2% prevista para 2026", "resumen": "Informe de gestión: divisas de USD 855 M y caída del PIB de 3,39% en 2026.", "breaking": false, "keywords": ["BCB", "RIN", "inflación"], "url": "https://www.bcb.gob.bo/webdocs/files_noticias/NP%2028-24%20NOVIEMBRE%20%281%29.pdf"},
  {"id": "n105", "t": "−14d", "mins": 20640, "fuente": "Correo del Sur", "tag": "Económico", "titular": "La ANH sube el diésel a Bs 20,57 por litro con la fórmula del DS 5716", "resumen": "Primer ajuste del precio variable; los choferes anuncian medidas.", "breaking": true, "keywords": ["diésel", "ANH"], "url": "https://correodelsur.com/economia/20261124/anh-actualiza-el-precio-del-diesel-a-bs-20-57-por-litro.html"},
  {"id": "n104", "t": "−14d", "mins": 20760, "fuente": "eju.tv", "tag": "Económico", "titular": "El alza salarial de 2027 se negociará con trabajadores y empresarios", "resumen": "El MEFP no da cifra; la COB pide un mínimo de Bs 7.000.", "breaking": false, "keywords": ["salario mínimo", "COB"], "url": "https://eju.tv/2026/11/incremento-salarial-2027-gobierno-plantea-negociar-con-trabajadores-y-empresarios/"},
  {"id": "n103", "t": "−17d", "mins": 25020, "fuente": "Correo del Sur", "tag": "Económico", "titular": "Las reservas probadas de gas caen a su nivel más bajo en 20 años", "resumen": "Fundación Milenio las sitúa en 2,30 TCF.", "breaking": false, "keywords": ["gas", "reservas", "hidrocarburos"], "url": "https://correodelsur.com/economia/20261121/bolivia-tiene-reservas-probadas-de-gas-en-su-nivel-mas-bajo-en-20-anos-alerta-fundacion-milenio.html"},
  {"id": "n102", "t": "−21d", "mins": 30660, "fuente": "Correo del Sur", "tag": "Económico", "titular": "El Gobierno eleva los topes de interés de los créditos productivos", "resumen": "El DS 5776 sube las tasas máximas hasta 5,5 pp para la micro y pequeña empresa.", "breaking": false, "keywords": ["crédito", "tasas", "DS 5776"], "url": "https://correodelsur.com/economia/20261117/gobierno-eleva-limites-maximos-de-interes-para-creditos-productivos.html"},
  {"id": "n101", "t": "−22d", "mins": 32160, "fuente": "Correo del Sur", "tag": "Económico", "titular": "Ratifican que la subvención a la gasolina acaba en enero", "resumen": "YPFB: el precio subsidiado de Bs 6,96 rige hasta ~12-ene-2027 (DS 5652).", "breaking": false, "keywords": ["gasolina", "subsidio", "YPFB"], "url": "https://correodelsur.com/politica/20261116/ratifican-que-subvencion-de-gasolina-acaba-en-enero.html"},
  {"id": "n100", "t": "−22d", "mins": 31860, "fuente": "La Razón", "tag": "Social", "titular": "La COB convoca a un ampliado nacional de emergencia para este miércoles", "resumen": "La central obrera define el 18-nov su apoyo al magisterio urbano en huelga de hambre.", "breaking": false, "keywords": ["COB", "magisterio"], "url": "https://larazon.bo/nacional/2026/11/16/cob-convoca-a-ampliado-nacional-de-emergencia-para-este-miercoles/"},
  {"id": "n99", "t": "−22d", "mins": 31860, "fuente": "Resumen Latinoamericano", "tag": "Económico", "titular": "YPFB anuncia el fin del subsidio a la gasolina desde el 12 de enero", "resumen": "El Ministerio de Hidrocarburos niega que haya una fecha fijada.", "breaking": false, "keywords": ["subsidio", "gasolina", "YPFB"], "relacionados": ["IPC"], "url": "https://www.resumenlatinoamericano.org/2026/11/16/bolivia-ypfb-anuncia-fin-de-subvencion-a-la-gasolina-desde-el-12-de-enero"},
  {"id": "n98", "t": "−25d", "mins": 36180, "fuente": "BioBio", "tag": "Internacional", "titular": "Paro de camioneros en Chile golpea a Bolivia: el gremio declara emergencia", "resumen": "El bloqueo de los accesos a Arica e Iquique frena importaciones de diésel.", "breaking": false, "keywords": ["comercio", "Chile", "diésel"], "url": "https://www.biobiochile.cl/noticias/internacional/america-latina/2026/11/13/paro-de-camioneros-de-chile-golpea-a-bolivia-gremio-altiplanico-declara-emergencia-por-perdidas.shtml"},
  {"id": "n97", "t": "−26d", "mins": 37620, "fuente": "La Razón", "tag": "Económico", "titular": "El Banco Mundial aprueba un crédito de apoyo presupuestario de USD 500 millones", "resumen": "Primera de dos operaciones: sostenibilidad fiscal, electricidad y empleo.", "breaking": false, "keywords": ["Banco Mundial", "financiamiento"], "relacionados": ["RIN"]},
  {"id": "n96", "t": "−27d", "mins": 39060, "fuente": "Visión 360", "tag": "Social", "titular": "Umopar retoma el punto antidroga en el Chapare; Evo advierte de un levantamiento", "resumen": "Los cocaleros luego quemaron el puesto de El Castillo; tres policías heridos.", "breaking": false, "keywords": ["Chapare", "Evo Morales"], "url": "https://www.vision360.bo/noticias/2026/11/11/76796-umopar-retoma-punto-antidroga-en-el-chapare-evo-advierte-de-un-levantamiento-y-sube-la-tension"},
  {"id": "n95", "t": "−30d", "mins": 43380, "fuente": "El Día", "tag": "Político", "titular": "Rodrigo Paz entrega a la Asamblea el informe de su primer año de gestión", "resumen": "Anuncia rendición de cuentas de los 12 ministerios.", "breaking": false, "keywords": ["Rodrigo Paz", "Asamblea"], "url": "https://www.eldia.com.bo/2026-11-08/politica/rodrigo-paz-entrega-informe-de-su-primer-ano-a-la-asamblea-y-anuncia-rendicion-de-cuentas-de-los-12-ministerios.html"},
  {"id": "n94", "t": "−32d", "mins": 46260, "fuente": "La Razón", "tag": "Político", "titular": "Sin Lara, la Asamblea instala la sesión para clausurar la Legislatura", "resumen": "Se profundiza la ruptura entre el presidente y el vicepresidente.", "breaking": false, "keywords": ["Asamblea", "Lara"], "url": "https://larazon.bo/nacional/2026/11/06/sin-lara-la-asamblea-instala-sesion-para-clausurar-la-legislatura-2025-2026/"},
  {"id": "n93", "t": "−33d", "mins": 47700, "fuente": "La Razón", "tag": "Económico", "titular": "El BID aprueba USD 750 millones para Bolivia", "resumen": "Paquete de apoyo presupuestario atado a la racionalización de subsidios y reformas.", "breaking": false, "keywords": ["BID", "financiamiento"], "relacionados": ["RIN"]},
  {"id": "n92", "t": "−33d", "mins": 47700, "fuente": "Rio Times", "tag": "Económico", "titular": "La inflación de octubre sube 2,07% y la interanual llega a 7,08%", "resumen": "Pesan los pasajes urbanos (+14,6%) y los alimentos.", "breaking": false, "keywords": ["inflación", "INE"], "relacionados": ["IPC"], "url": "https://www.riotimesonline.com/bolivia-inflation-jumps-2-07-percent-october-2026/"},
  {"id": "n91", "t": "−38d", "mins": 54900, "fuente": "Correo del Sur", "tag": "Económico", "titular": "Bolivia registra una contracción de 3,27% entre enero y junio", "resumen": "El PIB del 2T cayó 5,94% por los 53 días de bloqueos.", "breaking": false, "keywords": ["PIB", "INE", "bloqueos"], "relacionados": ["PIB"], "url": "https://correodelsur.com/economia/20261031/bolivia-registra-una-contraccion-economica-del-3-27-entre-enero-y-junio.html"},
  {"id": "n90", "t": "−38d", "mins": 54900, "fuente": "La Razón", "tag": "Económico", "titular": "Las exportaciones mineras impulsan un superávit comercial de USD 183 M en septiembre", "resumen": "Las exportaciones del año ya superan los USD 10.000 M.", "breaking": false, "keywords": ["exportaciones", "minería"], "url": "https://larazon.bo/economia-y-empresa/2026/10/31/exportaciones-mineras-impulsan-superavit-comercial-de-us-183-mm-en-septiembre/"},
  {"id": "n89", "t": "−39d", "mins": 56340, "fuente": "Visión 360", "tag": "Económico", "titular": "El Presupuesto 2027 proyecta un déficit de 6,7% e inflación de 10,4%", "resumen": "Sin financiamiento del BCB y con Bs 11.000 M para subsidios a combustibles.", "breaking": false, "keywords": ["presupuesto", "déficit"], "relacionados": ["fiscal"], "url": "https://www.vision360.bo/noticias/2026/10/30/74868-presupuesto-de-2027-proyecta-deficit-de-6_7por_ciento-inflacion-de-10_4por_ciento-y-bs-14000-millones-para-la-proteccion-social"},
  {"id": "n88", "t": "−41d", "mins": 59220, "fuente": "Correo del Sur", "tag": "Político", "titular": "Los 13 audios de Cerimedo: injerencia, disputas de poder y operaciones en las sombras", "resumen": "El escándalo se amplía; Paz pregunta quién filtra los audios.", "breaking": false, "keywords": ["audios", "Cerimedo"], "url": "https://correodelsur.com/politica/20261028/los-13-audios-de-cerimedo-injerencia-disputas-de-poder-y-operaciones-en-las-sombras.html"},
  {"id": "n87", "t": "−55d", "mins": 79380, "fuente": "Correo del Sur", "tag": "Internacional", "titular": "FMI: Bolivia decrecerá 3% en 2026 y otro 1,5% en 2027", "resumen": "Es la única economía sudamericana que se contrae en ambos años.", "breaking": false, "keywords": ["FMI", "proyecciones"], "relacionados": ["PIB"], "url": "https://correodelsur.com/economia/20261014/fmi-bolivia-decrecera-un-3-en-2026-y-otro-1-5-en-2027.html"},
  {"id": "n86", "t": "−59d", "mins": 85140, "fuente": "El Deber", "tag": "Económico", "titular": "La deuda externa pública llega a USD 14.117 millones a septiembre", "resumen": "Equivale a 26,1% del PIB.", "breaking": false, "keywords": ["deuda externa", "BCB"], "url": "https://eldeber.com.bo/economia/deuda-externa-publica-bolivia-llega-14-117-millones-dolares-septiembre-2026_1791596345"},
  {"id": "n85", "t": "−63d", "mins": 90900, "fuente": "Unitel", "tag": "Económico", "titular": "El BCB confirma el primer desembolso de USD 211,3 millones del FMI", "resumen": "Los recursos se suman a las reservas internacionales.", "breaking": false, "keywords": ["FMI", "reservas"], "relacionados": ["RIN"], "url": "https://unitel.bo/noticias/agencias/banco-central-de-bolivia-confirma-primer-desembolso-de-2113-millones-de-dolares-del-fmi-FN23955880"},
  {"id": "n84", "t": "−67d", "mins": 96660, "fuente": "FMI", "tag": "Internacional", "titular": "El Directorio del FMI aprueba un acuerdo EFF de 36 meses para Bolivia", "resumen": "Unos USD 1.900 M, con un desembolso inmediato de ~USD 214 M.", "breaking": false, "keywords": ["FMI", "EFF"], "relacionados": ["RIN", "EMBI"], "url": "https://www.imf.org/en/news/articles/2026/10/02/pr26317-bolivia-imf-approves-36-month-eff-arrangement"},
  {"id": "n83", "t": "−68d", "mins": 98100, "fuente": "Correo del Sur", "tag": "Político", "titular": "Aprehenden al fiscal general Mariaca y al fiscal Zeballos", "resumen": "Investigación por presuntos vínculos con el narcotráfico tras la revocación de su visa de EE.UU.", "breaking": false, "keywords": ["Fiscalía", "narcotráfico"], "url": "https://correodelsur.com/seguridad/20261001/aprehenden-a-mariaca-y-del-castillo.html"},
  {"id": "n82", "t": "−69d", "mins": 99540, "fuente": "Visión 360", "tag": "Económico", "titular": "Moody’s sube la calificación de Bolivia a Caa2 con perspectiva positiva", "resumen": "Segunda mejora del año tras la de marzo.", "breaking": false, "keywords": ["Moody’s", "calificación"], "relacionados": ["EMBI"]},
  {"id": "n81", "t": "−78d", "mins": 112500, "fuente": "Infobae", "tag": "Social", "titular": "Sindicatos amenazan con protestas tras la eliminación del subsidio al diésel", "resumen": "El DS 5716 lleva el diésel a paridad de importación (Bs 17,95).", "breaking": false, "keywords": ["diésel", "subsidio", "COB"], "relacionados": ["IPC"], "url": "https://www.infobae.com/america/america-latina/2026/09/21/sindicatos-amenazaron-con-lanzar-nuevas-protestas-tras-la-eliminacion-del-subsidio-al-diesel-en-bolivia/"},
  {"id": "n80", "t": "−80d", "mins": 115380, "fuente": "Al Jazeera", "tag": "Político", "titular": "El Congreso de Bolivia aprueba el préstamo de USD 1.900 M del FMI", "resumen": "Primer programa plurianual con el FMI desde 2006.", "breaking": false, "keywords": ["FMI", "Asamblea"], "url": "https://www.aljazeera.com/news/2026/9/19/bolivias-congress-approves-1-9bn-imf-loan-amid-protest-threats"},
];

// ─────────────────────────────────────────────────────────────────────
// MÓDULO E — Calendario de eventos (ventana 8-dic-2026 → mediados de enero)
// Sólo hitos corroborados o inferidos del calendario de publicación (marcados «estim.»).
// ─────────────────────────────────────────────────────────────────────
export const EVENTOS: Evento[] = [
  // d = días desde el corte (8-dic-2026). «estim.» = fecha inferida o sin día confirmado.
  { d: 0, tag: 'Social', title: 'Gobierno y choferes negocian el precio del diésel', tone: 'neg' },
  { d: 0, tag: 'Fiscal', title: 'Comisión de Diputados retoma el debate del PGE 2027', tone: 'info' },
  { d: 1, tag: 'Fed', title: 'Decisión de tasas de la Reserva Federal', tone: 'info' },
  { d: 9, tag: 'Político', title: 'Vence el estado de excepción (DS 5707)', tone: 'accent' },
  { d: 10, tag: 'FMI', title: 'Directorio: 1ª revisión del EFF y ~USD 212 M (estim.)', tone: 'accent' },
  { d: 12, tag: 'Social', title: 'Plazo para pagar el aguinaldo', tone: 'neutral' },
  { d: 22, tag: 'Fiscal', title: 'Vence el plazo de la Asamblea para el PGE 2027 (estim.)', tone: 'accent' },
  { d: 24, tag: 'Fiscal', title: 'Entra en vigor el PGE 2027', tone: 'info' },
  { d: 27, tag: 'INE', title: 'IPC de diciembre y cierre de 2026 (estim.)', tone: 'info' },
  { d: 35, tag: 'YPFB', title: 'Fin del subsidio a la gasolina (~12-ene, DS 5652)', tone: 'neg' },
];

// ─────────────────────────────────────────────────────────────────────
// MÓDULO F — Fuentes (estado de la ingesta al 8-dic-2026)
// ─────────────────────────────────────────────────────────────────────
export const FUENTES: Fuente[] = [
  { id: 'abc', name: 'ABC · transitabilidad', latency: 74, status: 'lag', last: '24 jun' },
  { id: 'bcb', name: 'BCB · TCO y reservas', latency: 680, status: 'live', last: '8 dic' },
  { id: 'commodities', name: 'Commodities', latency: 11956, status: 'live', last: '8 dic' },
  { id: 'embi', name: 'EMBI · JP Morgan', latency: 7742, status: 'live', last: '8 dic' },
  { id: 'fmi', name: 'FMI · WEO', latency: 4764, status: 'live', last: '8 dic' },
  { id: 'ine', name: 'INE · IPC, PIB y comercio', latency: 4472, status: 'live', last: '8 dic' },
  { id: 'news', name: 'Agregador noticias', latency: 13024, status: 'live', last: '8 dic' },
  { id: 'p2p', name: 'Paralelo · P2P', latency: 262, status: 'live', last: '8 dic' },
  { id: 'rate', name: 'Calificadoras', latency: null, status: 'ok', last: 'sep 2026' },
  { id: 'ypfb', name: 'YPFB · producción', latency: 980, status: 'lag', last: 'dic 2025' },
];

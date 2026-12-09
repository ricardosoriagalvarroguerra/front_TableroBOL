// Capa analítica (Módulo Z): juicio explícito y fechado sobre los datos de fuente.
// Todo lo que está aquí es LECTURA del tablero (no dato oficial): las cifras que
// cita salen de mockData/series y de docs/SOURCES.md; las probabilidades de los
// escenarios son subjetivas. Se sirve también desde la BDR (tabla `analisis`).
import type { AnalisisData } from '../types';

export const ANALISIS: AnalisisData = {
  asof: '8-dic-2026',
  tesis: {
    titulo: 'El FMI da luz verde técnica; el diésel y el presupuesto ponen a prueba el ajuste',
    bajada:
      'El acuerdo técnico de la primera revisión del EFF y USD 1.250 M de BID y Banco Mundial en la Asamblea sostienen el ancla externa, pero el precio de fórmula del diésel, la recesión (−3,3% en el 1S) y el fin del subsidio a la gasolina en enero mantienen la presión sobre precios y calles.',
    puntos: [
      'FMI: acuerdo técnico de la 1ª revisión (25-nov), metas de septiembre cumplidas; ~USD 212 M esperan al Directorio.',
      'El diésel a precio de fórmula (Bs 18,55) desató el paro del transporte: 11 bloqueos el 30-nov, 4 en Santa Cruz al 8-dic.',
      'Inflación de 7,83% en noviembre (tercera suba seguida), TCO en Bs 12,10 y EMBI de vuelta a ~590 pb.',
      'Exportaciones de USD 11.733 M en ene–oct (+52%), pero la RIN bajó a USD 3.831 M (13-nov) con el oro.',
      'El PGE 2027 (déficit 6,7%) sigue en comisión; si la Asamblea no lo aprueba en 60 días, rige por ley.',
      'Enero es la próxima prueba: fin del subsidio a la gasolina (~12-ene) con la COB y el magisterio movilizados.',
    ],
  },
  semaforo: [
    { id: 'precios', dimension: 'Precios', estado: 'neutral', score: 3, tendencia: 'empeora', ancla: 'IPC 7,83% i/a · +1,10% m', lectura: 'Tercera suba seguida de la interanual; el mensual bajó de 2,07% a 1,10%, pero diciembre recoge el diésel de fórmula.' },
    { id: 'cambiario', dimension: 'Cambiario', estado: 'pos', score: 4, tendencia: 'estable', ancla: 'TCO 12,10 · brecha −0,4%', lectura: 'Mercado unificado (el paralelo cotiza bajo el oficial); el TCO subió 2,7% desde el 24-nov y roza el techo de la banda 11,6–12,2.' },
    { id: 'reservas', dimension: 'Reservas', estado: 'neg', score: 2, tendencia: 'empeora', ancla: 'RIN 3.831 M · divisas 726 M', lectura: 'Bajaron de 3.986 M (30-oct) a 3.831 M (13-nov) con el oro; el segundo tramo del FMI (~212 M) depende del Directorio.' },
    { id: 'actividad', dimension: 'Actividad', estado: 'neg', score: 1, tendencia: 'empeora', ancla: 'PIB 1S −3,27% · ene–ago −3,0%', lectura: 'Sin dato del 3T; el indicador del BCB marca −3,01% a agosto y el paro del transporte golpea diciembre.' },
    { id: 'fiscal', dimension: 'Fiscal', estado: 'neg', score: 2, tendencia: 'mejora', ancla: 'Déficit 25 −12,2% · PGE 27 −6,7%', lectura: 'El ajuste avanza (diésel a fórmula, PGE sin BCB), pero el PGE 2027 aún incluye Bs 11.000 M de subsidios.' },
    { id: 'externo', dimension: 'Sector externo', estado: 'pos', score: 4, tendencia: 'estable', ancla: 'Saldo ene–oct +2.320 M', lectura: 'Superávit en 12 de los últimos 13 meses (sólo julio, −4 M); octubre (+99 M) se achicó con la caída del oro y la plata.' },
    { id: 'credito', dimension: 'Crédito soberano', estado: 'neutral', score: 2, tendencia: 'empeora', ancla: 'EMBI 588 pb · Caa2 / CCC+', lectura: 'Sin acciones de calificación desde septiembre; el EMBI subió ~90 pb en la segunda quincena de noviembre con el conflicto del diésel.' },
    { id: 'social', dimension: 'Social', estado: 'neg', score: 2, tendencia: 'empeora', ancla: 'Paro del transporte · 4 bloqueos', lectura: 'Paro indefinido de choferes desde el 30-nov, marcha de la COB (27-nov) y magisterio en protesta; el estado de excepción vence el 17-dic.' },
  ],
  proyecciones: [
    { fuente: 'FMI · EFF', fecha: 'sep-26', pib2026: -3.0, pib2027: -1.5, ipc2026: 14.2, ipc2027: 10.7, tc2026: null, fiscal2026: -9.2 },
    { fuente: 'Banco Mundial', fecha: 'oct-26', pib2026: -2.8, pib2027: -1.4, ipc2026: null, ipc2027: null, tc2026: null, fiscal2026: null },
    { fuente: 'BCB', fecha: 'nov-26', pib2026: -3.39, pib2027: null, ipc2026: 9.2, ipc2027: null, tc2026: null, fiscal2026: null },
    { fuente: 'Encuesta BCB', fecha: 'sep-26', pib2026: -2.7, pib2027: null, ipc2026: null, ipc2027: null, tc2026: null, fiscal2026: null },
    { fuente: 'Gobierno · PGE 2027', fecha: 'oct-26', pib2026: null, pib2027: -1.5, ipc2026: 14.94, ipc2027: 10.7, tc2026: null, fiscal2026: -9.2 },
    { fuente: 'CEPAL', fecha: 'oct-26', pib2026: 0.2, pib2027: 0.6, ipc2026: null, ipc2027: null, tc2026: null, fiscal2026: null },
  ],
  escenarios: [
    {
      id: 'base',
      nombre: 'Ajuste con ancla',
      probabilidad: 55,
      pib2027: -1.5,
      ipc2027: 11,
      narrativa: 'El Directorio aprueba la revisión, el diésel se negocia con algún congelamiento parcial y la gasolina se libera por etapas; el TCO se mueve en 11,8–13 y la economía cae menos que en 2026.',
      gatillos: ['Directorio del FMI aprueba la 1ª revisión', 'Acuerdo con el transporte por el diésel', 'PGE 2027 vigente con −6,7%'],
    },
    {
      id: 'optimista',
      nombre: 'Rebote con inversión',
      probabilidad: 15,
      pib2027: 0.6,
      ipc2027: 7,
      narrativa: 'Créditos de BID y Banco Mundial aprobados, ley de hidrocarburos e inversión privada, oro y soya firmes: estabilización y rebote moderado.',
      gatillos: ['Créditos BID y BM aprobados', 'Ley de hidrocarburos aprobada', 'EMBI bajo 450 pb'],
    },
    {
      id: 'riesgo',
      nombre: 'Ruptura social',
      probabilidad: 30,
      pib2027: -4,
      ipc2027: 18,
      narrativa: 'El paro del transporte se suma al fin del subsidio a la gasolina y escala a bloqueos nacionales como los de mayo–junio; se traba el programa y el TCO salta.',
      gatillos: ['Paro del transporte se generaliza', 'Fin del subsidio a la gasolina sin acuerdo', 'TCO sobre Bs 13'],
    },
  ],
  riesgos: [
    { titulo: 'Conflicto por el diésel', detalle: 'Paro indefinido del transporte desde el 30-nov contra el precio de fórmula del DS 5716 (Bs 18,55); nueva negociación el 8-dic.', tipo: 'riesgo', impacto: 'alto', horizonte: 'dic 2026' },
    { titulo: 'Fin del subsidio a la gasolina', detalle: 'YPFB ratificó ~12-ene-2027 (DS 5652); traspaso a precios y reacción social.', tipo: 'riesgo', impacto: 'alto', horizonte: 'ene 2027' },
    { titulo: 'Directorio del FMI', detalle: 'Acuerdo técnico el 25-nov; falta la aprobación del Directorio y el desembolso de ~USD 212 M.', tipo: 'riesgo', impacto: 'medio', horizonte: 'dic 2026' },
    { titulo: 'PGE 2027 en la Asamblea', detalle: 'En comisión de Diputados; si no se aprueba en 60 días rige por ley. Incluye ~Bs 11.000 M de subsidios.', tipo: 'riesgo', impacto: 'medio', horizonte: 'dic 2026' },
    { titulo: 'Precio del oro', detalle: '~80% de la RIN es oro; la RIN bajó a USD 3.831 M (13-nov) y el oro cayó 7% en el mes.', tipo: 'riesgo', impacto: 'medio', horizonte: '3–6 meses' },
    { titulo: 'Volatilidad del TCO', detalle: 'Subió 2,7% en dos semanas hasta Bs 12,10; las divisas de la RIN suman USD 726 M.', tipo: 'riesgo', impacto: 'medio', horizonte: 'continuo' },
    { titulo: 'Crisis política', detalle: 'Ruptura con el vicepresidente Lara, estado de excepción que vence el 17-dic y Evo Morales en el Chapare.', tipo: 'riesgo', impacto: 'medio', horizonte: 'continuo' },
    { titulo: 'Auge exportador', detalle: 'Exportaciones ene–oct de USD 11.733 M (+52%) y superávit comercial de USD 2.320 M.', tipo: 'oportunidad', impacto: 'alto', horizonte: 'en curso' },
    { titulo: 'Financiamiento multilateral', detalle: 'Créditos de BID (USD 750 M) y Banco Mundial (USD 500 M) en la Asamblea desde el 25-nov, además del EFF.', tipo: 'oportunidad', impacto: 'medio', horizonte: '6–12 meses' },
    { titulo: 'Nueva ley de hidrocarburos', detalle: 'Clave para revertir el declive del gas: reservas probadas de 2,30 TCF, mínimo en 20 años.', tipo: 'oportunidad', impacto: 'medio', horizonte: '2027' },
    { titulo: 'Crédito productivo', detalle: 'El DS 5776 (17-nov) eleva los topes de tasas para destrabar el crédito a la micro y pequeña empresa.', tipo: 'oportunidad', impacto: 'bajo', horizonte: '2027' },
  ],
  lecturas: {
    historico:
      'Una década en una línea: las reservas pasaron de USD 13.056 M (2015) a 1.709 M (2023) con el tipo de cambio fijo, y el déficit fiscal nunca bajó de 6,6% del PIB. La deuda pública total pasó de 34% a 83% del PIB y la nota soberana cayó de BB a CCC−. El quiebre de 2026 (TCO flexible y FMI) es la respuesta a ese desgaste.',
    region:
      'Bolivia es el único de los 9 países que el FMI ve en recesión en 2026 (−3,0%), tiene la segunda inflación más alta tras Argentina, el mayor déficit fiscal (−11,4% del PIB en 2025) y la deuda pública que más creció desde 2015 (+49 pp). Uruguay, en azul, es el contraste: crece poco pero estable y con la inflación en meta. Fuente: FMI, WEO oct-2026; 2026–2027 son proyecciones.',
    cambiario:
      'Mercado unificado: el paralelo (Bs 12,05) cotiza incluso bajo el oficial. El TCO subió de 11,78 a 12,10 desde el 24-nov y roza el techo de la banda de octubre–noviembre (11,6–12,2); la volatilidad de septiembre (12,64 → 9,83) recuerda que las divisas siguen escasas.',
    bloqueos:
      'El diésel reactivó los bloqueos: 11 puntos el 30-nov y 4 en Santa Cruz al 8-dic. Es un paro sectorial del transporte, lejos de la ola de mayo–junio (pico de 93), pero el fin del subsidio a la gasolina en enero puede sumar a otros sectores.',
    externo:
      'Superávit comercial de USD 2.320 M en ene–oct. Las exportaciones (USD 11.733 M, +52%) ya superan todo 2025 por la minería y la soya; octubre (+99 M) se achicó con la caída del oro y la plata. La deuda externa (26,1% del PIB) no es el cuello de botella.',
    mercados:
      'El EMBI subió ~90 pb en dos semanas, a 588 pb. Las calificaciones no cambian desde septiembre (Moody’s Caa2 positiva, S&P CCC+, Fitch CCC) y no hay cotizaciones públicas recientes de los bonos 2028 y 2031.',
  },
  kpiLecturas: {
    usdbob_oficial: 'Subió de 11,78 a 12,10 desde el 24-nov, al borde de la banda 11,6–12,2. Romperla sería la primera señal de estrés desde septiembre.',
    usdbob_paralelo: 'El paralelo sigue al TCO a ±2%: ya no es un mercado separado; hoy cotiza incluso bajo el oficial.',
    brecha: 'Brecha bajo 5% = mercado unificado. Volver a dos dígitos indicaría racionamiento de divisas.',
    rin: 'Bajó de 3.986 M (30-oct) a 3.831 M (13-nov) por el oro; para defender el TCO cuentan las divisas (726 M).',
    cobertura_importaciones: 'Con oro la cobertura parece holgada; sin él, las divisas cubren menos de un mes.',
    embi: 'Bajo 400 pb el mercado volvería a abrirse para Bolivia; sobre 700 pb, se cierra. Hoy, a mitad de camino.',
    ipc: 'La caída desde 20% fue efecto base; desde agosto la interanual vuelve a subir con el diésel y los pasajes.',
    ipc_mensual: 'Noviembre (+1,10%) moderó el salto de octubre (+2,07%); diciembre recoge el diésel de fórmula y el aguinaldo.',
    pib: 'El 2T (−5,94%) es el peor trimestre desde la pandemia; el 3T se publica a fin de enero.',
    gas: 'El declive del gas es estructural: reservas probadas de 2,30 TCF y Bolivia ya exporta más soya que gas.',
    salario_minimo: 'El aumento de 20% de enero perdió poder de compra; el de 2027 se negociará sin cifra oficial y la COB pide Bs 7.000.',
    fiscal: 'El cierre de 2026 dependerá de los subsidios; el PGE 2027 apunta a −6,7%.',
    deuda_externa: 'Manejable y mayormente multilateral (USD 14.587 M a octubre); el riesgo está en la deuda interna con el BCB.',
    exportaciones: 'El auge depende del oro: un giro del precio lo revierte rápido.',
    balanza_saldo: 'Superávit en 12 de los últimos 13 meses (sólo julio en rojo); las importaciones contenidas también reflejan la recesión.',
    cuenta_corriente: 'El giro a superávit en 2026 es por el ajuste de importaciones más que por un cambio estructural.',
    pobreza: 'La inflación de 2025 revirtió una década de reducción de pobreza.',
    deuda_publica: 'La deuda que preocupa es la interna con el BCB: el FMI la ve cerca de 100% del PIB en 2026.',
    desempleo: 'El desempleo abierto es bajo porque la informalidad absorbe el ajuste; no refleja la recesión.',
  },
};

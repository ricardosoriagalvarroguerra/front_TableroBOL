// Capa analítica (Módulo Z): juicio explícito y fechado sobre los datos de fuente.
// Todo lo que está aquí es LECTURA del tablero (no dato oficial): las cifras que
// cita salen de mockData/series y de docs/SOURCES.md; las probabilidades de los
// escenarios son subjetivas. Se sirve también desde la BDR (tabla `analisis`).
// Los datos se actualizan solos y estos textos no: `asof` es la fecha que se
// muestra junto a cada lectura.
import type { AnalisisData } from '../types';

export const ANALISIS: AnalisisData = {
  asof: '28-dic-2026',
  tesis: {
    titulo: 'Más reservas y menos bloqueos; la prueba de enero son la gasolina y los salarios',
    bajada:
      'El segundo desembolso del FMI llevó las reservas a USD 4.126 M y el acuerdo del 9-dic con los choferes desactivó el paro por el diésel. El dólar oficial bajó a Bs 11,68. Pero la economía sigue en recesión (−3,3% en el 1S), el riesgo país subió a 645 pb y el Gobierno no fija fecha para retirar el subsidio a la gasolina, que el programa con el FMI prevé para 2027.',
    puntos: [
      'FMI: 1ª revisión aprobada el 17-dic; el 21-dic entraron USD 207 M y van ~USD 420 M de los 1.900 M del programa.',
      'Reservas de USD 4.126 M (21-dic), +11% en el año; las divisas, 1.232 M, son las más altas desde julio de 2022.',
      'El TCO bajó 3,5% desde el 8-dic, a Bs 11,68; el paralelo (11,95) vuelve a cotizar por encima.',
      'Diésel: quinta baja seguida, a Bs 17,18 (24-dic). El 13-dic la ABC no registraba bloqueos en la red vial.',
      'Inflación de 7,83% en noviembre, cuarta suba seguida; el 9,2% que el BCB prevé para el cierre exige +1,9% en diciembre.',
      'Enero: PGE 2027 en vigor sin voto de la Asamblea, negociación salarial (pedidos de hasta 60%) y gasolina a Bs 6,96.',
    ],
  },
  semaforo: [
    { id: 'precios', dimension: 'Precios', estado: 'neutral', score: 3, tendencia: 'empeora', ancla: 'IPC 7,83% i/a · +1,10% m (nov)', lectura: 'Cuarta suba seguida de la interanual. El diésel bajó de Bs 20,57 a 17,18 en un mes, pero la gasolina subsidiada es un ajuste pendiente.' },
    { id: 'cambiario', dimension: 'Cambiario', estado: 'pos', score: 4, tendencia: 'estable', ancla: 'TCO 11,68 · brecha 2,3%', lectura: 'Mercado unificado: el TCO bajó 3,5% desde el 8-dic y toca el piso de la banda de Bs 11,7–12,1 en la que se mueve desde octubre; la brecha volvió a 2,3%.' },
    { id: 'reservas', dimension: 'Reservas', estado: 'neutral', score: 3, tendencia: 'mejora', ancla: 'RIN 4.126 M · divisas 1.232 M', lectura: 'De 3.694 M (30-nov) a 4.126 M (21-dic): las divisas suman 456 M más, 207 M del FMI. Solas cubren 1,3 meses de importaciones.' },
    { id: 'actividad', dimension: 'Actividad', estado: 'neg', score: 1, tendencia: 'estable', ancla: 'PIB 1S −3,27% · BCB 2026 −3,39%', lectura: 'Sin dato oficial del 3T: el BCB estima −3,2% acumulado a septiembre y las ventas de cemento cayeron 16,1% en ene–sep.' },
    { id: 'fiscal', dimension: 'Fiscal', estado: 'neg', score: 2, tendencia: 'mejora', ancla: 'Déficit 25 −12,2% · PGE 27 −6,7%', lectura: 'El PGE 2027 (déficit de 6,7%, sin financiamiento del BCB) rige desde el 1-ene por ley, sin voto de la Asamblea; aún incluye unos Bs 11.000 M de subsidios.' },
    { id: 'externo', dimension: 'Sector externo', estado: 'pos', score: 4, tendencia: 'estable', ancla: 'Saldo ene–oct +2.320 M', lectura: 'Superávit en 12 de los últimos 13 meses (sólo julio, −4 M). Los exportadores proyectan casi USD 14.000 M en 2026, aunque el oro cayó 4% desde el 8-dic.' },
    { id: 'credito', dimension: 'Crédito soberano', estado: 'neg', score: 2, tendencia: 'empeora', ancla: 'EMBI 645 pb · Caa2 / CCC+', lectura: 'El EMBI pasó de 588 a 645 pb entre el 4 y el 24-dic, con un máximo de 656 (18-dic), el más alto desde enero; las calificaciones no cambiaron.' },
    { id: 'social', dimension: 'Social', estado: 'neutral', score: 3, tendencia: 'mejora', ancla: 'Sin bloqueos el 13-dic (ABC)', lectura: 'El acuerdo del 9-dic desactivó el paro del transporte. Enero reúne la negociación salarial y la gasolina, ya sin estado de excepción (terminó el 17-dic).' },
  ],
  proyecciones: [
    { fuente: 'FMI · EFF', fecha: 'sep-26', pib2026: -3.0, pib2027: -1.5, ipc2026: 14.2, ipc2027: 10.7, tc2026: null, fiscal2026: -9.2 },
    { fuente: 'Banco Mundial', fecha: 'oct-26', pib2026: -2.8, pib2027: -1.4, ipc2026: null, ipc2027: null, tc2026: null, fiscal2026: null },
    { fuente: 'IIF', fecha: 'dic-26', pib2026: -3.5, pib2027: -2.0, ipc2026: null, ipc2027: null, tc2026: null, fiscal2026: null },
    { fuente: 'BCB', fecha: 'nov-26', pib2026: -3.39, pib2027: null, ipc2026: 9.2, ipc2027: null, tc2026: null, fiscal2026: null },
    { fuente: 'Encuesta BCB', fecha: 'sep-26', pib2026: -2.7, pib2027: null, ipc2026: null, ipc2027: null, tc2026: null, fiscal2026: null },
    { fuente: 'Gobierno · PGE 2027', fecha: 'oct-26', pib2026: null, pib2027: -1.5, ipc2026: 14.94, ipc2027: 10.7, tc2026: null, fiscal2026: -9.2 },
    { fuente: 'CEPAL', fecha: 'dic-26', pib2026: 0.2, pib2027: 0.6, ipc2026: null, ipc2027: null, tc2026: null, fiscal2026: null },
  ],
  escenarios: [
    {
      id: 'base',
      nombre: 'Ajuste con ancla',
      probabilidad: 60,
      pib2027: -1.5,
      ipc2027: 11,
      narrativa: 'El programa con el FMI sigue en pie, la gasolina se ajusta por etapas durante 2027 y la negociación salarial cierra cerca de la inflación; el TCO se mueve en 11,5–13 y la economía cae menos que en 2026.',
      gatillos: ['2ª revisión del FMI aprobada', 'Alza salarial 2027 menor a 20%', 'Gasolina ajustada por etapas'],
    },
    {
      id: 'optimista',
      nombre: 'Rebote con inversión',
      probabilidad: 15,
      pib2027: 0.6,
      ipc2027: 7,
      narrativa: 'Los créditos multilaterales se desembolsan, la Ley de Inversiones se reglamenta y se aprueba la de hidrocarburos; el riesgo país baja y permite emitir bonos afuera: rebote moderado.',
      gatillos: ['EMBI bajo 450 pb', 'Ley de hidrocarburos aprobada', 'Emisión de bonos externos'],
    },
    {
      id: 'riesgo',
      nombre: 'Ruptura social',
      probabilidad: 25,
      pib2027: -4,
      ipc2027: 18,
      narrativa: 'La gasolina sube sin acuerdo en plena negociación salarial y vuelven los bloqueos nacionales, como en mayo–junio; se traba el programa y el TCO salta.',
      gatillos: ['Alza de la gasolina sin acuerdo', 'Bloqueos en varios departamentos', 'TCO sobre Bs 13'],
    },
  ],
  riesgos: [
    { titulo: 'Subsidio a la gasolina', detalle: 'Sigue en Bs 6,96. El programa con el FMI prevé retirarlo en 2027; el Gobierno negó el 27-dic un alza desde el 12-ene, la fecha que YPFB había dado.', tipo: 'riesgo', impacto: 'alto', horizonte: '2027' },
    { titulo: 'Negociación salarial', detalle: 'Las mesas empiezan en enero: los sindicatos piden hasta 60% y Bs 7.000 de mínimo; los empresarios ven inviable más de 20%.', tipo: 'riesgo', impacto: 'alto', horizonte: 'ene 2027' },
    { titulo: 'Riesgo país al alza', detalle: 'EMBI en 645 pb (24-dic), con un máximo de 656 el 18-dic: encarece los hasta USD 3.500 M en bonos externos que prevé el PGE 2027.', tipo: 'riesgo', impacto: 'medio', horizonte: '3–6 meses' },
    { titulo: 'PGE 2027 sin voto', detalle: 'Rige desde el 1-ene por fuerza de ley: Diputados lo devolvió a comisión y la Asamblea está en receso hasta el 4-ene. La oposición lo cuestiona.', tipo: 'riesgo', impacto: 'medio', horizonte: 'ene 2027' },
    { titulo: 'Abastecimiento de combustibles', detalle: 'Volvieron las filas en Santa Cruz (28-dic). YPFB y la ANH están intervenidas; los resultados se anuncian en la primera semana de enero.', tipo: 'riesgo', impacto: 'medio', horizonte: 'ene 2027' },
    { titulo: 'Precio del oro', detalle: 'Cerca de 70% de la RIN es oro, que cayó 4% entre el 8 y el 24-dic, a USD 3.647 la onza.', tipo: 'riesgo', impacto: 'medio', horizonte: '3–6 meses' },
    { titulo: 'Crisis política', detalle: 'Presidente y vicepresidente enfrentados, fiscal general por elegir y estado de excepción terminado el 17-dic; el Gobierno evaluará otro en enero.', tipo: 'riesgo', impacto: 'medio', horizonte: 'continuo' },
    { titulo: 'Auge exportador', detalle: 'USD 11.733 M en ene–oct (+52%) y superávit comercial de USD 2.320 M; Caneb proyecta casi USD 14.000 M en el año.', tipo: 'oportunidad', impacto: 'alto', horizonte: 'en curso' },
    { titulo: 'Financiamiento multilateral', detalle: 'Leyes del 21-dic por USD 845 M: Banco Mundial 500, BID 250 y CAF 95. El Senado sancionó además USD 610 M (BID y CAF).', tipo: 'oportunidad', impacto: 'medio', horizonte: '6–12 meses' },
    { titulo: 'Ley de Inversiones', detalle: 'Ley 1806, promulgada el 18-dic; falta reglamentarla. Hidrocarburos y minería quedan para 2027, con reservas probadas de gas de 2,30 TCF, mínimo en 20 años.', tipo: 'oportunidad', impacto: 'medio', horizonte: '2027' },
    { titulo: 'Crédito productivo', detalle: 'El DS 5776 (17-nov) elevó los topes de tasas; el programa con el FMI prevé eliminarlos hasta junio de 2027.', tipo: 'oportunidad', impacto: 'bajo', horizonte: '2027' },
  ],
  lecturas: {
    historico:
      'Una década en una línea: las reservas pasaron de USD 13.056 M (2015) a 1.709 M (2023) con el tipo de cambio fijo, y el déficit fiscal nunca bajó de 6,6% del PIB. La deuda pública total pasó de 34% a 83% del PIB y la nota soberana cayó de BB a CCC−. El quiebre de 2026 (TCO flexible y FMI) es la respuesta a ese desgaste.',
    region:
      'Bolivia es el único de los 9 países que el FMI ve en recesión en 2026 (−3,0%), tiene la segunda inflación más alta tras Argentina, el mayor déficit fiscal (−11,4% del PIB en 2025) y la deuda pública que más creció desde 2015 (+49 pp). Uruguay es el contraste: crece poco pero estable y con la inflación en meta. Fuente: FMI, WEO oct-2026; 2026–2027 son proyecciones.',
    cambiario:
      'El TCO bajó de 12,10 a 11,68 entre el 8 y el 28-dic y toca el piso de la banda en la que se mueve desde octubre (11,7–12,1). El paralelo bajó menos, a 11,95, y la brecha volvió a 2,3%: todavía es un solo mercado. El respaldo mejoró, con divisas por USD 1.232 M al 21-dic, pero la volatilidad de septiembre (12,64 → 9,83) recuerda que el colchón es estrecho.',
    bloqueos:
      'El acuerdo del 9-dic con los choferes desactivó el paro por el precio del diésel. Los últimos cortes, en Santa Cruz, se levantaron el 12-dic tras intervenir la Policía, y el 13-dic la ABC no registraba bloqueos en la red vial. El riesgo pasa a enero, con la negociación salarial y la gasolina, ya sin estado de excepción.',
    externo:
      'Superávit comercial de USD 2.320 M en ene–oct. Las exportaciones (USD 11.733 M, +52%) ya superan todo 2025 por la minería y la soya, y los exportadores proyectan casi USD 14.000 M en el año. El saldo de octubre se achicó a 99 M y el oro cayó 4% desde el 8-dic. La deuda externa (26,1% del PIB en septiembre) no es el cuello de botella.',
    mercados:
      'El EMBI pasó de 588 a 645 pb entre el 4 y el 24-dic. Tocó 656 pb el 18-dic, el valor más alto desde enero, un día después de que el FMI aprobara la revisión. Las calificaciones no cambian desde septiembre (Moody’s Caa2 positiva, S&P CCC+, Fitch CCC) y no hay cotizaciones públicas recientes de los bonos 2028 y 2031.',
  },
  kpiLecturas: {
    usdbob_oficial: 'Bajó 3,5% desde el 8-dic y toca el piso de la banda de Bs 11,7–12,1 en la que se mueve desde octubre. Salir de ella, por arriba o por abajo, sería la primera señal nueva desde septiembre.',
    usdbob_paralelo: 'Sigue al TCO a menos de 3%: ya no es un mercado separado. En diciembre bajó menos que el oficial y volvió a cotizar por encima.',
    brecha: 'Brecha bajo 5% = mercado unificado. El 2,3% del 28-dic es el valor más alto desde noviembre; volver a dos dígitos indicaría racionamiento de divisas.',
    rin: 'Subió de 3.694 M (30-nov) a 4.126 M (21-dic), casi la mitad por el segundo desembolso del FMI. Para defender el TCO cuentan las divisas: 1.232 M, el nivel más alto desde julio de 2022.',
    cobertura_importaciones: 'Con oro, 4,4 meses; sólo con divisas, 1,3 meses. Mejoró desde 0,8 en noviembre, pero sigue bajo los 3 meses que se usan como referencia.',
    embi: 'Bajo 400 pb el mercado volvería a abrirse para Bolivia; sobre 700 pb se cierra.',
    ipc: 'La caída desde 20% fue efecto base: desde agosto la interanual sube todos los meses, con el diésel y los pasajes. Si diciembre repite el +1,1% de noviembre, el año cierra en 8,4%.',
    ipc_mensual: 'Noviembre (+1,10%) moderó el salto de octubre (+2,07%). El 9,2% que el BCB prevé para el cierre del año exige +1,9% en diciembre.',
    pib: 'El 2T (−5,94%) es el peor trimestre desde la pandemia. El BCB estima −3,2% acumulado al 3T, que el INE publica a fin de enero.',
    gas: 'El declive del gas es estructural: reservas probadas de 2,30 TCF y Bolivia ya exporta más soya que gas.',
    salario_minimo: 'El 20% de enero repuso la inflación de 2025 (20,4%), pero desde entonces los precios subieron 7,2%. Las mesas para 2027 empiezan en enero, con pedidos sindicales de hasta 60%.',
    fiscal: 'El cierre de 2026 dependerá de los subsidios. El PGE 2027, en vigor desde el 1-ene por fuerza de ley, apunta a −6,7%.',
    deuda_externa: 'Manejable y mayormente multilateral (USD 14.587 M a octubre). Subirá con los créditos aprobados en diciembre; el riesgo está en la deuda interna con el BCB.',
    exportaciones: 'El auge depende del oro: un giro del precio lo revierte rápido.',
    balanza_saldo: 'Superávit en 12 de los últimos 13 meses (sólo julio en rojo); las importaciones contenidas también reflejan la recesión.',
    cuenta_corriente: 'El giro a superávit en 2026 es por el ajuste de importaciones más que por un cambio estructural.',
    pobreza: 'La inflación de 2025 revirtió una década de reducción de pobreza.',
    deuda_publica: 'La deuda que preocupa es la interna con el BCB: el FMI ve la total cerca de 100% del PIB en 2026.',
    desempleo: 'El desempleo abierto es bajo porque la informalidad absorbe el ajuste; no refleja la recesión.',
  },
};

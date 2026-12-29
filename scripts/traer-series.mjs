// Trae a src/data/series.ts las observaciones que la ingesta guardó en la BDR.
//
//   node scripts/traer-series.mjs [URL de la API]
//
// Correr SIEMPRE antes de regenerar db/seed.sql: al cambiar el seed, la API borra
// y recarga la base, y el dólar paralelo (P2P) no se puede volver a descargar.
// Une por fecha (ante diferencias vale el dato de la BDR) y no borra puntos.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const API = (process.argv[2] ?? 'https://backtablerobol-production.up.railway.app').replace(/\/$/, '');
const ARCHIVO = fileURLToPath(new URL('../src/data/series.ts', import.meta.url));
const INDICADORES = ['usdbob_oficial', 'usdbob_paralelo', 'brecha', 'embi', 'ipc', 'ipc_mensual', 'balanza_saldo'];

const leer = async (ruta) => {
  const r = await fetch(`${API}/api/${ruta}`);
  if (!r.ok) throw new Error(`${ruta}: HTTP ${r.status}`);
  return r.json();
};

const [indicadores, externo] = await Promise.all([leer('indicadores'), leer('externo')]);
const series = Object.fromEntries(indicadores.filter((k) => INDICADORES.includes(k.id)).map((k) => [k.id, k.history]));
// Los precios del día en curso son de una rueda abierta: se guardan solo cierres.
const hoy = new Date().toISOString().slice(0, 10);
for (const c of externo.commodities) series[c.id] = c.history.filter((p) => p.f < hoy);

let texto = readFileSync(ARCHIVO, 'utf8');
for (const [id, nueva] of Object.entries(series)) {
  const linea = new RegExp(`^  '${id}': \\[(.*)\\],$`, 'm');
  const m = texto.match(linea);
  if (!m || !nueva?.length) throw new Error(`${id}: sin serie en el archivo o en la API`);
  const antes = [...m[1].matchAll(/\{f:'([\d-]+)',v:(-?[\d.]+)\}/g)].map((x) => [x[1], Number(x[2])]);
  const union = new Map(antes);
  let cambiados = 0;
  for (const { f, v } of nueva) {
    if (union.has(f) && union.get(f) !== v) cambiados++;
    union.set(f, v);
  }
  const orden = [...union].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  texto = texto.replace(linea, `  '${id}': [${orden.map(([f, v]) => `{f:'${f}',v:${v}}`).join(',')}],`);
  console.log(`${id}: ${antes.length} → ${orden.length} puntos · ${cambiados} revisados · último ${orden.at(-1).join(' = ')}`);
}
writeFileSync(ARCHIVO, texto);

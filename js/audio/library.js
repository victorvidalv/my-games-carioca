// Las grabaciones viven en su propia caché, aparte de la del juego: se descargan una sola vez y sirven
// para todas las versiones. Lo guardado se reconoce por su huella (`v`), así un tema cambiado se renueva solo.
import { ROAD, THEMES, getTheme } from './songs.js';

const CACHE = 'musica-carioca'; // sin el prefijo de las versiones: el service worker no la borra
const urlOf = ({ id, v }) => `music/${id}.m4a?v=${v}`;
const store = () => globalThis.caches?.open(CACHE).catch(() => null);

let trouble = null; // qué detuvo la descarga: 'red' o 'espacio'
let watcher = () => {};
/** Avisa a `fn`, ahora y con cada cambio, cuánta música está guardada: { done, total, trouble }, en bytes. */
export function watchSongs(fn) { watcher = fn; return tell(); }
async function tell() {
  const have = new Set(await savedSongs());
  const weigh = (list) => list.reduce((sum, t) => sum + t.bytes, 0);
  watcher({ done: weigh(THEMES.filter((t) => have.has(t.id))), total: weigh(THEMES), trouble });
}

const PATIENCE = 120000; // una canción que no llega en este tiempo se pide de nuevo después
async function stampOf(data) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return [...hash.slice(0, 5)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function bytesOf(theme) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), PATIENCE);
  try {
    const res = await fetch(urlOf(theme), { cache: 'no-store', signal: stop.signal });
    if (!res.ok) throw new Error(`${theme.id}: ${res.status}`);
    return await res.arrayBuffer();
  } finally { clearTimeout(timer); }
}

async function download(theme) {
  const data = await bytesOf(theme);
  if (globalThis.crypto?.subtle && await stampOf(data) !== theme.v) throw new Error(`${theme.id}: incompleto`);
  try {
    await (await store())?.put(urlOf(theme), new Response(data, { headers: { 'Content-Type': 'audio/mp4' } }));
    trouble = null;
  } catch { trouble = 'espacio'; /* igual se puede escuchar */ }
  tell();
  return data;
}

const coming = new Map(); // descargas en curso: nadie pide dos veces lo mismo
/** Los bytes de un tema: de lo guardado o, si falta, de la red. */
export async function songData(theme) {
  const saved = await (await store())?.match(urlOf(theme));
  if (saved) return saved.arrayBuffer();
  if (!coming.has(theme)) coming.set(theme, download(theme).finally(() => coming.delete(theme)));
  return (await coming.get(theme)).slice(0); // una copia: al decodificar, el original se vacía
}

export async function savedSongs() {
  const keys = await (await store())?.keys() ?? [], urls = new Set(keys.map((r) => new URL(r.url).pathname.split('/').pop() + new URL(r.url).search));
  return THEMES.filter((t) => urls.has(urlOf(t).slice('music/'.length))).map((t) => t.id);
}

let working = false;
const AGAIN = 30000;
let again = null;
/** Guarda de a uno los temas que falten, en el orden en que se van abriendo, y bota los que ya no se usan. Si se corta, sigue sola en un rato; si no hay espacio, espera a que la llamen. */
export async function keepSongs() {
  if (working) return;
  working = true;
  clearTimeout(again);
  trouble = null;
  try {
    const cache = await store();
    if (!cache) return;
    const wanted = new Set(THEMES.map((t) => new URL(urlOf(t), location.href).href));
    for (const r of await cache.keys()) if (!wanted.has(r.url)) await cache.delete(r);
    const saved = new Set(await savedSongs());
    let missing = false;
    for (const t of ROAD.map(getTheme)) if (!saved.has(t.id) && trouble !== 'espacio') await songData(t).catch(() => { missing = true; });
    if (missing) trouble ??= 'red';
  } catch { trouble = 'red'; } finally { working = false; }
  tell();
  if (trouble === 'red') again = setTimeout(keepSongs, AGAIN);
}

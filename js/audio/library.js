// Las grabaciones viven en su propia caché, aparte de la del juego: se descargan una sola vez y sirven
// para todas las versiones. Lo guardado se reconoce por su huella (`v`), así un tema cambiado se renueva solo.
import { THEMES } from './songs.js';

const CACHE = 'musica-carioca'; // sin el prefijo de las versiones: el service worker no la borra
const urlOf = ({ id, v }) => `music/${id}.m4a?v=${v}`;
const store = () => globalThis.caches?.open(CACHE).catch(() => null);

async function stampOf(data) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return [...hash.slice(0, 5)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function download(theme) {
  const res = await fetch(urlOf(theme), { cache: 'no-store' });
  if (!res.ok) throw new Error(`${theme.id}: ${res.status}`);
  const data = await res.arrayBuffer();
  if (globalThis.crypto?.subtle && await stampOf(data) !== theme.v) throw new Error(`${theme.id}: incompleto`);
  try { await (await store())?.put(urlOf(theme), new Response(data, { headers: { 'Content-Type': 'audio/mp4' } })); } catch { /* sin espacio: igual se puede escuchar */ }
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
/** Guarda de a uno los temas que falten y bota los que ya no se usan. Si alguno falla o se corta la red, vuelve a intentarlo en un rato. */
export async function keepSongs() {
  if (working) return;
  working = true;
  clearTimeout(again);
  let missing = false;
  try {
    const cache = await store();
    if (!cache) return;
    const wanted = new Set(THEMES.map((t) => new URL(urlOf(t), location.href).href));
    for (const r of await cache.keys()) if (!wanted.has(r.url)) await cache.delete(r);
    const saved = new Set(await savedSongs());
    for (const t of THEMES) if (!saved.has(t.id)) await songData(t).catch(() => { missing = true; });
  } catch { missing = true; } finally { working = false; }
  if (missing) again = setTimeout(keepSongs, AGAIN);
}

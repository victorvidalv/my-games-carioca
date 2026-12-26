// Cuánto está guardado para jugar sin conexión: el juego, que lo guarda el service worker (sw.js), y las canciones,
// que van aparte (audio/library.js). Aquí se junta y se pone en palabras; la barra es ui/install-bar.js.
import { watchSongs } from '../audio/library.js';

const MB = 1e6;
const SMALL = MB; // una actualización de menos que esto pasa sin barra

/**
 * Lo que muestra el inicio, o null si no hay nada que mostrar.
 * game y songs: { done, total, trouble } en bytes. update: igual que game, de la versión nueva que está bajando.
 */
export function installStatus({ game, songs, update }, online = true) {
  if (!game || !songs) return null;
  if (update && (!online || update.trouble === 'red' || update.total - update.done < SMALL)) update = null; // lo instalado sirve: se intenta después, sin avisar
  const now = update ?? game;
  const done = now.done + songs.done, total = now.total + songs.total, left = total - done;
  if (left <= 0) return { ready: true, percent: 100, retry: false, title: 'Listo sin conexión', note: '' };
  const gameReady = now.done >= now.total;
  const trouble = now.trouble ?? (gameReady ? songs.trouble : null);
  const status = { ready: false, percent: Math.min(99, Math.floor(100 * done / total)), retry: false };
  const playable = game.done >= game.total ? 'Ya puedes jugar sin conexión' : 'Puedes jugar mientras tanto';
  const missing = `Faltan ${Math.max(1, Math.round(left / MB))} MB`;
  if (trouble === 'espacio') return { ...status, retry: true, title: 'No queda espacio para guardar', note: `${missing}. Libera espacio y toca Reintentar` };
  if (!online) return { ...status, title: 'En pausa: no hay internet', note: `${missing}. Sigue sola al volver la conexión` };
  if (trouble) return { ...status, retry: true, title: 'La descarga se detuvo', note: `${missing}. Lo bajado no se pierde` };
  return { ...status, title: update ? 'Bajando la versión nueva' : gameReady ? 'Bajando la música' : 'Bajando el juego', note: playable };
}

const state = { game: null, songs: null, update: null };
const listeners = new Set();
let again = () => {};
export const currentInstall = () => installStatus(state, navigator.onLine);
export const onInstall = (fn) => listeners.add(fn);
/** Seguir ahora con lo que se detuvo. */
export function retryInstall() {
  for (const part of Object.values(state)) if (part) part.trouble = null;
  again();
  changed();
}
const changed = () => { for (const fn of listeners) fn(); };

/** El juego ya está guardado entero. */
export const gameSaved = () => !!state.game && state.game.done >= state.game.total;

const ASK = 8000;
/** saved: se llama una vez, cuando el juego queda completo. */
export function followInstall({ retry, saved }) {
  if (!('serviceWorker' in navigator) || !globalThis.caches) return;
  const sw = navigator.serviceWorker;
  // Se pregunta cómo va hasta que no falte nada. Preguntar también retoma: si el iPad cortó la descarga, sigue donde iba.
  const ask = () => sw.getRegistration().then((reg) => (reg?.active ?? reg?.installing)?.postMessage('avance')).catch(() => {});
  const asking = setInterval(() => { if (state.game?.trouble !== 'espacio') ask(); }, ASK);
  let whole = false;
  again = () => { ask(); retry(); };
  sw.addEventListener('message', ({ data }) => {
    if (!data?.avance) return;
    const { update, ...part } = data.avance, before = update ? state.update : state.game;
    if (before && part.done <= before.done) part.trouble ??= before.trouble; // un reintento que aún no avanza no borra el aviso
    if (update) state.update = part; else state.game = part;
    if (gameSaved() && !whole) { whole = true; clearInterval(asking); saved(); }
    changed();
  });
  sw.ready.then(ask);
  watchSongs((songs) => { state.songs = songs; changed(); }).catch(() => {}); // sin permiso para guardar: no hay barra
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !whole) ask(); });
  addEventListener('online', () => { if (!whole) ask(); changed(); });
  addEventListener('offline', changed);
}

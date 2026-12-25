// Qué falta para jugar sin conexión: el juego, que guarda el service worker, y las canciones, que van aparte (audio/library.js).
import { savedSongs } from '../audio/library.js';
import { THEMES } from '../audio/songs.js';

const EVERY = 2000;

/** Lo que se le dice a la persona. game: el juego está guardado. songs: cuántas canciones de total. */
export function offlineText({ game, songs, total }, online = true) {
  const left = total - songs;
  if (game && left <= 0) return 'Listo sin conexión';
  if (online) return game ? `Guardando música: ${songs} de ${total}` : 'Guardando el juego…';
  return game ? `${left === 1 ? 'Falta 1 canción' : `Faltan ${left} canciones`} por guardar` : 'Falta guardar el juego';
}

/** Escribe en `el` cómo va y lo mantiene al día hasta que todo esté guardado o se salga del inicio. */
export async function showOffline(el) {
  if (!('serviceWorker' in navigator) || !globalThis.caches) return;
  for (;;) {
    let state;
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      state = { game: !!reg?.active, songs: (await savedSongs()).length, total: THEMES.length };
    } catch { return; /* sin permiso para guardar */ }
    if (!el.isConnected) return;
    el.textContent = ` · ${offlineText(state, navigator.onLine)}`;
    if (state.game && state.songs >= state.total) return;
    await new Promise((r) => setTimeout(r, EVERY));
  }
}

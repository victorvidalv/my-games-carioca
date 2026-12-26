// Módulo de la sala del multijugador. Se cuelga del servicio (app.js) y no usa nada de los otros módulos.
import { Hall } from './hall.js';
import { attachSocket } from './socket.js';
import { fileStore } from './store.js';
import { talking } from './talk/index.js';

const realClock = { now: () => Date.now(), after: (ms, fn) => { const t = setTimeout(fn, ms); return () => clearTimeout(t); } };

/** server, entry: los del servicio. dir: la carpeta que se respalda. rest: para pruebas (times, rng). */
export function openRooms({ server, entry, dir, clock = realClock, ...rest }) {
  return attachSocket({ server, entry, open: (send) => new Hall({ clock, send, store: fileStore(dir, 'sala'), talk: talking(fileStore(dir, 'frases')), ...rest }) });
}

// Módulo de la sala del multijugador. Se cuelga de un servidor http que ya existe y no usa nada de los otros módulos.
import { isCode } from '../../js/multi/protocol.js';
import { Gate } from './gate.js';
import { Hall } from './hall.js';
import { attachSocket } from './socket.js';
import { fileStore } from './store.js';

const realClock = { now: () => Date.now(), after: (ms, fn) => { const t = setTimeout(fn, ms); return () => clearTimeout(t); } };

/**
 * code: el de la sala, seis cifras; sin él queda cerrada y devuelve null. dir: la carpeta que se respalda.
 * allows(origin): ¿puede llamar esa página? from(req): de dónde llama. rest: para pruebas (times, rng, clock).
 */
export function openRooms({ server, code, dir, allows, from, clock = realClock, ...rest }) {
  if (!isCode(code)) return null;
  const gate = new Gate({ code, clock, store: fileStore(dir, 'equipos') });
  return attachSocket({ server, gate, allows, from, open: (send) => new Hall({ clock, send, store: fileStore(dir, 'sala'), ...rest }) });
}

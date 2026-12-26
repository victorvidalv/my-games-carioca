// La entrada a la sala: un solo código, corto, para toda la casa. Como es corto se podría adivinar probando, así que los intentos se cuentan por
// dirección y entre todas. Un equipo que ya entró bien queda anotado y no pasa por esos topes: si alguien los agota, la familia sigue jugando.
import { createHash, timingSafeEqual } from 'node:crypto';
import { isCode } from '../../js/multi/protocol.js';
import { Limit } from '../limits.js';

const MIN = 60 * 1000, DAY = 24 * 60 * MIN;
export const TRIES = { quick: [8, 15 * MIN], daily: [25, DAY], all: [150, DAY] }; // por dirección en un rato y en un día, y entre todas en un día
const MOST = 40; // equipos anotados

const sha = (text) => createHash('sha256').update(text).digest();

export class Gate {
  /** code: el de la sala. store: { load() → [huellas] o null, save([huellas]) }. */
  constructor({ code, clock, store }) {
    this.code = code;
    this.store = store;
    this.known = store.load() ?? [];
    this.limits = Object.fromEntries(Object.entries(TRIES).map(([key, [max, ms]]) => [key, new Limit(max, ms, () => clock.now())]));
  }

  /** ¿Puede entrar? null, o por qué no: 'code' (no es ése) o 'tries' (van demasiados intentos). id: el secreto que inventó ese equipo. */
  check(id, code, from) {
    const right = isCode(code) && timingSafeEqual(sha(code), sha(this.code));
    const mark = sha(`${id}:${this.code}`).toString('base64url'); // al cambiar el código, todos vuelven a pasar por los topes
    if (right && this.known.includes(mark)) return null;
    if (!this.limits.quick.take(from) || !this.limits.daily.take(from) || !this.limits.all.take('')) return 'tries';
    if (!right) return 'code';
    this.known = [...this.known, mark].slice(-MOST);
    this.store.save(this.known);
    return null;
  }
}

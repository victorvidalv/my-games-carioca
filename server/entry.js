// La entrada, igual para todos los módulos: de un código a quién es, con un límite de intentos.
import { Limit } from './limits.js';

const MINUTE = 60 * 1000;

export class Entry {
  /** origins: desde qué páginas se puede llamar. */
  constructor({ players, origins, clock }) {
    Object.assign(this, { players, origins });
    this.wrong = new Limit(20, 15 * MINUTE, clock); // códigos que no existen, por dirección
    this.asks = new Limit(60, MINUTE, clock); // pedidos, por persona
  }
  /** Quien tiene ese código: { id, name }, o { stop }: 401 si no existe y 429 si van demasiados. */
  open(code, from) {
    const player = /^[\w-]{16,64}$/.test(code ?? '') ? this.players.find(code) : null;
    if (player) return this.asks.take(player.id) ? player : { stop: 429 };
    return { stop: this.wrong.take(from) ? 401 : 429 };
  }
  /** Desde dónde llama. La última dirección la pone el proxy; las otras las puede inventar cualquiera. */
  static from(req) { return req.headers['x-forwarded-for']?.split(',').at(-1).trim() || req.socket.remoteAddress; }
  allows(origin) { return this.origins.includes(origin); }
}

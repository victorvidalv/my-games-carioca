// El código de sala, uno solo para la familia, igual para todos los módulos. Lleva límite de intentos, porque es corto.
import { createHash, timingSafeEqual } from 'node:crypto';
import { Limit } from './limits.js';

const MINUTE = 60 * 1000;
const print = (text) => createHash('sha256').update(text).digest();

export class Entry {
  /** code: el que abre; sin él no entra nadie. origins: desde qué páginas se puede llamar. */
  constructor({ code, origins, clock }) {
    Object.assign(this, { code: code ? print(code) : null, origins });
    this.wrong = new Limit(20, 15 * MINUTE, clock); // códigos malos, por dirección
    this.wrongs = new Limit(100, 60 * MINUTE, clock); // y entre todas, por si alguien prueba desde muchas
    this.known = new Set(); // direcciones que ya entraron bien: el límite de todas no las deja afuera
  }
  /** ¿Entra? {}, o { stop }: 401 si el código es otro, 429 si van demasiados y 503 si el servicio no tiene código. Pasado el límite tampoco entra el bueno: si no, se podría seguir probando. */
  open(code, from) {
    if (!this.code) return { stop: 503 };
    if (this.wrong.full(from) || (this.wrongs.full('') && !this.known.has(from))) return { stop: 429 };
    if (typeof code !== 'string' || !timingSafeEqual(print(code), this.code)) {
      this.wrong.take(from);
      this.wrongs.take('');
      return { stop: 401 };
    }
    this.known.add(from);
    return {};
  }
  /** Desde dónde llama. La última dirección la pone el proxy; las otras las puede inventar cualquiera. */
  static from(req) { return req.headers['x-forwarded-for']?.split(',').at(-1).trim() || req.socket.remoteAddress; }
  allows(origin) { return this.origins.includes(origin); }
}

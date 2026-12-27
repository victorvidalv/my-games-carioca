// La sala: hay una sola, y nace con quien entra primero. Aquí se decide quién se sienta, se guarda y se bota si quedó olvidada. Tampoco sabe de red.
import { randomInt } from 'node:crypto';
import { cleanWho } from '../../js/modes/online/protocol.js';
import { FIRST } from '../../js/modes/online/cast.js';
import { Room } from './room.js';

const MIN = 60000;
export const LIMITS = { game: 7 * 24 * 60 * MIN, sweep: 60 * MIN }; // cuánto espera una partida en pausa, y cada cuánto se revisa

/** Dos CPU distintas al azar, para partir, entre las que todos tienen abiertas. Después las elige el juego de quien abrió la sala, que sabe cuáles tiene. */
const someone = () => { const i = randomInt(FIRST.length); return { rival: FIRST[i], second: FIRST[(i + 1 + randomInt(FIRST.length - 1)) % FIRST.length] }; };
const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names.at(-1)}` : names[0]);

export class Hall {
  /** store: { load() → los datos de la sala o null, save(datos o null) }. */
  constructor({ clock, send, store, limits = LIMITS, ...rest }) {
    Object.assign(this, { clock, store, limits, open: (data) => { const room = new Room(data, { clock, send, changed: () => this.#touch(room), ...rest }); return room; } });
    this.room = null;
    const saved = store.load();
    if (saved) try { this.room = this.open(saved); } catch (e) { console.error('Sala ilegible, se descarta:', e.message); }
    this.#sweep();
  }

  /** La sala, si esa persona tiene puesto en ella. */
  of(id) { return this.room?.has(id) ? this.room : null; }

  /**
   * Se sienta, o vuelve a su puesto. can: lo que sabe hacer su juego (protocol.js). fresh: si hay una partida en pausa de otras personas, la borra y parte de nuevo.
   * Devuelve { room } o { no: por qué no se pudo }; paused dice que con fresh sí se podría.
   */
  enter(id, who, fresh = false, can = []) {
    const { room } = this, mine = room && room.seatOf(id) >= 0;
    if (room?.playing && !mine) {
      const names = room.seats.filter((x) => !x.left).map((x) => x.shown);
      if (!room.empty) return { no: `${list(names)} ${names.length > 1 ? 'están' : 'está'} jugando. Podrás entrar cuando termine la partida.` };
      if (!fresh) return { no: `Hay una partida en pausa de ${list(names)}.`, paused: true };
      this.#drop();
    }
    if (!this.room) this.room = this.open({ ...Room.fresh(id, someone()), at: this.clock.now() });
    const no = this.room.join(id, cleanWho(who), can);
    return no ? { no } : { room: this.room };
  }

  leave(id) { this.of(id)?.leave(id); }

  #drop() {
    this.room.close();
    this.room = null;
    this.#later();
  }

  /** Algo cambió en la sala. Sin nadie, se cierra. */
  #touch(room) {
    if (room !== this.room) return;
    if (room.deserted) return this.#drop();
    room.data.at = this.clock.now();
    this.#later();
  }
  /** Se guarda en un momento, todo junto. */
  #later() { this.saving ??= this.clock.after(500, () => this.flush()); }
  flush() {
    this.saving?.();
    this.saving = null;
    this.store.save(this.room?.data ?? null);
  }

  #sweep() {
    if (this.room?.empty && this.clock.now() - (this.room.data.at ?? 0) > this.limits.game) this.#drop();
    this.sweeping = this.clock.after(this.limits.sweep, () => this.#sweep());
  }

  close() { this.sweeping?.(); this.room?.close(); this.flush(); }
}

// Todas las salas: abrir una, entrar con su número, guardarlas y botar las viejas. Tampoco sabe de red.
import { randomInt } from 'node:crypto';
import { cleanWho, isNumber } from '../../js/multi/protocol.js';
import { RIVALS } from '../../js/multi/cast.js';
import { Room } from './room.js';

const MIN = 60000, DAY = 24 * 60 * MIN;
export const LIMITS = { rooms: 50, tries: 12, window: 10 * MIN, lobby: 30 * MIN, game: 7 * DAY, sweep: 5 * MIN };

export class Rooms {
  /** store: { load() → [data], save([data]) }. */
  constructor({ clock, send, store, limits = LIMITS, ...rest }) {
    Object.assign(this, { clock, store, limits, open: (data) => new Room(data, { clock, send, changed: () => this.#touch(data), ...rest }) });
    this.rooms = new Map();
    this.wrong = new Map(); // persona → cuándo marcó números que no existen
    for (const data of store.load()) {
      try { this.rooms.set(data.number, this.open(data)); } catch (e) { console.error('Sala ilegible, se descarta', e.message); }
    }
    this.#sweep();
  }

  /** La sala en que tiene puesto. Una persona está en una sola. */
  of(id) { return [...this.rooms.values()].find((r) => r.has(id)) ?? null; }

  /** Devuelven { room } o { no: por qué no se pudo }. */
  create(id, who) {
    if (this.rooms.size >= this.limits.rooms) return { no: 'Hay demasiadas salas abiertas. Prueba más tarde.' };
    this.leave(id);
    let number;
    do number = String(randomInt(1000, 10000)); while (this.rooms.has(number));
    const data = { ...Room.fresh(number, id, { rival: RIVALS[randomInt(RIVALS.length)] }), at: this.clock.now() }, room = this.open(data);
    this.rooms.set(number, room);
    room.join(id, cleanWho(who));
    return { room };
  }

  join(id, number, who) {
    const now = this.clock.now(), tries = (this.wrong.get(id) ?? []).filter((t) => now - t < this.limits.window);
    if (tries.length >= this.limits.tries) return { no: 'Muchos números equivocados. Espera unos minutos.' };
    const room = isNumber(number) ? this.rooms.get(number) : null;
    if (!room) { this.wrong.set(id, [...tries, now]); return { no: 'No hay una sala con ese número.' }; }
    this.wrong.delete(id);
    if (this.of(id) !== room) {
      const no = room.join(id, cleanWho(who));
      if (no) return { no };
      for (const other of this.rooms.values()) if (other !== room && other.has(id)) this.#quit(other, id);
    }
    return { room };
  }

  leave(id) { const room = this.of(id); if (room) this.#quit(room, id); }

  #quit(room, id) {
    room.leave(id);
    if (room.deserted) this.#drop(room);
  }

  #drop(room) {
    room.close();
    this.rooms.delete(room.data.number);
    this.#touch();
  }

  /** Algo cambió: se guarda en un momento, todo junto. */
  #touch(data) {
    if (data) data.at = this.clock.now();
    this.saving ??= this.clock.after(500, () => this.flush());
  }
  flush() {
    this.saving?.();
    this.saving = null;
    this.store.save([...this.rooms.values()].map((r) => r.data));
  }

  /** Las que nadie usa se botan: pronto si no llegaron a jugar, y a la semana si dejaron una partida a medias. */
  #sweep() {
    const now = this.clock.now();
    for (const room of [...this.rooms.values()]) if (room.empty && now - (room.data.at ?? 0) > (room.playing ? this.limits.game : this.limits.lobby)) this.#drop(room);
    for (const [id, tries] of this.wrong) if (tries.every((t) => now - t >= this.limits.window)) this.wrong.delete(id);
    this.sweeping = this.clock.after(this.limits.sweep, () => this.#sweep());
  }

  close() { this.sweeping?.(); for (const r of this.rooms.values()) r.close(); this.flush(); }
}

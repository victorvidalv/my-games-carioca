// La sala de verdad (server/rooms) en memoria, con el reloj en la mano, para las pruebas.
import assert from 'node:assert/strict';
import { Hall } from '../server/rooms/hall.js';
import { Game } from '../js/engine/game.js';
import { Cpu } from '../js/ai/cpu.js';
import { createRng } from '../js/engine/rng.js';
import { FakeClock } from './reloj-falso.js';

/** La sala sin red, con personas que sólo conocen los mensajes que les llegan. */
export function table(seed = 1, saved = null) {
  const clock = new FakeClock(), inbox = {}, disk = { room: saved }, rng = createRng(seed);
  const store = { load: () => structuredClone(disk.room), save: (x) => { disk.room = JSON.parse(JSON.stringify(x)); } };
  const hall = new Hall({ clock, store, rng, send: (id, m) => (inbox[id] ??= []).push(JSON.parse(JSON.stringify(m))) });
  const last = (id, t) => inbox[id]?.findLast((m) => m.t === t);
  /** can: lo que sabe hacer su juego; sin nada, uno anterior a la 1.65. */
  const person = (id, name, { avatar = 'risa', can = [] } = {}) => ({
    id, who: { name, avatar }, brain: new Cpu('normal', rng),
    get room() { return last(id, 'room')?.room; }, get play() { return last(id, 'play'); }, get s() { return this.play?.state; },
    get server() { return hall.of(id); },
    enter(fresh) { const r = hall.enter(id, this.who, fresh, can); r.room?.enter(id); return r.no ?? null; },
    /** Juega si le toca, sabiendo sólo lo que recibió. */
    turn() {
      const s = this.s, r = this.server;
      if (!r?.isHere(id) || !s) return false;
      if (s.phase === 'roundEnd') { if (!this.room.seats[0].ready) { r.nextRound(id); return true; } return false; }
      if (s.turn !== 0 || s.phase === 'gameEnd') return false;
      assert.equal(r.act(id, this.brain.next(Game.restore(structuredClone(s)).view(0))), null);
      return true;
    },
  });
  return { clock, hall, inbox, disk, person };
}

/** Deja pasar el tiempo hasta que la partida termine; cada persona juega apenas puede. */
export function finish({ clock }, people, room, ms = 4 * 3600e3) {
  const end = clock.now() + ms;
  while (room.playing && clock.now() < end) if (!people.some((p) => p.turn())) clock.run(500);
  assert.equal(room.playing, false, 'la partida no terminó');
}

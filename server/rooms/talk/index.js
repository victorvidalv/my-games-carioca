// Lo que comentan las CPU de la mesa, sean una o dos. Corre aquí para que todas las personas vean el mismo globo al mismo tiempo, y nunca dos a la vez.
// El motor es el del juego (js/talk). La sala le avisa lo que pasa y él contesta con mensajes 'say'; si no existiera, la partida sería igual.
import { MODERN, ONLINE } from '../../../js/engine/names.js';
import { tallyIn } from '../../../js/modes/online/protocol.js';
import { seatFrom } from '../../../js/engine/seat.js';
import { Dialogue } from '../../../js/talk/dialogue.js';
import { SCENES, TEAM_SCENES } from './scenes.js';
import { TeamChronicle } from '../../../js/pairs/talk.js';
import { cast } from './voices.js';

const LUISA = { round: 3500, down: 2200, point: 2700 }; // cuánto habla Luisa en cada equipo: se la deja terminar
const CLOSE = 500; // entre la última jugada y el resumen de la ronda
const SLOW = 30000;

/** store: { load() → frases ya oídas o null, save(frases) }. Devuelve lo que pide Room: la sala → su conversación. */
export const talking = (store) => (room) => new Talk(room, store);

export class Talk {
  constructor(room, store) {
    Object.assign(this, { room, store, waits: new Set(), gone: new Set(), game: null });
  }

  /** La conversación de esta partida, o null si no hay ninguna CPU a la que oír. */
  #of() {
    const { room } = this;
    if (this.game === room.data.play) return this.dialogue;
    this.stop();
    const people = room.s.players.flatMap((p, i) => (p.cpu ? [] : [i]));
    this.game = room.data.play;
    this.gone.clear();
    this.dialogue = people.length < room.s.players.length
      ? new Dialogue({ rng: room.rng, used: this.store.load() ?? [], onUse: (used) => this.store.save(used), ...(room.data.teams ? { scenes: TEAM_SCENES, memory: new TeamChronicle(people) } : { scenes: SCENES }), base: {}, voices: { [ONLINE]: { cast } }, people, cast: ONLINE }) : null;
    return this.dialogue;
  }

  // ── Lo que avisa la sala ────────────────────────────────────────────────

  /** Se repartió una ronda. */
  dealt() {
    if (!this.#of()) return;
    this.#clear();
    this.#tell({ type: 'deal' });
    this.#luisa(LUISA.round);
    this.#after(this.room.times.intro, () => { this.#tell({ type: 'start', rematch: this.room.data.play > 1 }); this.#turn(); });
  }

  /** Jugó el puesto i. giver: quién había jugado antes: si toma del pozo, esa carta la botó él. */
  moved(i, events, giver) {
    if (!this.#of()) return;
    const { s } = this.room, e = events[0], over = s.phase === 'roundEnd' || s.phase === 'gameEnd';
    if (e.type === 'dealt') return;
    this.slow?.();
    if (e.type === 'laidDown' && !over && s.downTurn.filter((x) => x !== null).length === 1) this.#luisa(LUISA.down);
    this.#tell({ ...e, player: i, giver, owner: s.melds.find((m) => m.id === e.meld)?.owner, reshuffled: events.some((x) => x.type === 'reshuffled'), over });
    if (s.phase === 'gameEnd') return this.stop();
    if (over) this.#after(CLOSE, () => { if (tallyIn(s) === MODERN && s.result?.winner != null) this.#luisa(LUISA.point); this.#tell({ type: 'roundEnd' }); });
    else if (e.type === 'discarded') this.#turn();
    else this.#wonder();
  }

  /** Alguien pudo irse o volver. */
  looked() {
    if (!this.room.playing || this.room.empty || !this.#of()) return;
    this.room.seats.forEach((x) => {
      const i = this.room.playerOf(x.id);
      if (this.room.piloted(i) === this.gone.has(i)) return;
      const left = !this.gone.delete(i);
      if (left) this.gone.add(i);
      this.#tell({ type: left ? 'left' : 'returned', player: i });
    });
  }

  stop() { this.#clear(); this.next?.(); this.next = null; this.dialogue = null; this.game = null; }

  // ── Hacia la mesa ───────────────────────────────────────────────────────

  get #now() { return this.room.clock.now(); }
  #turn() { this.#tell({ type: 'turn', player: this.room.s.turn }); this.#wonder(); }
  /** Si la persona a la que le toca se queda pensando. */
  #wonder() {
    const { turn } = this.room.s;
    this.slow?.();
    if (!this.room.s.players[turn].cpu) this.slow = this.#after(SLOW, () => { if (!this.room.piloted(turn)) this.#tell({ type: 'slow', player: turn }); });
  }
  #luisa(ms) { this.#tell({ type: 'luisa', until: this.#now + ms }); }
  #tell(event) { this.#say(this.dialogue.on(event, this.room.s, this.#now)); }

  #say(lines) {
    const { room } = this, n = room.s.players.length;
    for (const x of lines) room.seats.forEach(({ id }) => { if (room.isHere(id)) room.send(id, { t: 'say', seat: seatFrom(room.playerOf(id), n)(x.seat), text: x.text, ms: x.to - x.at, acts: x.acts }); });
    this.next?.();
    const at = this.dialogue.nextAt;
    this.next = at === null ? null : room.clock.after(Math.max(0, at - this.#now), () => { this.next = null; this.#say(this.dialogue.tick(this.#now)); });
  }

  /** Algo para después, mientras no se reparta de nuevo. Devuelve cómo cancelarlo. */
  #after(ms, fn) {
    const cancel = this.room.clock.after(ms, () => { this.waits.delete(stop); fn(); }), stop = () => { cancel(); this.waits.delete(stop); };
    this.waits.add(stop);
    return stop;
  }
  #clear() { for (const stop of [...this.waits]) stop(); }
}

// La memoria de una mesa de Parejas: la de los equipos (js/pairs/talk.js) y, además, lo que se comenta entre dos que juegan juntos.
import { TeamChronicle } from '../../../pairs/talk.js';
import { mateOf, mates, sidesOf } from '../../../pairs/teams.js';
import { TESSA_ID } from '../../../tessa/index.js';
import { Hand } from './hand.js';

/** Quién va ganando tras esas rondas: un puesto del equipo, o undefined si van iguales. */
const ahead = (s, upTo) => { const [first, second] = sidesOf(s, upTo); return upTo > 0 && second.place > 1 ? first.players[0] : undefined; };
/** Cuántas rondas seguidas viene cerrando el equipo que cerró la última. */
function run(scores) {
  let n = 0;
  const side = (row) => (row.indexOf(0) < 0 ? null : row.indexOf(0) % 2);
  while (scores.length > n && side(scores.at(-1)) !== null && side(scores.at(-1 - n)) === side(scores.at(-1))) n++;
  return n;
}

/**
 * Sabe además: partner, quién es la pareja de quien habla; toPal, si le contesta a ella; ourDown y theirDown, si los dos de su equipo o los dos del otro ya se bajaron;
 * ourRun, cuántas rondas seguidas lleva cerrando su equipo; turned, si acaba de pasar adelante; level, si los equipos van iguales; stuckPal, si quien quedó con más puntos es su pareja.
 * En cada turno, qué vuelta es (lap) y si nadie se ha bajado (open); al abrir una ronda, si va a mitad de camino (half).
 * También oye lo que la persona le contesta a su pareja: { type: 'waited' } si le pidió esperar.
 */
export class PairsChronicle extends TeamChronicle {
  #hand = new Hand();
  on(e, s) {
    if (e.type === 'waited') return { on: 'waited', crowd: true, down: s.downTurn.map((x) => x !== null), seats: { actor: this.people[0] } };
    const f = super.on(e, s), n = s.scores.length;
    if (f && n && (e.type === 'start' || e.type === 'roundEnd')) Object.assign(f, { run: run(s.scores), closer: s.scores.at(-1).indexOf(0) });
    if (f?.on === 'turn') Object.assign(f, { lap: Math.floor(s.turnCount / s.players.length) + 1, open: !f.down.some(Boolean) });
    if (f?.on === 'start') f.half = f.round === s.rounds.length / 2 + 1;
    if (f?.on === 'start' && n) {
      const now = ahead(s, n), before = ahead(s, n - 1);
      Object.assign(f, { level: now === undefined, turned: now !== undefined && before !== undefined && !mates(now, before) ? now : undefined });
    }
    // Lo de su mano, si la pareja es Tessa: nadie más lo comenta (tessa.js).
    const [you] = this.people, mate = mateOf(you);
    if (f && s.players[mate]?.character === TESSA_ID) f.tessa = this.#hand.facts(e, s, mate, you);
    return f;
  }
  seenBy(seat, f, you = this.people[0], asker = null) {
    const partner = mateOf(seat), both = (i) => !!f.down[i] && !!f.down[mateOf(i)], seen = super.seenBy(seat, { ...f, seats: { ...f.seats, partner } }, you);
    return { ...seen, ...(partner === you && f.tessa), toPal: mates(asker, seat), ourDown: both(seat), theirDown: both((seat + 1) % 4), ourRun: mates(f.closer, seat) ? f.run : 0, turned: mates(f.turned, seat), stuckPal: f.seats.stuck === partner };
  }
}

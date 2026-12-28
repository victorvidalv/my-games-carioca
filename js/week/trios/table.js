// La mesa del torneo de tríos: antes de cada ronda se ve en qué peldaño va.
import { announce } from '../../table/announcer.js';
import { closers } from '../closers.js';
import { EventTable } from '../table.js';
import { eventLines } from '../voice.js';
import { stairs } from './ui/stairs.js';

export class TriosTable extends EventTable {
  get event() { return 'trios'; }
  get glory() { return '¡Ganaste el torneo!'; }
  get goalArt() { const { scores, players, roundIndex } = this.s; return stairs({ now: roundIndex, closed: closers(scores), players }); }
  announceRound() {
    const { roundIndex: i, rounds } = this.s, say = i === rounds.length - 1 ? 'last' : !i && this.opts.again ? 'again' : null;
    return say ? announce(`trios-${say}`, eventLines('trios', say)) : super.announceRound();
  }
}

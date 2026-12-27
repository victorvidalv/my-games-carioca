// La conversación cuando se juega por equipos: quién va con quién, y las escenas que cambian. El motor (js/talk) no sabe de equipos.
import { Chronicle } from '../../../js/talk/chronicle.js';
import { mates, sidesOf } from '../../../js/multi/teams.js';
import { SCENES } from './scenes.js';

/**
 * La memoria de la mesa, que además cuenta: withYou, si quien habla juega con la persona a quien le habla; ourWin, si la ronda la cerró su equipo;
 * ourLead, si su equipo va ganando; stuckWithYou, si quien quedó con más puntos es del equipo de esa persona.
 */
export class TeamChronicle extends Chronicle {
  on(e, s) {
    const f = super.on(e, s);
    if (f?.on !== 'start' || !s.scores.length) return f;
    const [first, second] = sidesOf(s);
    return { ...f, ahead: second.place > 1 ? first.players[0] : undefined };
  }
  seenBy(seat, f, you = this.people[0]) {
    return { ...super.seenBy(seat, f, you), withYou: mates(seat, you), ourWin: mates(f.seats.won, seat), ourLead: mates(f.ahead, seat), stuckWithYou: mates(f.seats.stuck, you) };
  }
}

export const MATES = [
  { id: 'helloMate', family: 'start', weight: 84, max: 1, when: { on: 'start', round: 1, withYou: true } },
  { id: 'helloTeams', family: 'start', weight: 70, max: 1, when: { on: 'start', round: 1 } },
  { id: 'ourLead', family: 'start', weight: 82, max: 1, when: { on: 'start', round: [2, 99], lastRound: false, ourLead: true, withYou: true } },
  { id: 'mateDown', family: 'yourDown', weight: 118, max: 3, when: { on: 'laidDown', actor: 'you', withYou: true } },
  { id: 'mateOne', family: 'low', weight: 84, when: { on: 'discarded', actor: 'you', left: 1, waits: 1, withYou: true } },
  { id: 'mateWon', family: 'end', weight: 97, max: 3, when: { on: 'roundEnd', won: 'you', withYou: true } },
  { id: 'iWonMate', family: 'end', weight: 90, when: { on: 'roundEnd', won: 'me', withYou: true } },
  { id: 'palWon', family: 'end', weight: 90, when: { on: 'roundEnd', won: 'other', ourWin: true, withYou: false } },
];
// Quien bota la carta siempre es del otro equipo, así que ahí no se celebra una dupla; y nadie va primero ni empata por su cuenta.
const NOT_HERE = new Set(['heFedYou', 'youLead', 'iLead', 'heLeads', 'even']);
/** Lo que sólo se le dice a un rival, y lo que no se lamenta si ganó el propio equipo. */
const ONLY = { youOne: { withYou: false }, youWon: { withYou: false }, youWonAgain: { withYou: false }, youSoClose: { withYou: false }, youWonHeStuck: { withYou: false, stuckWithYou: false }, soClose: { ourWin: false }, boastLost: { ourWin: false } };
export const TEAM_SCENES = [...SCENES.filter((x) => !NOT_HERE.has(x.id)).map((x) => (ONLY[x.id] ? { ...x, when: { ...x.when, ...ONLY[x.id] } } : x)), ...MATES];

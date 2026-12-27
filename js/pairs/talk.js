// La conversación cuando se juega de a dos: quién va con quién, y las escenas que cambian. El motor (js/talk) no sabe de equipos.
import { Chronicle } from '../talk/chronicle.js';
import { mates, sidesOf } from './teams.js';

/**
 * La memoria de la mesa, que además cuenta: withYou, si quien habla juega con la persona a quien le habla; pal, si quien jugó es su compañero;
 * ourWin, si la ronda la cerró su equipo; ourLead, si su equipo va ganando; behind, si va perdiendo; youDown, si esa persona ya se bajó; stuckWithYou, si quien quedó con más puntos es del equipo de esa persona.
 */
export class TeamChronicle extends Chronicle {
  on(e, s) {
    const f = super.on(e, s);
    if (f?.on !== 'start' || !s.scores.length) return f;
    const [first, second] = sidesOf(s);
    // Lo que está en juego en la última ronda es lo que llevan los equipos, no la que tendría cada uno por su cuenta.
    return { ...f, ahead: second.place > 1 ? first.players[0] : undefined, tight: f.lastRound && first.cup !== null && second.cup >= first.cup - 1 };
  }
  seenBy(seat, f, you = this.people[0]) {
    const { actor, won, stuck } = f.seats;
    return { ...super.seenBy(seat, f, you), withYou: mates(seat, you), pal: actor !== seat && mates(actor, seat), ourWin: mates(won, seat), ourLead: mates(f.ahead, seat), behind: f.ahead !== undefined && !mates(f.ahead, seat), youDown: !!f.down[you], stuckWithYou: mates(stuck, you) };
  }
}

/** Lo que sólo se dice jugando de a dos. */
export const MATES = [
  { id: 'helloMate', family: 'start', weight: 84, max: 1, when: { on: 'start', round: 1, withYou: true } },
  { id: 'helloTeams', family: 'start', weight: 70, max: 1, when: { on: 'start', round: 1 } },
  { id: 'ourLead', family: 'start', weight: 82, max: 1, when: { on: 'start', round: [2, 99], lastRound: false, ourLead: true, withYou: true } },
  { id: 'mateDown', family: 'yourDown', weight: 118, max: 3, when: { on: 'laidDown', actor: 'you', meDown: false, withYou: true } }, // muchos dicen que ahora van ellos
  { id: 'mateOne', family: 'low', weight: 84, when: { on: 'discarded', actor: 'you', left: 1, waits: 1, withYou: true } },
  { id: 'mateWon', family: 'end', weight: 97, max: 3, when: { on: 'roundEnd', won: 'you', withYou: true } },
  { id: 'iWonMate', family: 'end', weight: 90, when: { on: 'roundEnd', won: 'me', withYou: true } },
  { id: 'palWon', family: 'end', weight: 90, when: { on: 'roundEnd', won: 'other', ourWin: true, withYou: false } },
];

// Quien bota la carta que se lleva la persona es siempre del otro equipo, así que ahí no se celebra una dupla; y nadie va primero ni empata por su cuenta.
const NOT_HERE = new Set(['heFedYou', 'youLead', 'iLead', 'heLeads', 'even']);
const RIVAL = { withYou: false }, NOT_PAL = { pal: false };
/** Lo que sólo se le dice a un rival, lo que no se dice del propio compañero y lo que no se lamenta si ganó el propio equipo. */
const ONLY = {
  ...Object.fromEntries(['hello', 'pastBeatMe', 'pastIWon', 'pastClose', 'pastLow', 'pastStreak', 'pastRevenge', 'pastDefend', 'heardWin', 'heardLoss', 'youWonLast', 'youStreak', 'youTookJoker', 'youOpen', 'youDownFast', 'youDownSlow', 'youDown', 'youDownBefore',
    'youDownAfter', 'youDownLast', 'youDownLight', 'youUnload', 'youOne', 'youOneStuck', 'youTwo', 'youWon', 'youWonAgain', 'youSoClose'].map((id) => [id, RIVAL])),
  ...Object.fromEntries(['heDownBefore', 'heLow', 'heOne', 'heOneStuck'].map((id) => [id, NOT_PAL])),
  ...Object.fromEntries(['heWon', 'heWonAgain', 'soClose', 'boastLost'].map((id) => [id, { ourWin: false }])),
  youWonHeStuck: { ...RIVAL, stuckWithYou: false },
};
/** Las escenas de una mesa de a dos, a partir de las de siempre. */
export const teamScenes = (scenes) => [...scenes.filter((x) => !NOT_HERE.has(x.id)).map((x) => (ONLY[x.id] ? { ...x, when: { ...x.when, ...ONLY[x.id] } } : x)), ...MATES];

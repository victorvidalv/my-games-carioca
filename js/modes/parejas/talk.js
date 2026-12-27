// La conversación de Parejas: la de siempre, sabiendo quién va con quién (js/pairs/talk.js), y lo que sólo pasa aquí: que la pareja pregunte si se baja, y acordarse de con quién se jugó.
// Lo que dice cada personaje está en js/talk/voices/parejas.js.
import { SCENES } from '../../talk/scenes.js';
import { teamScenes, TeamChronicle } from '../../pairs/talk.js';

const FIRST = { on: 'start', round: 1 };
export const PAIR_SCENES = [
  { id: 'againMate', family: 'start', weight: 90, max: 1, also: 'helloMate', when: { ...FIRST, withYou: true, wasMate: true } },
  { id: 'foeMate', family: 'start', weight: 88, max: 1, when: { ...FIRST, withYou: true, wasFoe: true } },
  { id: 'exMate', family: 'start', weight: 84, max: 1, when: { ...FIRST, withYou: false, wasMate: true } },
  { id: 'behind', family: 'start', weight: 82, max: 1, when: { on: 'start', round: [2, 99], lastRound: false, behind: true, withYou: true } },
  { id: 'bothDown', family: 'down', weight: 86, max: 2, when: { on: 'laidDown', actor: 'me', withYou: true, youDown: true } },
  { id: 'waited', family: 'waited', weight: 120, max: 2, when: { on: 'waited', withYou: true } },
];

/** Además de las jugadas, oye lo que la persona le contesta a su pareja: { type: 'waited' } si le pidió esperar. */
class PairsChronicle extends TeamChronicle {
  on(e, s) { return e.type === 'waited' ? { on: 'waited', crowd: true, down: s.downTurn.map((x) => x !== null), seats: { actor: this.people[0] } } : super.on(e, s); }
}

/** Cómo se conversa (talk/dialogue.js). */
export const pairTalk = () => ({ scenes: [...teamScenes(SCENES), ...PAIR_SCENES], memory: new PairsChronicle(), cast: 'parejas' });

// Lo que sólo puede pasar con más de una persona en la mesa, en el formato de js/talk/scenes.js, y se suma a esas escenas.
// Las frases son todas de cada personaje (voices.js): aquí no hay nada que diría cualquiera.
import { SCENES as SOLO } from '../../../js/talk/scenes.js';
import { teamScenes } from '../../../js/pairs/talk.js';

export const PAIR = [
  { id: 'youWonHeStuck', family: 'end', weight: 96, when: { on: 'roundEnd', won: 'you', stuck: 'other', pts: [70, 999] } },
  { id: 'even', family: 'start', weight: 82, max: 1, when: { on: 'start', round: [2, 99], lastRound: false, tied: true } },
  { id: 'rematch', family: 'start', weight: 90, max: 1, when: { on: 'start', round: 1, rematch: true } },
  { id: 'leaves', family: 'link', weight: 112, max: 2, when: { on: 'left' } }, // se fue o perdió la señal: sigue el piloto
  { id: 'returns', family: 'link', weight: 112, max: 2, when: { on: 'returned' } },
];
export const SCENES = [...SOLO, ...PAIR];
/** Por equipos. */
export const TEAM_SCENES = teamScenes(SCENES);

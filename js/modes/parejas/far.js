// Las reglas de la partida a la distancia: quiénes juegan, con qué nivel y qué dice Tessa en la mesa. No conoce la pantalla; la mesa está en call.js.
import { Game } from '../../engine/game.js';
import { PAIRS } from '../../engine/names.js';
import { newSeed } from '../../engine/rng.js';
import { GAME_ROUNDS } from '../../engine/rules.js';
import { getCharacter } from '../../people/characters.js';
import { VOICES } from '../../people/voices/index.js';
import { isOpen, ROAD } from '../../rewards/unlocks.js';
import { TESSA_ID } from '../../tessa/index.js';
import { partnerLine, voice } from '../../tessa/partner.js';

/** El nivel de los rivales. Es el que queda anotado en la partida. */
export const LEVEL = 'dificil';
/** Tessa juega con todo: el nivel más alto y la manera que mejor resulta de a dos, medido. No ve más cartas que cualquier pareja. */
export const BEST = { level: 'experto', plays: 'calcula' };

// Lo que supone que está en la misma mesa, o que ya se reemplaza por lo de la llamada.
const NEAR = new Set(['dame-la-mano', 'abrazo-de-equipo', 'si-sonrio']), SCENES_OUT = ['helloMate', 'againMate', 'daySaturday'];
const far = { ...voice, lines: Object.fromEntries(Object.entries(voice.lines).filter(([scene]) => !SCENES_OUT.includes(scene)).map(([scene, lines]) => [scene, lines.filter((t) => !NEAR.has(partnerLine(t).id))])) };
export const CALL_CAST = { ...VOICES, parejas: { ...VOICES.parejas, cast: { ...VOICES.parejas.cast, [TESSA_ID]: far } } };

/** Lo de la llamada, cuándo: al partir, y lo que le pasó, en dos partes. La segunda sólo tiene sentido si se oyó la primera. Entre una y otra, otras dos cosas de la ciudad.
 * Va al abrir la ronda; si ahí no alcanzó (Luisa seguía hablando y ya le tocaba a la persona), en el turno de otro, en las primeras vueltas. */
const WHEN = { hello: { round: 1 }, again: { round: 1 }, tale: { round: [2, 4] }, side: { round: [3, 5] }, later: { round: [5, 99] }, wish: { round: [6, 99] } };
/** Lo que se cuenta sólo si ya se contó lo otro. */
const AFTER = { side: 'tale', later: 'tale', wish: 'later' };
const MOMENTS = { '': { on: 'start' }, '-luego': { on: 'turn', actor: 'other', lap: [1, 3] } };
export const callScenes = (call) => Object.entries(MOMENTS).flatMap(([late, moment]) => Object.entries(WHEN).map(([part, when]) => ({
  id: `call-${part}${late}`, family: 'call', weight: 200, max: 1, always: true, as: TESSA_ID, when: { ...moment, withYou: true, ...when },
  get lines() { const { lines } = call; return lines[part] && !lines[AFTER[part]] ? [lines[part].text] : []; },
})));

/** Dos de los que ya se conocen, distintos de los de la semana pasada si alcanza. */
export function pickFoes(stars, kept, last, rng = Math.random) {
  const known = ROAD[PAIRS].filter((id) => isOpen(id, PAIRS, stars, kept)).map((id) => [last.includes(id) ? 1 : 0, rng(), id]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return known.slice(0, 2).map((x) => x[2]);
}
export function newCall({ me, foes, tally }) {
  const seat = (character, level) => ({ name: getCharacter(character, PAIRS).name, cpu: true, level, character });
  return Game.create({ players: [{ ...me, cpu: false }, seat(foes[0], LEVEL), seat(TESSA_ID, BEST.level), seat(foes[1], LEVEL)], rounds: [...GAME_ROUNDS], scoring: PAIRS, tally, seed: newSeed() });
}

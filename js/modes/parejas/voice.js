// Lo que Luisa dice sólo cuando se juega de a dos, además de lo de siempre que siga siendo cierto (js/audio/voice.js). Los audios son voice/j*.m4a: si cambia un texto se graba de nuevo, con otro número.
import { cupEndLines, firstDownLines, pointLines, roundLines } from '../../audio/voice.js';

const PAIR = {
  open: { 1: '¡Juego de parejas! Primera ronda: dos tríos.', 2: '¡Dos contra dos! Partimos con dos tríos.', 3: '¡Cada pareja a su puesto! Dos tríos para empezar.' },
  last: { 4: '¡Última ronda! Escala sucia, ¡y a cerrar en pareja!' },
  down: { 5: '¡Se abrió la mesa, y fue tu equipo!', 6: '¡Tu equipo pegó primero!' },
  point: { 7: '¡Punto para tu equipo!', 8: '¡Ronda ganada! Suma tu equipo.' },
  lost: { 9: 'Este punto es del otro equipo.' },
  win: { 10: '¡Ganó tu equipo! ¡Qué buena dupla!', 11: '¡Victoria de los dos! ¡Así se juega en pareja!' },
  cup: { 12: '¡La copa es de los dos! ¡Felicitaciones!' },
  stars: { 13: '¡Ganó tu equipo! Y de premio, estrellas azules.' },
  lose: { 14: 'Ganó la otra pareja. ¿Vamos por la revancha?', 15: 'Esta vez no se dio. ¡Pero qué buena dupla!' },
  tie: { 16: '¡Empate! Las dos parejas terminan iguales.' },
};
export const OCCASIONS = Object.keys(PAIR);
export const pairLines = (occasion) => Object.entries(PAIR[occasion]).map(([n, text]) => ({ text, file: `voice/j${n}.m4a` }));

/** Las que abren una ronda. La primera y la última tienen las suyas, junto a las de siempre. */
export const pairRoundLines = (id, number, total, tally) => [...(number === 1 && id === '2t' ? pairLines('open') : number === total && id === 'sucia' ? pairLines('last') : []), ...roundLines(id, number, total, 'torneo', tally)];
/** ours: si la primera en bajarse fue la persona o su pareja. */
export const pairDownLines = (ours) => (ours ? [...pairLines('down'), ...firstDownLines(false)] : firstDownLines(true));
export const pairPointLines = (ours) => (ours ? pairLines('point') : [...pairLines('lost'), ...pointLines(false)]);
/** El final. how: 'win' | 'lose' | 'tie'. stars: cuántas se ganaron; tiebreak: la copa se decidió por los puntos de cartas. */
export function pairEndLines(how, { stars = 0, tiebreak = false, cup = false } = {}) {
  if (tiebreak) return cupEndLines(how, 'torneo', { tiebreak });
  if (how !== 'win') return pairLines(how);
  return stars > 1 ? pairLines('stars') : [...pairLines('win'), ...(cup ? pairLines('cup') : [])];
}

// Voz que anuncia cada ronda y la primera bajada. Los audios están en voice/, uno por frase.
import { FULL_GAME } from '../engine/rules.js';

const ROUND_LINES = [
  ['¡Comenzamos! Primera ronda: dos tríos.', 'Partimos con dos tríos. ¡Suerte!', '¡A jugar! Dos tríos para empezar.'],
  ['Ahora vamos por un trío y una escala.', 'Segunda ronda: un trío y una escala.', '¡Anímense! Toca un trío y una escala.'],
  ['Ahora, dos escalas.', 'Tercera ronda: dos escalas.', 'Se viene buena: ¡dos escalas!'],
  ['Vamos por tres tríos.', 'Cuarta ronda: tres tríos.', '¡Arriba ese ánimo! Tres tríos.'],
  ['Mitad de camino: dos tríos y una escala.', 'Quinta ronda: dos tríos y una escala.', 'Ahora, dos tríos y una escala.'],
  ['Vamos por un trío y dos escalas.', 'Sexta ronda: un trío y dos escalas.', '¡Concentración! Un trío y dos escalas.'],
  ['Ahora, tres escalas.', 'Séptima ronda: tres escalas.', 'Se pone difícil: ¡tres escalas!'],
  ['Vamos por cuatro tríos.', 'Octava ronda: cuatro tríos.', '¡Que no decaiga! Cuatro tríos.'],
  ['Penúltima ronda: escala sucia.', 'Ya casi terminamos: escala sucia.', 'Del as al rey: ¡escala sucia!'],
  ['¡Ronda final! Escala real.', 'La última y nos vamos: ¡escala real!', 'Se juega todo: ¡escala real!'],
];
// rival: true → sólo cuando se bajó un rival; no tiene sentido decírselo a quien se acaba de bajar.
const FIRST_DOWN = [
  { text: '¡Se bajó el primero!' }, { text: '¡Atentos, jugadores!' }, { text: '¡Primera bajada de la ronda!' }, { text: '¡Ojo, que ya se bajaron!', rival: true },
  { text: '¡Esto se pone bueno!' }, { text: '¡Ya hay juego en la mesa!' }, { text: '¡A apurarse, que ya se bajaron!', rival: true }, { text: '¡Se abrió la mesa!' },
];
// Final de la partida, según cómo le fue a la persona.
const END = {
  win: ['¡Ganaste la partida! ¡Felicitaciones!', '¡Qué partidaza! ¡La victoria es tuya!', '¡Primer lugar! ¡Te llevaste la partida!'],
  lose: ['Esta vez no se dio. ¿Vamos por la revancha?', 'Terminó la partida. ¡La próxima es tuya!', '¡Se acabó! Qué buena partida.'],
  tie: ['¡Empate en el primer lugar!'],
};
const END_ID = { win: 'g', lose: 'p', tie: 'e' };

const file = (id) => `voice/${id}.m4a`;
const ORDINALS = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima', 'Octava'];
/** Frases de una ronda. number y total: su lugar en esta partida, para no decir "octava" o "penúltima" cuando no lo es. */
export function roundLines(id, number, total) {
  const n = FULL_GAME.indexOf(id);
  const fits = (text) => {
    const said = ORDINALS.findIndex((o) => text.includes(`${o} ronda`) || text.includes(`${o.toLowerCase()} ronda`));
    return (said < 0 || said === number - 1) && (!/penúltima/i.test(text) || number === total - 1);
  };
  return (ROUND_LINES[n] ?? []).map((text, i) => ({ file: file(`r${n + 1}-${'abc'[i]}`), text })).filter((x) => fits(x.text));
}
export const firstDownLines = (byRival) => FIRST_DOWN.map((x, i) => ({ ...x, file: file(`b${i + 1}`) })).filter((x) => byRival || !x.rival);
/** how: 'win' | 'lose' | 'tie' */
export const endLines = (how) => END[how].map((text, i) => ({ text, file: file(`${END_ID[how]}${i + 1}`) }));

/** Una al azar que no sea la última que se usó. */
export function pickLine(lines, last, rng = Math.random) {
  const fresh = lines.length > 1 ? lines.filter((x) => x.file !== last) : lines;
  return fresh[Math.floor(rng() * fresh.length)] ?? null;
}

// Voz que anuncia cada ronda, la primera bajada y el final; el torneo y el invertido tienen frases propias. Los audios están en voice/, uno por frase.
import { FULL_GAME, INVERTED } from '../engine/rules.js';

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
// Las del torneo. last: sólo si la ronda es la última (true) o si no lo es (false).
const CUP_ROUND_LINES = [
  ['Damas y caballeros, ¡comienza el torneo! Dos tríos.', '¡Se abre el torneo! Primer punto en juego: dos tríos.'],
  ['El torneo sigue: un trío y una escala.', '¡Otro punto en juego! Un trío y una escala.'],
  ['Sigue el torneo con dos escalas.', 'Dos escalas. ¡Aquí cada punto vale!'],
  ['Se disputa otro punto: tres tríos.', 'Tres tríos. ¡El torneo se calienta!'],
  ['¡Atención, jugadores! Dos tríos y una escala.', 'Avanza el torneo: dos tríos y una escala.'],
  ['Un trío y dos escalas. ¡A pelear el punto!', 'El torneo se pone serio: un trío y dos escalas.'],
  ['Se pone duro el torneo: ¡tres escalas!', 'Tres escalas. Este punto hay que ganárselo.'],
  ['Cuatro tríos. ¡Ya se ve la copa!', 'Queda poco torneo: cuatro tríos.'],
  [{ text: '¡Gran final del torneo! Escala sucia.', last: true }, { text: 'Última ronda del torneo: ¡escala sucia!', last: true },
    { text: 'Penúltima ronda del torneo: escala sucia.', last: false }, { text: 'A un paso de la gran final: ¡escala sucia!', last: false }],
  ['¡Gran final del torneo! Escala real.', 'Última ronda del torneo: ¡escala real!'],
];
// Las del torneo invertido: siempre las mismas cinco rondas, así que pueden decir en qué va.
const INVERTED_LINES = [
  ['¡Comienza el torneo invertido! Partimos con lo más difícil: escala sucia.', '¡Torneo invertido! De entrada, la más dura: ¡escala sucia!'],
  ['¡Esto no afloja! Cuatro tríos.', 'Segunda ronda del invertido: cuatro tríos.'],
  ['Mitad del torneo: ¡tres escalas!', 'Tres escalas. ¡Aquí se define quién aguanta!'],
  ['Penúltima ronda: un trío y dos escalas.', '¡Ya se asoma la copa! Un trío y dos escalas.'],
  ['¡Gran final del torneo invertido! Dos tríos y una escala.', 'Última ronda, ¡todo por la copa! Dos tríos y una escala.'],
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

// Quién se llevó el punto de la ronda, en torneo.
const POINT = { mine: ['¡Punto de torneo para ti!', '¡Ronda ganada! Sumas un punto.'], rival: ['Este punto se lo lleva un rival.', 'Punto para tu rival. ¡A recuperarse!'] };
// Final del torneo. Las que llevan when cuentan algo que pasó de verdad, y entonces van antes que las generales.
const tied = ({ tiebreak }) => tiebreak, one = ({ stars }) => stars === 1, many = ({ stars }) => stars > 1;
const TIE_WIN = { id: 'tg5', text: '¡Qué final! Ganaste el torneo en el desempate.', when: tied };
const TIE_LOSE = { id: 'tp3', text: '¡Por poquito! El torneo se decidió en el desempate.', when: tied };
const TIE = [{ id: 'te1', text: '¡Empate total en el torneo!' }];
const CUP_END = {
  torneo: {
    win: [
      { id: 'tg1', text: '¡Ganaste el torneo! ¡La copa es tuya!' }, { id: 'tg2', text: '¡Qué torneo! ¡Levanta esa copa, que es tuya!' },
      { id: 'tg3', text: '¡Ganaste el torneo! Y de premio, estrella azul.', when: one }, { id: 'tg4', text: '¡Copa y premio! Te llevas nuevas estrellas azules.', when: many }, TIE_WIN,
    ],
    lose: [{ id: 'tp1', text: 'Terminó el torneo. La copa se la lleva un rival.' }, { id: 'tp2', text: 'Esta copa se escapó. ¿Vamos por otro torneo?' }, TIE_LOSE],
    tie: TIE,
  },
  invertido: {
    win: [
      { id: 'vg1', text: '¡Ganaste el torneo invertido! ¡La copa es tuya!' }, { id: 'vg2', text: '¡Empezaste por lo más difícil y te llevas la copa!' },
      { id: 'vg3', text: '¡Ganaste el torneo invertido! Y de premio, estrella verde.', when: one }, { id: 'vg4', text: '¡Copa y premio! Te llevas nuevas estrellas verdes.', when: many }, TIE_WIN,
    ],
    lose: [{ id: 'vp1', text: 'Terminó el torneo invertido. La copa se la lleva un rival.' }, { id: 'vp2', text: 'El invertido no perdona. ¿Vamos por la revancha?' }, TIE_LOSE],
    tie: TIE,
  },
};

const file = (id) => `voice/${id}.m4a`;
const ORDINALS = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima', 'Octava'];
const cupRoundLines = (n, isLast) => (CUP_ROUND_LINES[n] ?? [])
  .map((x, i) => ({ file: file(`t${n + 1}-${'abcd'[i]}`), text: x.text ?? x, last: x.last }))
  .filter((x) => x.last === undefined || x.last === isLast);
/** Frases de una ronda. number y total: su lugar en esta partida, para no decir "octava" o "penúltima" cuando no lo es. */
export function roundLines(id, number, total, scoring) {
  const n = FULL_GAME.indexOf(id);
  if (scoring === 'invertido') return (INVERTED_LINES[INVERTED.indexOf(id)] ?? []).map((text, i) => ({ file: file(`v${number}-${'ab'[i]}`), text }));
  if (scoring === 'torneo') return cupRoundLines(n, number === total);
  const fits = (text) => {
    const said = ORDINALS.findIndex((o) => text.includes(`${o} ronda`) || text.includes(`${o.toLowerCase()} ronda`));
    return (said < 0 || said === number - 1) && (!/penúltima/i.test(text) || number === total - 1);
  };
  return (ROUND_LINES[n] ?? []).map((text, i) => ({ file: file(`r${n + 1}-${'abc'[i]}`), text })).filter((x) => fits(x.text));
}
export const firstDownLines = (byRival) => FIRST_DOWN.map((x, i) => ({ ...x, file: file(`b${i + 1}`) })).filter((x) => byRival || !x.rival);
/** how: 'win' | 'lose' | 'tie' */
export const endLines = (how) => END[how].map((text, i) => ({ text, file: file(`${END_ID[how]}${i + 1}`) }));
/** Final de torneo. stars: estrellas nuevas; tiebreak: a la persona se la decidieron los puntos de cartas. */
export function cupEndLines(how, scoring, { stars = 0, tiebreak = false } = {}) {
  const lines = CUP_END[scoring][how].map(({ id, text, when }) => ({ text, when, file: file(id) }));
  const special = lines.filter((x) => x.when?.({ stars, tiebreak }));
  return special.length ? special : lines.filter((x) => !x.when);
}
export const pointLines = (mine) => POINT[mine ? 'mine' : 'rival'].map((text, i) => ({ text, file: file(`k${(mine ? 1 : 3) + i}`) }));

/** Una al azar que no sea la última que se usó. */
export function pickLine(lines, last, rng = Math.random) {
  const fresh = lines.length > 1 ? lines.filter((x) => x.file !== last) : lines;
  return fresh[Math.floor(rng() * fresh.length)] ?? null;
}

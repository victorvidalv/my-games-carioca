// Voz que anuncia cada ronda, la primera bajada y el final; el puntaje de copa, el torneo y el tour tienen frases propias; las de Parejas están en js/modes/parejas/voice.js y las del juego en línea, en js/modes/online/voice.js. Los audios están en voice/, uno por frase.
import { FULL_GAME, GAME_ROUNDS, INVERTED } from '../engine/rules.js';
import { tallyOf } from '../engine/scoring.js';
import { CITIES } from '../talk/cities.js';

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
// Las que se dicen cuando el puntaje es de copa. last: sólo si la ronda es la última (true) o si no lo es (false).
const CUP_ROUND_LINES = [
  ['Damas y caballeros, ¡comienza la copa! Dos tríos.', '¡Vamos por la copa! Primer punto en juego: dos tríos.'],
  ['La copa sigue en juego: un trío y una escala.', '¡Otro punto en juego! Un trío y una escala.'],
  ['Seguimos por la copa: dos escalas.', 'Dos escalas. ¡Aquí cada punto vale!'],
  ['Se disputa otro punto: tres tríos.', 'Tres tríos. ¡Esto se calienta!'],
  ['¡Atención, jugadores! Dos tríos y una escala.', 'Un paso más hacia la copa: dos tríos y una escala.'],
  ['Un trío y dos escalas. ¡A pelear el punto!', 'Esto se pone serio: un trío y dos escalas.'],
  ['Se pone dura la copa: ¡tres escalas!', 'Tres escalas. Este punto hay que ganárselo.'],
  ['Cuatro tríos. ¡Ya se ve la copa!', 'Queda poco para la copa: cuatro tríos.'],
  [{ text: '¡Gran final de la copa! Escala sucia.', last: true }, { text: 'Última ronda de la copa: ¡escala sucia!', last: true },
    { text: 'Penúltima ronda de la copa: escala sucia.', last: false }, { text: 'A un paso de la gran final: ¡escala sucia!', last: false }],
  ['¡Gran final de la copa! Escala real.', 'Última ronda de la copa: ¡escala real!'],
];
// Las de la copa invertida, que se jugó hasta la 1.51: sólo suenan al seguir una guardada. Siempre las mismas cinco rondas, así que pueden decir en qué va.
const INVERTED_LINES = [
  ['¡Comienza la copa invertida! Partimos con lo más difícil: escala sucia.', '¡Copa invertida! De entrada, la más dura: ¡escala sucia!'],
  ['¡Esto no afloja! Cuatro tríos.', 'Segunda ronda de la copa invertida: cuatro tríos.'],
  ['Mitad de la copa: ¡tres escalas!', 'Tres escalas. ¡Aquí se define quién aguanta!'],
  ['Penúltima ronda: un trío y dos escalas.', '¡Ya se asoma la copa! Un trío y dos escalas.'],
  ['¡Gran final de la copa invertida! Dos tríos y una escala.', 'Última ronda, ¡todo por la copa! Dos tríos y una escala.'],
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

// Quién se llevó el punto de la ronda, en la copa.
const POINT = { mine: ['¡Punto de copa para ti!', '¡Ronda ganada! Sumas un punto.'], rival: ['Este punto se lo lleva un rival.', 'Punto para tu rival. ¡A recuperarse!'] };
// Final de la copa. Las que llevan when cuentan algo que pasó de verdad, y entonces van antes que las generales.
const tied = ({ tiebreak }) => tiebreak, one = ({ stars }) => stars === 1, many = ({ stars }) => stars > 1;
const TIE_WIN = { id: 'tg5', text: '¡Qué final! Ganaste la copa en el desempate.', when: tied };
const TIE_LOSE = { id: 'tp3', text: '¡Por poquito! La copa se decidió en el desempate.', when: tied };
const TIE = [{ id: 'te1', text: '¡Empate total en la copa!' }];
const CUP_END = {
  clasica: {
    win: [{ id: 'tg1', text: '¡Ganaste! ¡La copa es tuya!' }, { id: 'tg2', text: '¡Qué partida! ¡Levanta esa copa, que es tuya!' }, TIE_WIN],
    lose: [{ id: 'tp1', text: 'Terminó la partida. La copa se la lleva un rival.' }, { id: 'tp2', text: 'Esta copa se escapó. ¿Vamos por otra?' }, TIE_LOSE],
    tie: TIE,
  },
  torneo: {
    win: [
      { id: 'tg1', text: '¡Ganaste! ¡La copa es tuya!' }, { id: 'tg2', text: '¡Qué partida! ¡Levanta esa copa, que es tuya!' },
      { id: 'tg3', text: '¡Ganaste la copa! Y de premio, estrella azul.', when: one }, { id: 'tg4', text: '¡Copa y premio! Te llevas nuevas estrellas azules.', when: many }, TIE_WIN,
    ],
    lose: [{ id: 'tp1', text: 'Terminó la partida. La copa se la lleva un rival.' }, { id: 'tp2', text: 'Esta copa se escapó. ¿Vamos por otra?' }, TIE_LOSE],
    tie: TIE,
  },
  invertido: {
    win: [
      { id: 'vg1', text: '¡Ganaste la copa invertida! ¡Es toda tuya!' }, { id: 'vg2', text: '¡Empezaste por lo más difícil y te llevas la copa!' },
      { id: 'vg3', text: '¡Ganaste la copa invertida! Y de premio, estrella verde.', when: one }, { id: 'vg4', text: '¡Copa y premio! Te llevas nuevas estrellas verdes.', when: many }, TIE_WIN,
    ],
    lose: [{ id: 'vp1', text: 'Terminó la copa invertida. Se la lleva un rival.' }, { id: 'vp2', text: 'La copa invertida no perdona. ¿Vamos por la revancha?' }, TIE_LOSE],
    tie: TIE,
  },
};

// El torneo. Cada fase se anuncia sobre el cuadro, antes del duelo. Ninguna nombra a los rivales.
// Van con su id porque algunas se retiraron: «Segunda ronda» dejó de llamarse así en la 1.48.
const DUEL = {
  'fase-0': { d11: '¡Comienza el torneo! Dieciséis jugadores, un solo trofeo.', d12: '¡Que empiece el torneo! Quien pierde, se va.', d13: 'Primera ronda. ¡A ganar o a casa!', d14: '¡Se abre el cuadro! Todos sueñan con la final.' },
  'fase-1': {
    d21: '¡Pasaste! Quedan ocho en carrera.', d23: '¡Sigues en el torneo! Vamos por la semifinal.', d24: 'Quedan ocho. ¡Y ahí estás tú!',
    d25: '¡Estamos en cuartos! Quedan ocho, y sigues aquí.', d26: '¡Cuartos de final! Aquí ya nadie regala nada.', d27: '¡Cuartos de final! Esto se pone serio.',
  },
  'fase-2': {
    d31: '¡Semifinal! Estás entre los cuatro mejores.', d32: '¡Llegaste a la semifinal! La final está ahí.', d33: 'Quedan cuatro. ¡A un duelo de la final!', d34: '¡Qué torneo! Ya estamos en semifinales.',
    d35: '¡Ahora estamos en la semifinal! Se siente la tensión.', d36: '¡Semifinal! Gana este duelo, y estás en la final.',
  },
  'fase-3': {
    d41: '¡Llegó la gran final del torneo!', d42: '¡Estás en la final! Falta un solo duelo.', d43: 'Quedan dos. ¡Uno se lleva todo!', d44: 'La final, ¡el duelo que todos querían!',
    d45: '¡Ahora estamos en la final! ¡Qué emoción!', d46: '¡La gran final! Cinco rondas, y gana quien se lleve tres.', d47: '¡Llegó el momento! Dos jugadores, un solo trofeo.', d48: '¡Final del torneo! Quien gane este duelo, se lleva todo.',
  },
  fuera: { dp1: 'Hasta aquí llegó tu torneo. ¡Bien jugado!', dp2: 'Quedaste fuera. ¡El próximo torneo es tuyo!', dp3: 'Se acabó el camino. ¿Vamos por otro torneo?', dp4: 'Esta vez no se pudo. ¡Levanta la cabeza!' },
  finalista: { df1: '¡Qué cerca! Te faltó un solo duelo.', df2: 'Se escapó la final. ¡Tremendo torneo!' },
  campeon: { dg1: '¡Ganaste el torneo! ¡Nadie pudo contigo!', dg2: '¡Cuatro duelos, cuatro victorias! ¡El torneo es tuyo!', dg3: '¡Se terminó el torneo, y ganaste tú!' },
  estrella: { de1: '¡Ganaste el torneo! Y de premio, estrella violeta.' },
};
// Al abrir una ronda de duelo, según lo que toca y cómo va: [ronda, marcador de la persona, frases, rondas que hay que ganar]. Las de 3 sólo pasan en la final; sin lo último, sirve en cualquier fase.
const DUEL_ROUND = [
  ['2t', '0–0', { do1: '¡Empieza el duelo! Dos tríos para abrir.', do2: '¡Frente a frente! Partimos con dos tríos.', do3: '¡Duelo en la mesa! Dos tríos, y a ganar.' }],
  ['1t1e', '1–0', { da1: '¡Vas arriba! Un trío y una escala, y el duelo es tuyo.' }, 2],
  ['1t1e', '1–0', { da2: '¡La primera fue tuya! Ahora, un trío y una escala.', da3: '¡Ventaja para ti! No la sueltes: un trío y una escala.' }],
  ['1t1e', '0–1', { db2: '¡Esta hay que ganarla! Un trío y una escala.' }, 2],
  ['1t1e', '0–1', { db1: '¡A remontar! Un trío y una escala.', db3: 'Vas abajo, ¡pero queda duelo! Un trío y una escala.' }],
  ['3t', '1–1', { di5: '¡Uno a uno! Todo se define con tres tríos.', di6: 'Van iguales. ¡Tres tríos deciden!', di7: '¡Duelo empatado! A la definición: tres tríos.' }, 2],
  ['3t', '1–1', { di10: '¡Uno a uno en la final! Ahora, tres tríos.', di11: '¡Nadie cede en esta final! Vamos con tres tríos.' }, 3],
  ['3t', '2–0', { da4: '¡A una ronda del trofeo! Tres tríos.', da5: '¡Ya casi es tuyo! Tres tríos, y ganas el torneo.' }, 3],
  ['3t', '0–2', { db4: '¡Ahora o nunca! Tres tríos para seguir en la final.', db5: '¡Todavía se puede! Tres tríos para no caer.' }, 3],
  ['2e', '2–1', { da6: '¡Dos a uno, y a un paso del trofeo! Dos escalas.', da7: '¡Una más, y el torneo es tuyo! Dos escalas.' }, 3],
  ['2e', '1–2', { db6: '¡Todo o nada! Dos escalas para forzar la última ronda.', db7: '¡No te rindas! Dos escalas, y la final sigue viva.' }, 3],
  ['sucia', '2–2', { di8: '¡Dos a dos en la final! La escala sucia decide el torneo.', di9: '¡No puede ser más parejo! Dos a dos, y escala sucia.', di2: 'Van iguales. ¡La escala sucia decide!', di3: '¡Duelo empatado! A la definición: escala sucia.' }, 3],
  // La definición de los duelos hasta la 1.47: puede quedar alguno guardado.
  ['sucia', '1–1', { di1: '¡Uno a uno! Todo se define con la escala sucia.', di2: 'Van iguales. ¡La escala sucia decide!', di3: '¡Duelo empatado! A la definición: escala sucia.', di4: '¡No hay mañana! Escala sucia para seguir.' }, 2],
];

// El tour mundial. Las de las ciudades salen de su nombre (travelLines).
const TOUR = {
  first: { 'm1-a': '¡Comienza el tour mundial! Quince ciudades por delante. ¡Dos tríos!' },
  open: { 'm1-b': '¡Nueva ciudad, nueva mesa! Dos tríos.', 'm1-c': '¡Tres puntos en juego! Dos tríos para abrir.', 'r1-a': ROUND_LINES[0][0], 'r1-b': ROUND_LINES[0][1], 'r1-c': ROUND_LINES[0][2] },
  last: { m3: '¡Última fecha del tour! Aquí se decide todo. Dos tríos.' },
  close: { 'm8-a': '¡Última ronda! Escala sucia, y a sumar.' },
  end: { 1: { mg1: '¡Ganaste la fecha! Tres puntos para ti.', g2: END.win[1] }, 2: { mg2: 'Segundo lugar. ¡Un punto a la tabla!' }, 3: { mg3: 'Esta fecha se escapó. ¡Arriba!', p2: END.lose[1] } },
  champion: { mt1: '¡Ganaste el tour mundial! ¡El mundo es tuyo!' },
  podium: { mt2: '¡Terminaste en el podio del tour mundial!' },
  over: { mt3: 'Terminó el tour mundial. ¡Qué viaje!' },
};

const file = (id) => `voice/${id}.m4a`;
const ORDINALS = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima', 'Octava'];
const cupRoundLines = (n, isLast) => (CUP_ROUND_LINES[n] ?? [])
  .map((x, i) => ({ file: file(`t${n + 1}-${'abcd'[i]}`), text: x.text ?? x, last: x.last }))
  .filter((x) => x.last === undefined || x.last === isLast);
/** Frases de una ronda. number y total: su lugar en esta partida, para no decir "octava" o "penúltima" cuando no lo es. scoring y tally: el modo y el puntaje. */
export function roundLines(id, number, total, scoring, tally) {
  const n = FULL_GAME.indexOf(id);
  // En un duelo sirven las de la clásica que sólo dicen lo que toca, sin contar en qué ronda va; las de partir, sólo al abrirlo. «Primera ronda» no: ahí es el nombre de una fase.
  if (scoring === 'eliminatoria') return (ROUND_LINES[n] ?? []).map((text, i) => ({ file: file(`r${n + 1}-${'abc'[i]}`), text })).filter((x) => !(number === 1 ? /ronda|mitad|terminamos|la última|se juega todo/i : /ronda|partimos|comenzamos|empezar|mitad|terminamos|la última|se juega todo/i).test(x.text));
  if (scoring === 'invertido') return (INVERTED_LINES[INVERTED.indexOf(id)] ?? []).map((text, i) => ({ file: file(`v${number}-${'ab'[i]}`), text }));
  if (tallyOf({ scoring, tally }) === 'copa') return cupRoundLines(n, number === total);
  const fits = (text) => {
    const said = ORDINALS.findIndex((o) => text.includes(`${o} ronda`) || text.includes(`${o.toLowerCase()} ronda`));
    return (said < 0 || said === number - 1) && (!/penúltima/i.test(text) || number === total - 1);
  };
  return (ROUND_LINES[n] ?? []).map((text, i) => ({ file: file(`r${n + 1}-${'abc'[i]}`), text })).filter((x) => fits(x.text));
}
/** Las que abren una ronda de una fecha del tour (date: desde 1). La primera y la última ronda tienen las suyas; en las demás, las de la clásica que en ese lugar sean ciertas. Una fecha guardada en la 1.53 puede llevar las rondas en el orden contrario: tampoco ahí dice algo falso, y si no hay frase calla. */
export function leagueRoundLines(id, number, total, date) {
  if (number === 1 && id === GAME_ROUNDS[0]) return lineUp(date === 1 ? TOUR.first : date === CITIES.length ? TOUR.last : TOUR.open);
  if (number === total && id === GAME_ROUNDS.at(-1)) return lineUp(TOUR.close);
  const n = FULL_GAME.indexOf(id), only = [[/comenzamos|partimos|empezar/i, false], [/mitad/i, number === total / 2 || number === total / 2 + 1], [/penúltima|casi terminamos/i, number === total - 1], [/no decaiga/i, number > 2]];
  return ROUND_LINES[n].map((text, i) => ({ file: file(`r${n + 1}-${'abc'[i]}`), text })).filter(({ text }) => {
    const said = ORDINALS.findIndex((o) => new RegExp(`${o} ronda`, 'i').test(text));
    return (said < 0 || said === number - 1) && only.every(([about, ok]) => ok || !about.test(text));
  });
}
/** Al partir hacia una ciudad del tour. */
export const travelLines = (cityId) => lineUp({ [`m-${cityId}`]: `${cityId === CITIES.at(-1).id ? 'Última' : 'Próxima'} parada: ${CITIES.find((c) => c.id === cityId).name}.` });
/** Final de una fecha del tour, según el lugar; tie: la persona compartió el primero. */
export const leagueEndLines = (place, tie = false) => (tie ? endLines('tie') : lineUp(TOUR.end[place]));
/** Final del tour, según el lugar en la tabla. */
export const tourEndLines = (place) => lineUp(place === 1 ? TOUR.champion : place <= 3 ? TOUR.podium : TOUR.over);
export const firstDownLines = (byRival) => FIRST_DOWN.map((x, i) => ({ ...x, file: file(`b${i + 1}`) })).filter((x) => byRival || !x.rival);
/** how: 'win' | 'lose' | 'tie' */
export const endLines = (how) => END[how].map((text, i) => ({ text, file: file(`${END_ID[how]}${i + 1}`) }));
/** Final de la copa. stars: estrellas nuevas; tiebreak: a la persona se la decidieron los puntos de cartas. */
export function cupEndLines(how, scoring, { stars = 0, tiebreak = false } = {}) {
  const lines = CUP_END[scoring][how].map(({ id, text, when }) => ({ text, when, file: file(id) }));
  const special = lines.filter((x) => x.when?.({ stars, tiebreak }));
  return special.length ? special : lines.filter((x) => !x.when);
}
export const pointLines = (mine) => POINT[mine ? 'mine' : 'rival'].map((text, i) => ({ text, file: file(`k${(mine ? 1 : 3) + i}`) }));

const lineUp = (texts) => Object.entries(texts).map(([id, text]) => ({ text, file: file(id) }));
/** Todas las del torneo sobre el cuadro, por ocasión: 'fase-0' a 'fase-3', 'fuera', 'finalista', 'campeon' y 'estrella'. */
export const DUEL_LINES = Object.fromEntries(Object.entries(DUEL).map(([occasion, texts]) => [occasion, lineUp(texts)]));
export const duelLines = (occasion) => DUEL_LINES[occasion];
/** Las que abren una ronda de duelo. wins: rondas ganadas, la persona primero. goal: las que hacen falta. Vacía si para ese marcador no hay. */
export const duelRoundLines = (id, wins, goal) => DUEL_ROUND.filter(([round, score, , only]) => round === id && score === wins.join('–') && (only ?? goal) === goal).flatMap(([, , texts]) => lineUp(texts));

/** Una al azar que no sea la última que se usó. */
export function pickLine(lines, last, rng = Math.random) {
  const fresh = lines.length > 1 ? lines.filter((x) => x.file !== last) : lines;
  return fresh[Math.floor(rng() * fresh.length)] ?? null;
}

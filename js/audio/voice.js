// Voz que anuncia cada ronda, la primera bajada y el final, con frases que sirven en los dos formatos. El torneo y el tour tienen además las suyas; las de Parejas están en js/modes/parejas/voice.js y las del juego en línea, en js/modes/online/voice.js. Los audios están en voice/, uno por frase.
import { DATES } from '../engine/league.js';
import { CLASSIC, TOUR as TOUR_MODE, TOURNAMENT } from '../engine/names.js';
import { FULL_GAME, GAME_ROUNDS } from '../engine/rules.js';
import { cityName } from '../tessa/cities.js';
import { FIRST_ROUTE } from '../tessa/routes.js';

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
// Más de lo mismo, grabado después: también sirven en los dos formatos.
const MORE_LINES = {
  '2e': { 't3-b': 'Dos escalas. ¡Aquí cada punto vale!' }, '3t': { 't4-b': 'Tres tríos. ¡Esto se calienta!' },
  '2t1e': { 't5-a': '¡Atención, jugadores! Dos tríos y una escala.' }, '1t2e': { 't6-b': 'Esto se pone serio: un trío y dos escalas.' },
  sucia: { 'r9-d': '¡Última ronda! Del as al rey: escala sucia.' },
};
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

// Cuando iban iguales y decidió otra cosa: los puntos de cartas en Moderna, o las rondas ganadas en Clásica. Van en lugar de las de arriba.
const TIEBREAK = { win: { g4: '¡Qué final! ¡Ganaste en el desempate!' }, lose: { p4: '¡Por poquito! Se decidió en el desempate.' } };
// Quién se llevó el punto de la ronda, en Moderna.
const POINT = { mine: { k5: '¡Punto para ti!', k2: '¡Ronda ganada! Sumas un punto.' }, rival: { k3: 'Este punto se lo lleva un rival.', k4: 'Punto para tu rival. ¡A recuperarse!' } };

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

// Lo mismo en un duelo de Clásica, donde se suman puntos: [ronda, cuántas van jugadas, si la persona va adelante (1), igual (0) o atrás (-1), frases]. En las demás se dice sólo lo que toca.
const DUEL_POINTS = [['2t', 0, 0, DUEL_ROUND[0][2]], ['1t1e', 1, 1, { da3: DUEL_ROUND[2][2].da3 }], ['1t1e', 1, -1, { db3: DUEL_ROUND[4][2].db3 }]];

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
/** Lo que Luisa puede decir de una ronda, sin mirar cuándo. */
const linesOf = (id) => [...lineUp(Object.fromEntries((ROUND_LINES[FULL_GAME.indexOf(id)] ?? []).map((text, i) => [`r${FULL_GAME.indexOf(id) + 1}-${'abc'[i]}`, text]))), ...lineUp(MORE_LINES[id] ?? {})];
/** Las que son ciertas en ese lugar de la partida: ninguna dice «octava», «mitad» o «penúltima» cuando no lo es. */
const trueAt = (lines, number, total) => {
  const only = [[/comenzamos|partimos|empezar/i, number === 1], [/mitad/i, number === total / 2 || number === total / 2 + 1], [/penúltima/i, number === total - 1], [/casi terminamos/i, number >= total - 1], [/final|la última|^¡última|se juega todo/i, number === total], [/no decaiga/i, number > 2]];
  return lines.filter(({ text }) => {
    const said = ORDINALS.findIndex((o) => new RegExp(`${o} ronda`, 'i').test(text));
    return (said < 0 || said === number - 1) && only.every(([about, ok]) => ok || !about.test(text));
  });
};
/** Frases de una ronda. number y total: su lugar en esta partida. scoring: el modo. */
export function roundLines(id, number, total, scoring) {
  if (scoring !== TOURNAMENT) return trueAt(linesOf(id), number, total);
  // En un duelo sirven las que sólo dicen lo que toca, sin contar en qué ronda va ni hablar de puntos; las de partir, sólo al abrirlo. «Primera ronda» no: ahí es el nombre de una fase.
  return linesOf(id).filter((x) => !/ronda|mitad|terminamos|la última|se juega todo|punto/i.test(x.text) && (number === 1 || !/partimos|comenzamos|empezar/i.test(x.text)));
}
/** Las que abren una ronda de una fecha del tour (date: desde 1). La primera y la última ronda tienen las suyas; en las demás, las de siempre que en ese lugar sean ciertas: una fecha guardada en la 1.53 puede llevar las rondas en el orden contrario. */
export function leagueRoundLines(id, number, total, date) {
  if (number === 1 && id === GAME_ROUNDS[0]) return lineUp(date === 1 ? TOUR.first : date === DATES ? TOUR.last : TOUR.open);
  if (number === total && id === GAME_ROUNDS.at(-1)) return lineUp(TOUR.close);
  return roundLines(id, number, total, TOUR_MODE);
}
const FINISH = FIRST_ROUTE.at(-1);
/** Al partir hacia una ciudad del tour; last: es la última. Todas tienen su anuncio como próxima; como última, la de la primera ruta, y las demás comparten uno sin nombre. */
export function travelLines(cityId, last) {
  if (last) return lineUp(cityId === FINISH ? { [`m-${cityId}`]: `Última parada: ${cityName(cityId)}.` } : { 'm-ultima': '¡Última parada del tour!' });
  return lineUp({ [cityId === FINISH ? `m-${cityId}-proxima` : `m-${cityId}`]: `Próxima parada: ${cityName(cityId)}.` });
}
/** Final de una fecha del tour, según el lugar; tie: la persona compartió el primero. */
export const leagueEndLines = (place, tie = false) => (tie ? endLines('tie') : lineUp(TOUR.end[place]));
/** Final del tour, según el lugar en la tabla. */
export const tourEndLines = (place) => lineUp(place === 1 ? TOUR.champion : place <= 3 ? TOUR.podium : TOUR.over);
export const firstDownLines = (byRival) => FIRST_DOWN.map((x, i) => ({ ...x, file: file(`b${i + 1}`) })).filter((x) => byRival || !x.rival);
/** El final de una partida. how: 'win' | 'lose' | 'tie'. tiebreak: a la persona se la decidió un desempate. */
export const endLines = (how, { tiebreak = false } = {}) => (tiebreak ? lineUp(TIEBREAK[how]) : END[how].map((text, i) => ({ text, file: file(`${END_ID[how]}${i + 1}`) })));
export const pointLines = (mine) => lineUp(POINT[mine ? 'mine' : 'rival']);

const lineUp = (texts) => Object.entries(texts).map(([id, text]) => ({ text, file: file(id) }));
/** Todas las del torneo sobre el cuadro, por ocasión: 'fase-0' a 'fase-3', 'fuera', 'finalista', 'campeon' y 'estrella'. */
export const DUEL_LINES = Object.fromEntries(Object.entries(DUEL).map(([occasion, texts]) => [occasion, lineUp(texts)]));
/** tally: el formato. «Gana quien se lleve tres» sólo es cierto en Moderna. */
export const duelLines = (occasion, tally) => DUEL_LINES[occasion].filter((x) => tally !== CLASSIC || !/se lleve tres/.test(x.text));
/** Las que abren una ronda de duelo. wins: rondas ganadas, la persona primero. goal: las que hacen falta. Vacía si para ese marcador no hay. */
export const duelRoundLines = (id, wins, goal) => DUEL_ROUND.filter(([round, score, , only]) => round === id && score === wins.join('–') && (only ?? goal) === goal).flatMap(([, , texts]) => lineUp(texts));

/** Lo mismo en un duelo de Clásica. played: rondas jugadas; lead: 1 si la persona va adelante, 0 si van iguales, -1 si va atrás. */
export const duelPointLines = (id, played, lead) => DUEL_POINTS.filter((x) => x[0] === id && x[1] === played && x[2] === lead).flatMap((x) => lineUp(x[3]));

/** Una al azar que no sea la última que se usó. */
export function pickLine(lines, last, rng = Math.random) {
  const fresh = lines.length > 1 ? lines.filter((x) => x.file !== last) : lines;
  return fresh[Math.floor(rng() * fresh.length)] ?? null;
}

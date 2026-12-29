// Lo que Tessa grita desde su silla durante una partida, en el Tour y los sábados en Individual y el Torneo, mientras juega un rival: sólo reacciona a algo que acaba de pasar y que está a la vista de todos.
// En el Tour, pocas veces: una por ronda y cinco por partida, y casi siempre menos. Los sábados viene a acompañar y conversa mucho más (BESIDE). Nunca da pistas ni habla de cartas ajenas.
// Las frases, una lista por ocasión, están en tessa/voice.js. No conoce la pantalla ni la voz: dice qué ocasión es, y table/table.js la muestra.
import { tableOf } from '../engine/scoring.js';

const ME = 0; // la persona, en la mesa
export const MAX = 5; // por partida
/** Cuánto habla. max y round: por partida y por ronda · odds: por cuánto se multiplica lo seguido que comenta cada ocasión · rest: los ms que calla entre una y otra · all: si comenta también lo que sólo va los sábados */
export const TOUR = { max: MAX, round: 1, odds: 1, rest: 0 }, BESIDE = { max: 40, round: 6, odds: 4, rest: 25000, all: true };
/** De la que más importa a la que menos. when(hechos) · odds: qué tan seguido lo comenta · beside: sólo los sábados · each: cada cuántas vueltas se vuelve a pensar, si no es una vez por ronda. Su cara depende de la frase: FACES. */
export const CHEERS = [
  { id: 'volando', odds: .2, when: (f) => f.justDown && f.soon },
  { id: 'abre', odds: .25, when: (f) => f.justDown && f.first && !f.soon },
  { id: 'baja', odds: .2, when: (f) => f.justDown },
  { id: 'casi', odds: .2, when: (f) => f.down && f.cards <= 2 },
  { id: 'ultima', odds: .5, when: (f) => f.opens && f.round === f.rounds },
  { id: 'mitad', odds: .15, when: (f) => f.opens && f.round === f.rounds / 2 + 1 },
  { id: 'primero', odds: .12, when: (f) => f.opens && f.round > 2 && f.place === 1 && !f.tied },
  { id: 'remontar', odds: .12, when: (f) => f.opens && f.round > 4 && f.place === f.seats },
  { id: 'racha', odds: .08, when: (f) => f.opens && f.won === true },
  { id: 'revancha', odds: .1, when: (f) => f.opens && f.won === false },
  { id: 'les-queda', odds: .2, beside: true, when: (f) => f.theirLow },
  { id: 'bajaron', odds: .15, beside: true, when: (f) => f.theyJustDown },
  { id: 'mazo', odds: .25, beside: true, when: (f) => f.reshuffled },
  { id: 'calma', odds: .12, when: (f) => !f.down && f.theirs === f.seats - 1 },
  { id: 'larga', odds: .1, when: (f) => !f.down && !f.theirs && f.lap >= 9 },
  { id: 'calma', odds: .1, beside: true, when: (f) => !f.down && f.theirs > 0 && f.lap >= 5 },
  { id: 'charla', odds: .12, beside: true, each: 4, when: (f) => f.lap > 1 },
];

/** Con qué pose dice cada frase (POSES, en tessa/poses.js): la misma emoción en la cara, en la voz y en el texto. Si hay dos, no repite la de la vez anterior. */
export const FACES = {
  primero: ['bravo', 'grito'], abriste: ['grito', 'bravo'], bajada: ['bravo', 'confio'], 'asi-se-juega': ['confio', 'bravo'], eso: ['bravo', 'confio'], bravo: ['bravo', 'grito'],
  'que-mano': ['asombro'], 'no-lo-creo': ['asombro'], lapiz: ['asombro'], 'tan-rapido': ['asombro'], recien: ['asombro'], 'ni-yo-la-vi': ['asombro'],
  poquito: ['dedos', 'ojos'], 'ya-casi': ['dedos', 'unas'], 'no-puedo-mirar': ['ojos'], viene: ['unas', 'ojos'], 'nadie-respire': ['silencio'], dedos: ['dedos'], tiembla: ['unas'],
  'la-ultima': ['grito', 'confio'], disfrutar: ['bravo'], 'ultimo-esfuerzo': ['grito', 'confio'], 'tu-puedes': ['confio', 'grito'], mitad: ['grito', 'bravo'], 'otra-mitad': ['grito', 'confio'],
  'vas-primero': ['confio', 'bravo'], 'vas-ganando': ['silencio'], 'no-aflojes': ['confio', 'grito'], salsa: ['confio', 'bravo'],
  'a-remontar': ['grito', 'confio'], 'se-da-vuelta': ['grito', 'confio'], 'sin-rendirse': ['confio', 'grito'], confio: ['confio'], contigo: ['respira', 'confio'], salimos: ['confio', 'grito'],
  'otra-igual': ['bravo', 'confio'], 'con-todo': ['confio', 'bravo'], 'quien-te-pare': ['bravo', 'confio'], 'que-ronda': ['bravo', 'asombro'], 'ni-me-creo': ['asombro'],
  'ya-paso': ['respira', 'confio'], nuestra: ['confio', 'grito'], 'es-ahora': ['grito', 'confio'], 'esa-ya-se-fue': ['respira'], 'nos-toca': ['grito', 'confio'], borron: ['confio', 'respira'],
  calma: ['respira'], 'nadie-se-rinde': ['confio', 'grito'], 'yo-sigo': ['respira', 'confio'], respira: ['respira'], 'paso-a-paso': ['respira'], animo: ['grito', 'confio'], concentracion: ['respira'],
  'que-se-bajen': ['confio'], ay: ['unas', 'ojos'], 'le-queda-una': ['ojos'], nervios: ['unas'], ojo: ['ojos'], 'se-acabo-el-mazo': ['asombro'],
  'ronda-larga': ['unas', 'ojos'], unas: ['unas'], 'quien-baja': ['dedos', 'ojos'], 'dar-algo': ['unas', 'ojos'],
};
/** La pose para esa frase. memo.face: la última que se vio en la partida. */
export function faceFor(line, memo) { return (memo.face = FACES[line].find((x) => x !== memo.face) ?? FACES[line][0]); }

/** Lo que está a la vista cuando le toca a un rival. */
function cheerFacts(s) {
  const { hands, downTurn, turnCount, scores, rounds, roundIndex, players, history } = s;
  const seats = players.length, table = scores.length ? tableOf(s) : null, me = table?.find((x) => x.player === ME);
  const last = scores.at(-1), ago = (t) => t !== null && turnCount - t < seats, moves = history.slice(-seats);
  return {
    theirLow: hands.some((x, i) => i !== ME && x.length === 1), theyJustDown: downTurn.some((t, i) => i !== ME && ago(t)), reshuffled: moves.some((x) => x.type === 'reshuffle'),
    seats, down: downTurn[ME] !== null, first: downTurn.every((t, i) => i === ME || t === null || t > downTurn[ME]),
    justDown: downTurn[ME] !== null && turnCount - downTurn[ME] < seats, soon: downTurn[ME] !== null && downTurn[ME] < 3 * seats, theirs: downTurn.filter((t, i) => i !== ME && t !== null).length,
    cards: hands[ME].length, lap: Math.floor(turnCount / seats) + 1, opens: turnCount < seats, round: roundIndex + 1, rounds: rounds.length,
    won: last ? last[ME] === 0 : null, place: me?.place ?? null, tied: !!me && table.filter((x) => x.place === me.place).length > 1,
  };
}

/**
 * Qué dice ahora, si dice algo. memo: { said: rondas en que ya habló, tried: 'ronda-ocasión' ya pensadas, face: la última pose }, que se guarda con la partida: así
 * una misma ocasión se sortea una sola vez, aunque se recargue. sayable(id): si le queda alguna frase que no esté muy fresca. skip: las que en esa mesa no serían ciertas. pace: cuánto habla ahí.
 */
export function cheerFor(state, memo, rng = Math.random, sayable = () => true, skip = [], pace = TOUR) {
  const f = cheerFacts(state);
  if (memo.said.length >= (f.round < f.rounds ? pace.max - 1 : pace.max) || memo.said.filter((x) => x === f.round).length >= pace.round) return null; // la última se guarda para la ronda final
  for (const c of CHEERS) {
    const key = `${f.round}-${c.id}${c.each ? `-${Math.floor(f.lap / c.each)}` : ''}`;
    if ((c.beside && !pace.all) || skip.includes(c.id) || memo.tried.includes(key) || !c.when(f)) continue;
    memo.tried.push(key);
    if (rng() < c.odds * pace.odds && sayable(c.id)) { memo.said.push(f.round); return c; }
    return null; // a lo más una idea por turno
  }
  return null;
}

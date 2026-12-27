/** Puntos que suma una carta que te queda en la mano. Gana quien junta menos. */
import { CLASSIC, INDIVIDUAL, MODERN, PAIRS, TOUR, TOURNAMENT } from './names.js';
export function cardPoints(c) {
  if (c.joker) return 30;
  if (c.rank === 1) return 20;
  return Math.min(c.rank, 10);
}
export const handPoints = (cards) => cards.reduce((s, c) => s + cardPoints(c), 0);

/** scores: [ronda][jugador] → total por jugador */
export const totals = (scores, players) =>
  Array.from({ length: players }, (_, p) => scores.reduce((s, r) => s + r[p], 0));

const MODERN_RULE = '+1 por ronda ganada y −1 por cada 100 puntos. Si empatan, gana quien tenga menos puntos.';
/** Los modos con guardado y estrellas. Sus claves son las de siempre, porque con ellas se guarda el avance: `torneo` fue la Copa hasta la 1.71 y ahora es Parejas.
    tally: el formato de una partida que no lo diga (TALLIES). duel: de a dos. about: de qué se trata, al empezar. tallies: lo que un formato tiene de propio en ese modo. */
export const SCORING = {
  [INDIVIDUAL]: { name: 'Individual', tally: CLASSIC, about: 'Juegas por tu cuenta contra uno, dos o tres rivales.' },
  [PAIRS]: { name: 'Parejas', tally: MODERN, about: 'Tú y tu pareja contra otros dos. En tu turno puedes mirar sus cartas, y te pregunta antes de bajarse.' },
  [TOURNAMENT]: {
    name: 'Torneo', tally: MODERN, duel: true, about: 'Duelos de a dos, de 3 rondas; la final, de 5. Quien pierde queda fuera.',
    tallies: {
      [CLASSIC]: { about: 'Se juegan todas las rondas y gana quien suma menos puntos', rule: 'Gana el duelo quien suma menos puntos en todas sus rondas. Si empatan, quien ganó más.' },
      [MODERN]: { about: 'Gana quien se lleva más rondas', rule: 'Gana el duelo quien se lleva más rondas. Los puntos de cartas no cuentan.' },
    },
  },
  [TOUR]: { name: 'Tour mundial', short: 'Tour', tally: MODERN, league: true, about: '15 ciudades y dos rivales distintos en cada una. Primero suma 3 puntos y segundo, 1.' },
};
/** Los dos formatos, que se eligen al empezar en todos los modos; el de un tour vale para sus quince partidas, y su tabla es la misma con cualquiera.
    `copa` es Moderna: se llamó Copa hasta la 1.72, y conserva su clave porque con ella se guarda. */
export const TALLIES = {
  [CLASSIC]: { name: 'Clásica', about: 'Gana quien termina con menos puntos', rule: 'Gana quien termina con menos puntos.' },
  [MODERN]: { name: 'Moderna', about: '+1 por ronda ganada, −1 por cada 100 puntos', rule: MODERN_RULE },
};
/** Un formato como se juega en ese modo: { name, about, rule }. */
export const formatOf = (scoring, tally) => ({ ...TALLIES[tally], ...SCORING[scoringOf(scoring)].tallies?.[tally] });
/** El formato de una partida, de un tour o de un torneo. Las guardadas antes de poder elegirlo no lo dicen (el tour, hasta la 1.58; el torneo, hasta la 1.72; las demás, hasta la 1.71), ni las que se juegan en línea: es el de su modo. */
export const tallyOf = ({ tally, scoring }) => (Object.hasOwn(TALLIES, tally ?? '') ? tally : SCORING[scoringOf(scoring)].tally);
/** El de un tour o un torneo, que guardan el formato pero no el modo. */
export const tourTally = ({ tally }) => tallyOf({ tally, scoring: TOUR });
export const tournamentTally = ({ tally }) => tallyOf({ tally, scoring: TOURNAMENT });
/** ¿Se suman puntos por ronda ganada? Es Moderna, menos en el torneo. */
export const byCups = (s) => tallyOf(s) === MODERN && !byDuel(s.scoring);
/** ¿Se juega por fechas, con tabla? Por dentro se llama «invertido» porque reemplazó a la Copa invertida, y conserva a sus rivales, colores y estrellas. */
export const byLeague = (id) => !!SCORING[scoringOf(id)].league;
/** ¿Es un duelo del torneo? */
export const byDuel = (id) => !!SCORING[scoringOf(id)].duel;
/** ¿Es un duelo que se gana por rondas? En uno de formato Clásica cuentan los puntos de cartas, como en cualquier partida. */
export const byWins = (s) => byDuel(s.scoring) && tallyOf(s) === MODERN;
export const scoringOf = (id) => (Object.hasOwn(SCORING, id) ? id : INDIVIDUAL);

/** Rondas que ganó cada uno. Sólo quien cierra la ronda queda en 0: cualquier carta en la mano vale algo. */
const roundsWon = (scores, players) => Array.from({ length: players }, (_, p) => scores.filter((r) => r[p] === 0).length);
/** Puntos de Moderna por jugador. */
export const cups = (scores, players) => roundsWon(scores, players).map((n, p) => n - Math.floor(totals(scores, players)[p] / 100));

/** Quién se lleva una ronda de duelo: quien cerró o, si nadie cerró, quien tenga menos puntos en la mano. null si empatan: se repite. */
export const duelWinner = ([a, b]) => (a === b ? null : a < b ? 0 : 1);
/** Rondas de duelo que lleva ganadas cada uno. */
export const duelWins = (scores) => [0, 1].map((p) => scores.filter((r) => duelWinner(r) === p).length);
/** ¿Alguien juntó ya las rondas que hacen falta (goal)? */
export const duelOver = (scores, goal) => Math.max(...duelWins(scores)) >= goal;

/** Ordena filas { total, cup, wins, won } y les pone su lugar; con el mismo resultado lo comparten. cup es null en Clásica; wins sólo está en los duelos por rondas, y ahí las cartas no desempatan; won, las rondas ganadas, sólo donde desempatan: en Clásica, en el tour y en los duelos. */
export function rank(rows) {
  const order = (a, b) => (a.wins !== undefined ? b.wins - a.wins : b.cup - a.cup || a.total - b.total || (b.won ?? 0) - (a.won ?? 0));
  return rows.map((r) => ({ ...r, place: 1 + rows.filter((x) => order(x, r) < 0).length })).sort(order);
}

/** Tabla de posiciones: [{ player, total, cup, place }], y en los duelos por rondas wins, del primero al último. tally: el formato, si la partida lo dice. */
export function ranking(scores, players, scoring, tally) {
  const isCup = byCups({ scoring, tally }), wins = byWins({ scoring, tally }) ? duelWins(scores) : null;
  const cup = isCup ? cups(scores, players) : null, won = !isCup && !wins && (byLeague(scoring) || byDuel(scoring)) ? roundsWon(scores, players) : null;
  return rank(totals(scores, players).map((total, player) => ({ player, total, cup: cup && cup[player], ...(wins && { wins: wins[player] }), ...(won && { won: won[player] }) })));
}
/** La tabla de una partida, por su estado. scores: hasta otra ronda. */
export const tableOf = (s, scores = s.scores) => ranking(scores, s.players.length, s.scoring, s.tally);
/** Cómo le fue a alguien: { won, how: 'win' | 'lose' | 'tie', tiebreak }. tiebreak: iba igual que el otro en lo que manda y decidió lo que sigue. */
export function outcomeOf(table, me = 0) {
  const [first, second] = table, mine = table.find((r) => r.player === me), won = mine.place === 1, tie = second.place === 1, main = (r) => r.wins ?? r.cup ?? r.total;
  return { won, how: tie ? 'tie' : won ? 'win' : 'lose', tiebreak: !tie && main(mine) === main(won ? second : first) };
}
/** Cómo se gana esa partida, en una línea. */
export const ruleOf = (s) => formatOf(s.scoring, tallyOf(s)).rule + (byLeague(s.scoring) && !byCups(s) ? ' Si empatan, quien ganó más rondas.' : '');

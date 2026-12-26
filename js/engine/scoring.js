/** Puntos que suma una carta que te queda en la mano. Gana quien junta menos. */
export function cardPoints(c) {
  if (c.joker) return 30;
  if (c.rank === 1) return 20;
  return Math.min(c.rank, 10);
}
export const handPoints = (cards) => cards.reduce((s, c) => s + cardPoints(c), 0);

/** scores: [ronda][jugador] → total por jugador */
export const totals = (scores, players) =>
  Array.from({ length: players }, (_, p) => scores.reduce((s, r) => s + r[p], 0));

const CUP_RULE = '+1 por ronda ganada y −1 por cada 100 puntos. Si empatan, gana quien tenga menos puntos.';
/** Cómo se decide la partida. cups: por puntos de copa. duel: de a dos y por rondas ganadas. about: lo que se dice al elegirlo, si no basta la regla. */
export const SCORING = {
  clasica: { name: 'Clásica', rule: 'Gana quien termina con menos puntos.' },
  torneo: { name: 'Copa', cups: true, rule: CUP_RULE },
  eliminatoria: { name: 'Torneo', duel: true, rule: 'Gana el duelo quien se lleva más rondas. Los puntos de cartas no cuentan.', about: 'Duelos de a dos, al mejor de 3 rondas; la final, de 5. Quien pierde queda fuera.' },
  invertido: { name: 'Tour mundial', short: 'Tour', cups: true, league: true, rule: CUP_RULE, about: '15 ciudades y dos rivales distintos en cada una. Primero suma 3 puntos y segundo, 1.' },
};
/** Los dos puntajes de un tour: se elige al empezarlo y vale para sus quince partidas. La tabla del tour es la misma con cualquiera. */
export const TALLIES = {
  copa: { name: 'Copa', about: '+1 por ronda ganada, −1 por cada 100 puntos', rule: CUP_RULE },
  clasico: { name: 'Clásico', about: 'Gana quien termina con menos puntos', rule: 'Gana quien termina con menos puntos. Si empatan, quien ganó más rondas.' },
};
/** El puntaje de un tour o de una de sus partidas. Hasta la 1.58 no se elegía ni se guardaba: era siempre de copa. */
export const tallyOf = ({ tally }) => (Object.hasOwn(TALLIES, tally ?? '') ? tally : 'copa');
/** ¿Se juega por puntos de copa? */
const byCups = (id) => !!SCORING[scoringOf(id)].cups;
/** ¿Se juega por fechas, con tabla? Por dentro se llama «invertido» porque reemplazó a la Copa invertida, y conserva a sus rivales, colores y estrellas. */
export const byLeague = (id) => !!SCORING[scoringOf(id)].league;
/** ¿Es un duelo del torneo? */
export const byDuel = (id) => !!SCORING[scoringOf(id)].duel;
export const scoringOf = (id) => (Object.hasOwn(SCORING, id) ? id : 'clasica');

/** Rondas que ganó cada uno. Sólo quien cierra la ronda queda en 0: cualquier carta en la mano vale algo. */
const roundsWon = (scores, players) => Array.from({ length: players }, (_, p) => scores.filter((r) => r[p] === 0).length);
/** Puntos de copa por jugador. */
export const cups = (scores, players) => roundsWon(scores, players).map((n, p) => n - Math.floor(totals(scores, players)[p] / 100));

/** Quién se lleva una ronda de duelo: quien cerró o, si nadie cerró, quien tenga menos puntos en la mano. null si empatan: se repite. */
export const duelWinner = ([a, b]) => (a === b ? null : a < b ? 0 : 1);
/** Rondas de duelo que lleva ganadas cada uno. */
export const duelWins = (scores) => [0, 1].map((p) => scores.filter((r) => duelWinner(r) === p).length);
/** goal: rondas ganadas que hacen falta. */
export const duelOver = (scores, goal) => Math.max(...duelWins(scores)) >= goal;

/** Ordena filas { total, cup, wins, won } y les pone su lugar; con el mismo resultado lo comparten. cup es null si no se juega por copas; wins sólo está en los duelos, y ahí las cartas no desempatan; won, las rondas ganadas, sólo en un tour clásico, donde desempatan. */
export function rank(rows) {
  const order = (a, b) => (a.wins !== undefined ? b.wins - a.wins : b.cup - a.cup || a.total - b.total || (b.won ?? 0) - (a.won ?? 0));
  return rows.map((r) => ({ ...r, place: 1 + rows.filter((x) => order(x, r) < 0).length })).sort(order);
}

/** Tabla de posiciones: [{ player, total, cup, place }], y en los duelos wins, del primero al último. tally: el puntaje, si es una partida del tour. */
export function ranking(scores, players, scoring, tally) {
  const classic = byLeague(scoring) && tallyOf({ tally }) === 'clasico';
  const cup = byCups(scoring) && !classic ? cups(scores, players) : null, wins = byDuel(scoring) ? duelWins(scores) : null, won = classic ? roundsWon(scores, players) : null;
  return rank(totals(scores, players).map((total, player) => ({ player, total, cup: cup && cup[player], ...(wins && { wins: wins[player] }), ...(won && { won: won[player] }) })));
}
/** La tabla de una partida, por su estado. scores: hasta otra ronda. */
export const tableOf = (s, scores = s.scores) => ranking(scores, s.players.length, s.scoring, s.tally);
/** Cómo se gana esa partida, en una línea. */
export const ruleOf = (s) => (byLeague(s.scoring) ? TALLIES[tallyOf(s)] : SCORING[scoringOf(s.scoring)]).rule;

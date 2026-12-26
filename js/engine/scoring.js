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
/** ¿Se juega por puntos de copa? */
export const byCups = (id) => !!SCORING[scoringOf(id)].cups;
/** ¿Se juega por fechas, con tabla? Por dentro se llama «invertido» porque reemplazó a la Copa invertida, y conserva a sus rivales, colores y estrellas. */
export const byLeague = (id) => !!SCORING[scoringOf(id)].league;
/** ¿Es un duelo del torneo? */
export const byDuel = (id) => !!SCORING[scoringOf(id)].duel;
export const scoringOf = (id) => (Object.hasOwn(SCORING, id) ? id : 'clasica');

/** Puntos de copa por jugador. Sólo quien cierra la ronda queda en 0: cualquier carta en la mano vale algo. */
export const cups = (scores, players) =>
  totals(scores, players).map((t, p) => scores.filter((r) => r[p] === 0).length - Math.floor(t / 100));

/** Quién se lleva una ronda de duelo: quien cerró o, si nadie cerró, quien tenga menos puntos en la mano. null si empatan: se repite. */
export const duelWinner = ([a, b]) => (a === b ? null : a < b ? 0 : 1);
/** Rondas de duelo que lleva ganadas cada uno. */
export const duelWins = (scores) => [0, 1].map((p) => scores.filter((r) => duelWinner(r) === p).length);
/** goal: rondas ganadas que hacen falta. */
export const duelOver = (scores, goal) => Math.max(...duelWins(scores)) >= goal;

/** Ordena filas { total, cup, wins } y les pone su lugar; con el mismo resultado lo comparten. cup es null si no se juega por copas; wins sólo está en los duelos, y ahí las cartas no desempatan. */
export function rank(rows) {
  const order = (a, b) => (a.wins !== undefined ? b.wins - a.wins : b.cup - a.cup || a.total - b.total);
  return rows.map((r) => ({ ...r, place: 1 + rows.filter((x) => order(x, r) < 0).length })).sort(order);
}

/** Tabla de posiciones: [{ player, total, cup, place }], y en los duelos wins, del primero al último. */
export function ranking(scores, players, scoring) {
  const cup = byCups(scoring) ? cups(scores, players) : null, wins = byDuel(scoring) ? duelWins(scores) : null;
  return rank(totals(scores, players).map((total, player) => ({ player, total, cup: cup && cup[player], ...(wins && { wins: wins[player] }) })));
}

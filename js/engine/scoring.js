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
/** Cómo se decide la partida. cups: por puntos de torneo. about: lo que se dice al elegirlo, si no basta la regla. */
export const SCORING = {
  clasica: { name: 'Clásica', rule: 'Gana quien termina con menos puntos.' },
  torneo: { name: 'Torneo', cups: true, rule: CUP_RULE },
  invertido: { name: 'Invertido', cups: true, rule: CUP_RULE, about: 'Torneo corto que parte por la ronda más difícil. Se puntúa igual que el torneo.' },
};
/** ¿Se juega por puntos de torneo? */
export const byCups = (id) => !!SCORING[scoringOf(id)].cups;
export const scoringOf = (id) => (Object.hasOwn(SCORING, id) ? id : 'clasica');

/** Puntos de torneo por jugador. Sólo quien cierra la ronda queda en 0: cualquier carta en la mano vale algo. */
export const cups = (scores, players) =>
  totals(scores, players).map((t, p) => scores.filter((r) => r[p] === 0).length - Math.floor(t / 100));

/** Ordena filas { total, cup } y les pone su lugar; con el mismo resultado lo comparten. cup es null en la clásica. */
export function rank(rows) {
  const order = (a, b) => b.cup - a.cup || a.total - b.total;
  return rows.map((r) => ({ ...r, place: 1 + rows.filter((x) => order(x, r) < 0).length })).sort(order);
}

/** Tabla de posiciones: [{ player, total, cup, place }], del primero al último. */
export function ranking(scores, players, scoring) {
  const cup = byCups(scoring) ? cups(scores, players) : null;
  return rank(totals(scores, players).map((total, player) => ({ player, total, cup: cup && cup[player] })));
}

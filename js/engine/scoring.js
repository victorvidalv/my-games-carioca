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

/** Índices con el menor total (puede haber empate). */
export function winners(total) {
  const min = Math.min(...total);
  return total.flatMap((t, i) => (t === min ? [i] : []));
}

/** Lugar de cada jugador según el total: con el mismo puntaje comparten lugar. */
export const standings = (totals) => totals.map((total, player) => ({ player, total, place: 1 + totals.filter((t) => t < total).length }))
  .sort((a, b) => a.total - b.total);

// Pistas: qué tan probable es que una carta le sirva al jugador siguiente, según lo que se le ha visto
// tomar, botar y dejar pasar del pozo, y las copias que todavía pueden salir. Nunca mira su mano.
//
// WEIGHTS sale de comparar esas pistas con lo que de verdad servía en 2,7 millones de cartas de partidas entre
// rivales, ronda por ronda: cuando aquí dice 30 %, sirve cerca de 30 de cada 100 veces.
// Orden de las pistas (igual, a 1, a 2 y a 3 de distancia son de número; las tres últimas, de la misma pinta):
//   base, vuelta | mismo número: tomó, botó, botó hace rato, dejó pasar, dejó pasar hace rato, copias que quedan |
//   tomó a 1, 2, 3 | botó a 1, 2, 3, hace rato | dejó pasar esa misma, a 1, 2, 3, hace rato |
//   copias que quedan de esa misma, a 1, 2, 3 | tres seguidas posibles, cuatro seguidas posibles
const WEIGHTS = {
  'trio,trio': [-1.95, 1.71, 0.32, -4.17, -2.6, -1.36, -0.26, 0.98, -0.6, -0.39, -0.63, -0.14, -0.01, -0.05, 0, -0.18, -0.03, -0.02, -0.02, 0.15, -0.11, -0.24, -0.29, -0.3, -0.25, 0.27],
  'trio,escala': [-2.61, -0.25, 0.01, -0.59, -0.27, -0.22, 0.24, 0.24, 1.02, 0.77, 0.25, -0.29, -0.25, -0.29, -0.24, -0.99, -0.07, -0.07, -0.05, 0.08, -0.01, 0.31, 0.14, -0.05, -0.09, 0.1],
  'escala,escala': [-2.81, 0.02, -0.61, -0.23, -0.15, -0.03, 0.01, -0.32, 1.78, 1.13, 0.42, -0.63, -0.48, -0.4, -0.41, -1.2, -0.24, -0.14, -0.04, -0.05, -0.02, 0.63, 0.3, 0.04, -0.05, 0.07],
  'trio,trio,trio': [-1.55, 0.32, 0.99, -4.7, -2.71, -1.47, -0.85, 0.89, -0.21, -0.38, -0.17, 0.01, -0.04, -0.02, 0.13, 0.03, 0.04, 0.05, -0.04, 0.2, -0.01, -0.3, -0.23, -0.1, 0.02, 0.12],
  'trio,trio,escala': [-1.77, -0.22, 0.58, -1.06, -0.76, -0.72, -0.36, 0.53, 0.56, 0.41, 0.12, -0.23, -0.22, -0.22, -0.16, -0.36, -0.1, -0.08, -0.03, 0.04, 0.05, 0.02, -0.06, -0.12, -0.1, 0.16],
  'trio,escala,escala': [-2.13, -0.15, -0.06, -0.45, -0.27, -0.22, -0.02, 0.09, 1.07, 0.71, 0.31, -0.47, -0.36, -0.25, -0.29, -0.63, -0.16, -0.08, -0.08, 0, 0.02, 0.34, 0.13, -0.06, -0.2, 0.21],
  'escala,escala,escala': [-2.54, -0.01, -0.43, -0.26, -0.25, -0.04, 0.04, -0.35, 1.51, 0.97, 0.3, -0.6, -0.49, -0.35, -0.38, -1.07, -0.33, -0.17, -0.16, -0.1, 0.06, 0.72, 0.36, 0.03, -0.1, 0.07],
  'trio,trio,trio,trio': [-1.05, -0.47, 0.96, -3.4, -2.43, -1.84, -1.45, 0.83, -0.3, -0.26, -0.23, -0.17, -0.09, -0.12, 0.01, 0.03, -0.04, -0.05, -0, 0.11, 0.04, -0.13, -0.12, -0.16, -0.07, 0.13],
  'sucia': [1.37, -0.1, -6.56, -4.05, -3.38, -2.23, -1.75, -1.07, 0.03, 0.01, -0.04, -0.05, 0.01, 0.01, 0.13, -0.22, -0.01, -0.01, 0.01, 0.06, -0.02, -0.14, -0.03, 0.04, 0.11, -0.01],
  'real': [-3.31, 0.59, -3.24, -0.23, -0.06, 0.03, 0.1, -0.52, 1.25, 1.22, 1.33, -0.94, -0.93, -0.82, -0.62, -1.2, -0.58, -0.62, -0.57, -0.38, -0.76, 0.82, 0.76, 0.76, 0.17, -0.36],
};
const SIZE = 26, OLD = 3; // vueltas tras las que algo pasó "hace rato"

/** Lo que se ha visto del siguiente, con el turno en que pasó. `recalls`: cuántas cartas de cada tipo recuerda este nivel. */
export function trail(view, recalls = Infinity) {
  const n = view.players.length, next = (view.me + 1) % n, took = [], dropped = [], passed = [];
  let top = null, turns = 0, drew = false;
  for (const { type, player, card } of view.history) {
    if (type === 'reshuffle') continue;
    if (type === 'take') { if (player === next) { took.push([card, turns]); drew = true; } top = null; continue; }
    if (player === next) {
      if (top && !drew) passed.push([top, turns]); // la tenía a mano y prefirió el mazo
      dropped.push([card, turns]);
    }
    top = card; drew = false;
    if (player >= 0) turns++;
  }
  const last = (list) => (recalls === Infinity ? list : list.slice(-recalls));
  return { took: last(took), dropped: last(dropped), passed: last(passed), turns, laps: turns / n, late: OLD * n };
}

/** Probabilidad (0 a 1) de que la carta acerque al siguiente a bajarse. `left`: copias que pueden salir, de unseen(). */
export function chanceItHelps(card, view, left, seen) {
  const weights = WEIGHTS[view.needs] ?? WEIGHTS.sucia, f = new Float32Array(SIZE), { rank, suit } = card;
  f[0] = 1; f[1] = Math.min(seen.laps, 15) / 10;
  const add = (list, same, near, sameOld = same, nearOld = 0, exact = 0) => {
    for (const [c, when] of list) {
      if (c.joker) continue;
      const d = Math.abs(c.rank - rank), gap = Math.min(d, 13 - d), old = seen.turns - when > seen.late;
      if (gap === 0) { f[old ? sameOld : same]++; if (exact && c.suit === suit) f[exact]++; }
      else if (gap <= 3 && c.suit === suit) f[old && nearOld ? nearOld : near + gap - 1]++;
    }
  };
  add(seen.took, 2, 8);
  add(seen.dropped, 3, 11, 4, 14);
  add(seen.passed, 5, 16, 6, 19, 15);
  const at = (d) => left[suit * 13 + ((rank + d + 25) % 13)];
  const [d3, d2, d1, u1, u2, u3] = [at(-3), at(-2), at(-1), at(1), at(2), at(3)];
  f[7] = (left[rank - 1] + left[rank + 12] + left[rank + 25] + left[rank + 38]) / 4;
  f[20] = at(0); f[21] = (u1 + d1) / 2; f[22] = (u2 + d2) / 2; f[23] = (u3 + d3) / 2;
  f[24] = (u1 * u2 + u1 * d1 + d1 * d2) / 4;
  f[25] = (u1 * u2 * u3 + d1 * u1 * u2 + d2 * d1 * u1 + d3 * d2 * d1) / 8;
  let z = 0;
  for (let i = 0; i < SIZE; i++) z += weights[i] * f[i];
  return 1 / (1 + Math.exp(-z));
}

// Una persona que juega sin pensar mucho: sube lo que puede, da vuelta lo que puede y, si no, saca del mazo. No mira lo tapado ni se arrepiente.
// Cuántas veces gana un mismo reparto dice qué tan difícil es: con eso se eligen los de cada nivel (tools/solitarios.js). No se usa al jugar.
import { apply, copyState, finish, isLegal, KING, listMoves, rankOf, readMove } from './rules.js';

/** Lo que haría ahora, o null para sacar del mazo. */
function pick(s, rng) {
  const good = [];
  for (const move of listMoves(s)) {
    const m = readMove(move);
    let worth = 0;
    if (m.to === 'home') worth = m.from === 'waste' ? 6 : s.cols[m.at].up.length === 1 && s.cols[m.at].down.length ? 9 : 5;
    else if (m.from === 'col') {
      const { up, down } = s.cols[m.at];
      if (m.count !== up.length) continue;              // no parte una fila
      if (down.length) worth = 7 + down.length * .3;     // da vuelta una carta
      else if (rankOf(up[0]) !== KING && (rankOf(s.waste.at(-1) ?? 0) === KING || s.cols.some((c) => c.down.length && rankOf(c.up[0]) === KING))) worth = 3; // hace lugar para un rey
    } else if (m.from === 'waste') worth = rankOf(s.waste.at(-1)) === KING ? 4 : 3.5;
    if (worth) good.push([worth + rng() * 3, move]);
  }
  if (!good.length || rng() < .04) return null; // a veces no la ve
  return good.sort((a, b) => b[0] - a[0])[0][1];
}

/** Juega un reparto así. Devuelve las jugadas con que ganó, o null. */
export function playCasually(start, take, rng) {
  const s = copyState(start), log = [];
  let idle = 0;
  while (log.length < 600) {
    if (finish(s, take)) return log;
    const move = pick(s, rng) ?? 'd';
    if (move !== 'd') idle = 0;
    else if (!isLegal(s, 'd') || idle++ > 2 * (s.stock.length + s.waste.length) + 4) return null;
    apply(s, move, take);
    log.push(move);
  }
  return null;
}
/** Qué parte de las partidas gana, de 0 a 1, y las jugadas de la más corta, si ganó alguna. */
export function easeOf(start, take, rng, games = 60) {
  const won = Array.from({ length: games }, () => playCasually(start, take, rng)).filter(Boolean);
  return { ease: won.length / games, best: won.sort((a, b) => a.length - b.length)[0] ?? null };
}

// Las reglas del solitario clásico, de siete columnas. No conoce la pantalla, el reloj ni el guardado.
// Una carta es un número de 0 a 51, el mismo de cardKey (js/engine/cards.js): pinta * 13 + número - 1. Las pintas impares son rojas.
// El estado: { stock, waste, homes, cols, laps }
//   stock: el mazo, con la de arriba al final. waste: el pozo, igual. homes: cuántas cartas lleva cada pinta en su casa, desde el as. cols: siete { down: tapadas, up: a la vista }. laps: veces que el pozo volvió a ser mazo.
// Una jugada es un texto corto, y así se guarda la partida entera (game.js): 'd' saca del mazo o lo da vuelta; las demás son de dónde, a dónde y, si son varias cartas, cuántas:
//   'w3' del pozo a la columna 3 · 'wh' del pozo a su casa · '2h' de la columna 2 a su casa · '254' cuatro cartas de la columna 2 a la 5 · 'c4' de la casa de tréboles (a, b, c, d) a la columna 4
import { createRng, shuffle } from '../../engine/rng.js';

export const COLUMNS = 7, SUITS = 4, KING = 13;
export const rankOf = (c) => c % 13 + 1, suitOf = (c) => Math.floor(c / 13), isRed = (c) => suitOf(c) % 2 === 1;
/** ¿Puede ir la carta a sobre la carta b, en una columna? */
export const stacks = (a, b) => isRed(a) !== isRed(b) && rankOf(a) === rankOf(b) - 1;
const HOMES = 'abcd';
export const homeKey = (suit) => HOMES[suit];

/** El reparto de una semilla: siempre el mismo. */
export function deal(seed) {
  const cards = shuffle(Array.from({ length: 52 }, (_, i) => i), createRng(seed));
  const cols = Array.from({ length: COLUMNS }, (_, i) => { const mine = cards.splice(0, i + 1); return { down: mine.slice(0, -1), up: mine.slice(-1) }; });
  return { stock: cards, waste: [], homes: Array(SUITS).fill(0), cols, laps: 0 };
}

export const copyState = ({ stock, waste, homes, cols, laps }) => ({ stock: [...stock], waste: [...waste], homes: [...homes], cols: cols.map(({ down, up }) => ({ down: [...down], up: [...up] })), laps });
export const isWon = ({ homes }) => homes.every((n) => n === KING);
export const goesHome = ({ homes }, card) => homes[suitOf(card)] === rankOf(card) - 1;
export const fitsColumn = ({ cols }, card, i) => (cols[i].up.length ? stacks(card, cols[i].up.at(-1)) : rankOf(card) === KING);

/** Lo que dice una jugada: { from: 'stock' | 'waste' | 'col' | 'home', at, to: 'col' | 'home', into, count }. */
export function readMove(move) {
  if (move === 'd') return { from: 'stock' };
  const [a, b, n] = [move[0], move[1], move.slice(2)], out = a === 'w' ? { from: 'waste' } : HOMES.includes(a) ? { from: 'home', at: HOMES.indexOf(a) } : { from: 'col', at: Number(a) };
  return { ...out, ...(b === 'h' ? { to: 'home' } : { to: 'col', into: Number(b) }), count: n ? Number(n) : 1 };
}
export const colMove = (from, to, count) => `${from}${to}${count > 1 ? count : ''}`;

/** Las cartas que mueve una jugada, en su orden; vacío si no hay. */
export function cardsOf(state, { from, at, count = 1 }) {
  if (from === 'waste') return state.waste.slice(-1);
  if (from === 'home') return state.homes[at] ? [at * 13 + state.homes[at] - 1] : [];
  return from === 'col' && count <= (state.cols[at]?.up.length ?? 0) ? state.cols[at].up.slice(-count) : [];
}

/** ¿Se puede? El mazo se recorre cuantas veces se quiera. */
export function isLegal(state, move) {
  const m = readMove(move);
  if (m.from === 'stock') return state.stock.length + state.waste.length > 0;
  const cards = cardsOf(state, m);
  if (cards.length !== m.count) return false;
  if (m.to === 'home') return m.from !== 'home' && m.count === 1 && goesHome(state, cards[0]);
  return m.into >= 0 && m.into < COLUMNS && !(m.from === 'col' && m.at === m.into) && fitsColumn(state, cards[0], m.into);
}

/** Hace una jugada que ya se sabe que se puede. take: cuántas cartas se sacan del mazo. Cambia el estado y devuelve lo que pasó: { cards, drawn, recycled, turned: la carta que quedó a la vista }. */
export function apply(state, move, take) {
  const m = readMove(move);
  if (m.from === 'stock') {
    if (!state.stock.length) { state.stock = state.waste.reverse(); state.waste = []; state.laps++; return { cards: [], recycled: true }; }
    const drawn = state.stock.splice(-take).reverse();
    state.waste.push(...drawn);
    return { cards: drawn, drawn: true };
  }
  const cards = cardsOf(state, m);
  let turned = null;
  if (m.from === 'waste') state.waste.pop();
  else if (m.from === 'home') state.homes[m.at]--;
  else {
    const col = state.cols[m.at];
    col.up.splice(-m.count);
    if (!col.up.length && col.down.length) { turned = col.down.pop(); col.up.push(turned); }
  }
  if (m.to === 'home') state.homes[suitOf(cards[0])]++; else state.cols[m.into].up.push(...cards);
  return { cards, turned };
}

/** Todo lo que se puede jugar con las cartas a la vista, sin contar sacar del mazo. */
export function listMoves(state) {
  const out = [], { waste, cols, homes } = state;
  if (waste.length) {
    const top = waste.at(-1);
    if (goesHome(state, top)) out.push('wh');
    for (let i = 0; i < COLUMNS; i++) if (fitsColumn(state, top, i)) out.push(`w${i}`);
  }
  cols.forEach(({ up }, i) => {
    if (up.length && goesHome(state, up.at(-1))) out.push(`${i}h`);
    for (let n = 1; n <= up.length; n++) for (let j = 0; j < COLUMNS; j++) if (j !== i && fitsColumn(state, up.at(-n), j)) out.push(colMove(i, j, n));
  });
  homes.forEach((n, suit) => { if (n) for (let j = 0; j < COLUMNS; j++) if (fitsColumn(state, suit * 13 + n - 1, j)) out.push(`${homeKey(suit)}${j}`); });
  return out;
}

/** Con todo a la vista, las jugadas que llevan cada carta a su casa, sin nada que decidir; null si todavía hay que pensar. */
export function finish(state, take) {
  if (state.cols.some(({ down }) => down.length)) return null;
  const s = copyState(state), out = [];
  let idle = 0; // cuántas veces seguidas se sacó sin que nada subiera
  while (!isWon(s)) {
    const i = s.cols.findIndex(({ up }) => up.length && goesHome(s, up.at(-1)));
    let move = i >= 0 ? `${i}h` : s.waste.length && goesHome(s, s.waste.at(-1)) ? 'wh' : 'd';
    if (move !== 'd') idle = 0;
    else if (!isLegal(s, 'd') || idle++ > s.stock.length + s.waste.length + 2) return null;
    apply(s, move, take);
    out.push(move);
  }
  return out;
}

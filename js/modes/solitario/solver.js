// Busca cómo ganar desde donde se está, mirando también las cartas tapadas. Sirve para tres cosas: elegir repartos que se pueden ganar (tools/solitarios.js), dar pistas que sí llevan a la victoria y saber si ya no se puede.
// Explora primero lo que se ve más prometedor. Todo lo que se puede jugar está considerado, así que si se le acaba lo que mirar es que no hay forma.
import { COLUMNS, colMove, homeKey, isRed, KING, rankOf, SUITS, stacks, suitOf } from './rules.js';

/** El mazo y el pozo son una sola fila: pos dice cuántas van en el pozo. Qué cartas se pueden alcanzar, y sacando cuántas veces: [{ p, draws }]. */
function reach(n, pos, take) {
  const out = [], seen = new Set();
  for (let p = pos, draws = 0; !seen.has(p); draws++) {
    seen.add(p);
    if (p > 0) out.push({ p, draws });
    p = p === n ? 0 : Math.min(p + take, n);
  }
  return out;
}

class Heap { // el de menor puntaje primero; con el mismo, el último que llegó
  list = [];
  get size() { return this.list.length; }
  push(x) {
    const a = this.list;
    let i = a.push(x) - 1;
    while (i) { const up = (i - 1) >> 1; if (a[up].f < x.f) break; a[i] = a[up]; i = up; }
    a[i] = x;
  }
  pop() {
    const a = this.list, top = a[0], x = a.pop();
    if (a.length) {
      let i = 0;
      for (;;) { let k = 2 * i + 1; if (k >= a.length) break; if (k + 1 < a.length && a[k + 1].f < a[k].f) k++; if (a[k].f >= x.f) break; a[i] = a[k]; i = k; }
      a[i] = x;
    }
    return top;
  }
}

/** Qué tan lejos se ve la victoria. */
function guess({ ups, downs, homes, talon }, hidden) {
  let h = 0;
  for (let i = 0; i < COLUMNS; i++) {
    const up = ups[i], n = downs[i];
    h += n * 5 + (n ? 2 : 0);
    // Una carta tapada bajo otra más alta de su misma pinta obliga a mover la de arriba antes
    for (let k = 0; k < n; k++) { const c = hidden[i][k]; h += Math.max(0, 6 - rankOf(c)) * .5; for (let j = k + 1; j < n; j++) if (suitOf(hidden[i][j]) === suitOf(c) && hidden[i][j] > c) h += 1; for (const u of up) if (suitOf(u) === suitOf(c) && u > c) h += 1; }
  }
  const home = homes[0] + homes[1] + homes[2] + homes[3];
  return h + (52 - home) * 1.5 + talon.length * .8;
}

const chars = (list) => String.fromCharCode(...list.map((c) => c + 40));
/** Dos situaciones iguales tienen el mismo nombre, aunque las columnas estén en otro orden. */
function nameOf({ ups, downs, talon, pos }, take) {
  const cols = ups.map((up, i) => (downs[i] ? `${String.fromCharCode(200 + i * 8 + downs[i])}` : '') + chars(up)).sort().join('|');
  const same = take === 1 || pos % take === 0 || pos === talon.length; // desde ahí se alcanza lo mismo que con el mazo recién dado vuelta
  return `${cols}#${chars(talon)}#${same ? 0 : pos}`;
}

const swap = (list, i, x) => { const out = list.slice(); out[i] = x; return out; };

function* next(s, hidden, take) {
  const { ups, downs, homes, talon, pos } = s;
  const home = (card) => homes[suitOf(card)] === rankOf(card) - 1;
  const fits = (card, i) => (ups[i].length ? stacks(card, ups[i][ups[i].length - 1]) : rankOf(card) === KING);
  /** Saca n cartas de la columna i y da vuelta la que quede. */
  const lift = (i, n) => { const rest = ups[i].slice(0, ups[i].length - n); return rest.length || !downs[i] ? { ups: swap(ups, i, rest), downs } : { ups: swap(ups, i, [hidden[i][downs[i] - 1]]), downs: swap(downs, i, downs[i] - 1) }; };
  // Si a nadie le va a hacer falta abajo, subirla nunca es un error: no se mira nada más
  for (let i = 0; i < COLUMNS; i++) {
    const card = ups[i][ups[i].length - 1];
    if (card === undefined || !home(card)) continue;
    const r = rankOf(card), [x, y] = isRed(card) ? [0, 2] : [1, 3];
    if (r <= 2 || (homes[x] >= r - 1 && homes[y] >= r - 1)) { yield { ...s, ...lift(i, 1), homes: swap(homes, suitOf(card), r), cost: 1, moves: [`${i}h`] }; return; }
  }
  for (let i = 0; i < COLUMNS; i++) {
    const up = ups[i];
    if (!up.length) continue;
    const tail = up[up.length - 1];
    if (home(tail)) yield { ...s, ...lift(i, 1), homes: swap(homes, suitOf(tail), rankOf(tail)), cost: 1, moves: [`${i}h`] };
    for (let n = up.length; n > 0; n--) {
      const card = up[up.length - n];
      if (n === up.length && !downs[i] && rankOf(card) === KING) continue; // de una columna vacía a otra no cambia nada
      let empty = false;
      for (let j = 0; j < COLUMNS; j++) {
        if (j === i || !fits(card, j) || (empty && !ups[j].length)) continue;
        if (!ups[j].length) empty = true;
        const left = lift(i, n);
        yield { ...s, downs: left.downs, ups: swap(left.ups, j, ups[j].concat(up.slice(up.length - n))), cost: 1, moves: [colMove(i, j, n)] };
      }
    }
  }
  for (const { p, draws } of reach(talon.length, pos, take)) {
    const card = talon[p - 1], rest = talon.slice(0, p - 1).concat(talon.slice(p)), after = { ...s, talon: rest, pos: p - 1, cost: draws + 1 }, out = Array(draws).fill('d');
    if (home(card)) yield { ...after, homes: swap(homes, suitOf(card), rankOf(card)), moves: [...out, 'wh'] };
    let empty = false;
    for (let j = 0; j < COLUMNS; j++) {
      if (!fits(card, j) || (empty && !ups[j].length)) continue;
      if (!ups[j].length) empty = true;
      yield { ...after, ups: swap(ups, j, ups[j].concat(card)), moves: [...out, `w${j}`] };
    }
  }
  for (let suit = 0; suit < SUITS; suit++) {
    if (homes[suit] < 2) continue;
    const card = suit * 13 + homes[suit] - 1;
    for (let j = 0; j < COLUMNS; j++) if (ups[j].length && fits(card, j)) yield { ...s, homes: swap(homes, suit, homes[suit] - 1), ups: swap(ups, j, ups[j].concat(card)), cost: 1, moves: [`${homeKey(suit)}${j}`] };
  }
}

/** Listo: todo a la vista y nada que decidir. Con el mazo de a una basta que no queden tapadas. */
const solved = ({ downs, talon }, take) => downs.every((n) => !n) && (!talon.length || take === 1);

/**
 * Busca de a pedazos: cada vez que cede, quien la llama decide si sigue. Al terminar entrega { moves } (las jugadas hasta que ya no hay nada que decidir), { lost: true } si no hay forma, o {} si se acabó el tope sin saberlo.
 * most: cuántas situaciones mirar, a lo más. hurry: cuánto pesa acercarse contra jugar poco; con más, encuentra antes; con menos, encuentra soluciones más cortas. chunk: cada cuántas cede.
 */
export function* search(state, take, { most = 20000, hurry = 3, chunk = 200 } = {}) {
  const hidden = state.cols.map(({ down }) => down);
  const start = { ups: state.cols.map(({ up }) => up), downs: hidden.map((d) => d.length), homes: state.homes, talon: [...state.waste, ...state.stock.toReversed()], pos: state.waste.length, g: 0, from: null, moves: [] };
  const queue = new Heap(), seen = new Map([[nameOf(start, take), 0]]);
  queue.push({ f: 0, s: start });
  let looked = 0;
  while (queue.size) {
    const { s } = queue.pop();
    if (solved(s, take)) { const moves = []; for (let x = s; x; x = x.from) moves.unshift(...x.moves); return { moves, looked }; }
    if (looked >= most) return { looked };
    if (++looked % chunk === 0) yield looked;
    for (const n of next(s, hidden, take)) {
      const g = s.g + n.cost, name = nameOf(n, take), before = seen.get(name);
      if (before !== undefined && before <= g) continue;
      seen.set(name, g);
      n.g = g; n.from = s;
      queue.push({ f: g + hurry * guess(n, hidden), s: n });
    }
  }
  return { lost: true, looked };
}

/** Lo mismo, de una vez. */
export function solve(state, take, how) {
  const run = search(state, take, how);
  for (;;) { const { done, value } = run.next(); if (done) return value; }
}

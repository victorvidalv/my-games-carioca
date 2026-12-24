// Validación de combinaciones. Toda función devuelve
// { ok: true, cards (ordenadas), ... } o { ok: false, reason }.
import { colorOf } from './cards.js';
import { isFull, meldSize } from './rules.js';

const fail = (reason) => ({ ok: false, reason });
const falta = (n) => (n === 1 ? 'Falta 1 carta' : `Faltan ${n} cartas`);
/** Posición 14 es el As alto; con wrap siguen 15 = 2, etc. */
export const posToRank = (pos) => ((pos - 1) % 13) + 1;

export function analyze(type, cards, rules) {
  if (type === 'trio') return analyzeTrio(cards, rules);
  if (type === 'escala') return analyzeRun(cards, rules);
  if (isFull(type)) return analyzeFull(type, cards, rules);
  return fail('Tipo desconocido');
}

/** Para bajarse: válida y con las cartas justas. Lo que sobra se agrega desde el turno siguiente. */
export function analyzeOpening(type, cards, rules) {
  const res = analyze(type, cards, rules);
  const extra = cards.length - meldSize(type, rules);
  return res.ok && extra > 0 ? fail(extra === 1 ? 'Sobra 1 carta' : `Sobran ${extra} cartas`) : res;
}

function split(cards) {
  return { naturals: cards.filter((c) => !c.joker), jokers: cards.filter((c) => c.joker) };
}

function analyzeTrio(cards, rules) {
  const { naturals, jokers } = split(cards);
  if (naturals.some((c) => c.rank !== naturals[0].rank)) return fail('Deben tener el mismo número');
  if (jokers.length > rules.maxJokers) return fail(`Máximo ${rules.maxJokers} comodín`);
  if (cards.length < rules.minTrio) return fail(falta(rules.minTrio - cards.length));
  return { ok: true, type: 'trio', rank: naturals[0].rank, cards: [...naturals, ...jokers] };
}

/** Ordena las cartas en la ventana que parte en `start`, con comodines en los huecos. */
function arrange(naturals, jokers, start, length) {
  const byRank = new Map(naturals.map((c) => [c.rank, c]));
  const spare = jokers.slice();
  const out = [];
  for (let i = 0; i < length; i++) out.push(byRank.get(posToRank(start + i)) ?? spare.shift());
  return out;
}

function analyzeRun(cards, rules) {
  const { naturals, jokers } = split(cards);
  if (naturals.some((c) => c.suit !== naturals[0].suit)) return fail('Deben ser de la misma pinta');
  if (new Set(naturals.map((c) => c.rank)).size !== naturals.length) return fail('Hay números repetidos');
  if (jokers.length > rules.maxJokers) return fail(`Máximo ${rules.maxJokers} comodín`);
  const n = cards.length;
  if (n < rules.minRun) return fail(falta(rules.minRun - n));
  if (n > 13) return fail('Máximo 13 cartas');

  const lastStart = rules.wrapRuns ? 13 : 15 - n;
  const options = [];
  for (let start = 1; start <= lastStart; start++) {
    const window = new Set(Array.from({ length: n }, (_, i) => posToRank(start + i)));
    if (naturals.every((c) => window.has(c.rank))) options.push(start);
  }
  if (!options.length) return fail('No son números seguidos');
  // Un comodín en la punta es ambiguo: se respeta el orden en que venían las cartas.
  const asGiven = options.find((s) => cards.every((c, i) => c.joker || c.rank === posToRank(s + i)));
  const start = asGiven ?? options[options.length - 1];
  return { ok: true, type: 'escala', suit: naturals[0].suit, start, cards: arrange(naturals, jokers, start, n) };
}

function analyzeFull(type, cards, rules) {
  const { naturals, jokers } = split(cards);
  if (type === 'real' && naturals.some((c) => c.suit !== naturals[0].suit)) return fail('Deben ser de la misma pinta');
  if (type === 'color' && naturals.some((c) => colorOf(c.suit) !== colorOf(naturals[0].suit))) return fail('Deben ser del mismo color');
  if (new Set(naturals.map((c) => c.rank)).size !== naturals.length) return fail('Hay números repetidos');
  if (jokers.length > rules.fullJokers[type]) return fail(rules.fullJokers[type] ? `Máximo ${rules.fullJokers[type]} comodín` : 'Va sin comodines');
  if (cards.length > 13) return fail('Sobran cartas');
  if (cards.length < 13) return fail(falta(13 - cards.length));
  return { ok: true, type, start: 1, cards: arrange(naturals, jokers, 1, 13) };
}

/**
 * Intenta agregar una carta a una combinación de la mesa.
 * side: 'start' | 'end' indica la punta preferida (importa sólo para comodines).
 * Devuelve la combinación nueva o null.
 */
export function extendMeld(meld, card, rules, side = 'end') {
  if (isFull(meld.type)) return null;
  const jokers = meld.cards.filter((c) => c.joker).length;
  if (card.joker && jokers >= rules.maxJokers) return null;

  if (meld.type === 'trio') {
    if (!card.joker && card.rank !== meld.rank) return null;
    return { ...meld, cards: [...meld.cards, card] };
  }

  const n = meld.cards.length;
  if (n >= 13 || (!card.joker && card.suit !== meld.suit)) return null;
  const fits = {
    start: (meld.start > 1 || rules.wrapRuns) && (card.joker || card.rank === posToRank(meld.start + 12)),
    end: (meld.start + n <= 14 || rules.wrapRuns) && (card.joker || card.rank === posToRank(meld.start + n)),
  };
  const use = fits[side] ? side : fits.start ? 'start' : fits.end ? 'end' : null;
  if (!use) return null;
  return use === 'end'
    ? { ...meld, cards: [...meld.cards, card] }
    : { ...meld, start: meld.start > 1 ? meld.start - 1 : 13, cards: [card, ...meld.cards] };
}

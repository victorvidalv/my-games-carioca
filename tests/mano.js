// Manos y mesas inventadas, para preguntarle a un rival qué haría.
import { createDeck } from '../js/engine/cards.js';
import { analyze } from '../js/engine/melds.js';
import { DEFAULT_RULES as R } from '../js/engine/rules.js';

export const deck = createDeck(), jokers = deck.filter((c) => c.joker);
/** '5h' → esa carta; repetirla usa la segunda copia. '*' es un comodín. */
export function hand(text) {
  const used = new Set();
  return text.split(' ').map((t) => {
    const rank = { A: 1, J: 11, Q: 12, K: 13 }[t.slice(0, -1)] ?? +t.slice(0, -1), suit = 'shcd'.indexOf(t.at(-1));
    const card = deck.find((c) => !used.has(c.id) && (t === '*' ? c.joker : c.rank === rank && c.suit === suit));
    used.add(card.id);
    return card;
  });
}
export const meld = (type, text, id) => ({ ...analyze(type, hand(text), R), id, owner: 1 });
export const view = (cards, over = {}) => ({
  me: 0, hand: hand(cards), players: [{ count: 13, down: false }, { count: 12, down: false }, { count: 12, down: false }], turn: 0, phase: 'play',
  needs: ['trio', 'trio'], rules: R, melds: [], discardTop: null, stockCount: 60, history: [{ type: 'discard', player: -1, card: deck[50] }], down: false, canLayOff: false, ...over,
});
export const steady = () => .99; // sin descuidos
export const down = (count) => ({ count, down: true }), up = { count: 12, down: false };

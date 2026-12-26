// Agregar cartas a lo que hay en la mesa.
import { extendMeld } from '../engine/melds.js';
import { isFull } from '../engine/rules.js';
import { cardPoints } from '../engine/scoring.js';

export const fits = (card, view) => view.melds.some((m) => extendMeld(m, card, view.rules));

/** La primera carta que calza, tal como se ve a simple vista. */
export function firstLayOff(cards, view) {
  for (const card of cards)
    for (const meld of view.melds)
      if (extendMeld(meld, card, view.rules)) return { type: 'layOff', card: card.id, meld: meld.id };
  return null;
}

/**
 * El mejor orden para soltar cartas: { moves, points, cards }. Ve encadenadas (el 8 y después el 9),
 * usa el comodín de puente y, a igual resultado, prefiere no abrir lugares nuevos para los demás.
 */
export function bestLayOffs(cards, view, budget = 400) {
  let best = { moves: [], points: 0, cards: 0, open: 0 }, left = budget;
  const better = (a, b) => a.cards - b.cards || a.points - b.points || b.open - a.open;
  const walk = (hand, melds, now) => {
    if (better(now, best) > 0) best = now;
    if (!hand.length || left-- <= 0) return;
    const tried = new Set();
    for (const card of hand) {
      const key = card.joker ? 'J' : card.suit * 13 + card.rank;
      if (tried.has(key)) continue;
      tried.add(key);
      melds.forEach((meld, i) => {
        for (const side of card.joker && meld.type === 'escala' ? ['end', 'start'] : ['end']) {
          const bigger = extendMeld(meld, card, view.rules, side);
          if (!bigger) continue;
          walk(hand.filter((c) => c !== card), melds.with(i, bigger), {
            moves: [...now.moves, { type: 'layOff', card: card.id, meld: meld.id, side }],
            points: now.points + cardPoints(card), cards: now.cards + 1, open: now.open + (meld.type === 'escala' ? 1 : 0),
          });
        }
      });
    }
  };
  // Las que no calzan ni encadenadas no hacen falta en la búsqueda.
  walk(reachable(cards, view), view.melds.filter((m) => !isFull(m.type)), best);
  return best;
}

/**
 * Ya bajado, guardarse lo que calza hasta poder soltarlo todo en un turno. Guardar no lo atrasa: igual roba y bota.
 * Lo que arriesga son los puntos, por eso no espera si a otro le queda una carta.
 */
export function shouldHoard(view, mind) {
  if (!mind.style.hoards) return false;
  const memo = mind.round(view), now = view.history.length;
  if (memo.unloading === now) return false; // ya empezó a soltar este turno
  const { cards } = bestLayOffs(view.hand, view);
  if (view.hand.length - cards <= 1 || memo.hoarded >= mind.style.hoards || view.players.some((p, i) => i !== view.me && p.down && p.count <= 1)) {
    memo.unloading = now;
    return false;
  }
  if (cards) memo.hoarded++;
  return true;
}

/** Cartas que calzan solas o detrás de otra de la mano, suponiendo que cada una crece en todos los lugares que puede. */
function reachable(cards, view) {
  if (cards.some((c) => c.joker)) return cards;
  let melds = view.melds, pool = cards, out = [];
  for (let again = true; again;) {
    again = false;
    for (const card of pool) {
      if (!melds.some((m) => extendMeld(m, card, view.rules))) continue;
      melds = melds.map((m) => (m.type === 'escala' && extendMeld(m, card, view.rules)) || m);
      out.push(card);
      pool = pool.filter((c) => c !== card);
      again = true;
    }
  }
  return out;
}

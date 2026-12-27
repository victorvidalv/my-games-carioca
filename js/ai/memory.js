// Memoria: qué cartas ha visto pasar. Sólo usa lo que está a la vista de todos.
import { cardKey } from '../engine/cards.js';

/** Cartas tapadas del pozo y las que los rivales tomaron de él y siguen en su mano, hasta donde recuerda este nivel. */
export function remembered(view, limit) {
  if (!limit) return [];
  const pile = [], held = new Map();
  for (const h of view.history) {
    if (h.type === 'reshuffle') pile.splice(0, pile.length - 1);
    else if (h.type === 'take') { pile.pop(); if (h.player !== view.me) held.set(h.card.id, h.card); }
    else { pile.push(h.card); held.delete(h.card.id); }
  }
  for (const m of view.melds) for (const c of m.cards) held.delete(c.id);
  const buried = pile.slice(0, -1);
  return [...(limit === Infinity ? buried : buried.slice(-limit)), ...held.values()];
}

/** Copias de cada carta que todavía podrían salir, sin las que sabe que tiene otro (view.known, si le mostraron alguna mano): { left: [53], keys: las que quedan, total }. */
export function unseen(view, limit) {
  const left = new Int8Array(53).fill(2);
  left[52] = 4;
  const gone = [view.hand, view.known ?? [], ...view.melds.map((m) => m.cards), view.discardTop ? [view.discardTop] : [], remembered(view, limit)];
  for (const cards of gone) for (const c of cards) left[cardKey(c)]--;
  let total = 0;
  const keys = [];
  for (let i = 0; i < 53; i++) if (left[i] > 0) { total += left[i]; keys.push(i); }
  return { left, keys, total };
}

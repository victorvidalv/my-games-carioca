// Robar: ¿la carta del pozo o una del mazo?
import { cardKey } from '../engine/cards.js';
import { costOf, tally } from '../engine/cost.js';
import { affinity } from '../engine/solver.js';
import { fits, bestLayOffs } from './layoff.js';
import { unseen } from './memory.js';
import { turnsToGo } from './outlook.js';
import { jokerRoom } from './discard.js';

export function wantsDiscard(view, mind) {
  const top = view.discardTop, { skill, style } = mind;
  if (!top) return false;
  if (top.joker && !view.down) return view.hand.filter((c) => c.joker).length < jokerRoom(view); // un comodín lo ve cualquiera
  // Ya bajado: tomar algo que se puede agregar a la mesa equivale a botar una carta extra. Está a la vista de todos: a nadie se le pasa.
  if (view.down) {
    if (!view.canLayOff) return false;
    if (fits(top, view)) return true;
    return skill.chains && bestLayOffs([...view.hand, top], view).cards > bestLayOffs(view.hand, view).cards;
  }
  const { hand, needs, rules } = view;
  const count = tally(hand), now = costOf(count, needs, rules);
  count[cardKey(top)]++;
  const then = costOf(count, needs, rules, now);
  if (now > 0 && then === 0) return true; // con esa carta se baja: tampoco se le pasa a nadie
  if (mind.slip('missTake')) return false;
  if (then < now) return then <= style.shy && !mind.round(view).letGo;
  // Lo demás no lo acerca todavía: nunca dos turnos seguidos, o el mazo dejaría de avanzar.
  const memo = mind.round(view), picks = style.picks ?? skill.picks ?? 0;
  if (style.shy < Infinity || memo.letGo || memo.whim) { memo.whim = false; return false; }
  return memo.whim = (picks > 0 && opensDoors(count, top, now, view, skill, picks)) || tempting(top, view, style);
}

/** Deja la mano con tantas más salidas que rinde más que una carta a ciegas. */
function opensDoors(count, top, now, view, skill, picks) {
  const { needs, rules } = view, deck = unseen(view, skill.memory), added = cardKey(top);
  let best = Infinity;
  for (let k = 0; k < 52; k++) {
    if (!count[k] || k === added) continue;
    count[k]--;
    if (costOf(count, needs, rules, now + 1) === now) best = Math.min(best, turnsToGo(count, view, deck, now));
    count[k]++;
  }
  count[added]--;
  return best < turnsToGo(count, view, deck, now) - picks;
}

/** Por gusto: una carta nueva que combina bien con lo que ya tiene. */
const tempting = (top, { hand, needs }, { curious }) =>
  curious > 0 && !hand.some((c) => cardKey(c) === cardKey(top)) && affinity(top, hand, needs) >= 6 - curious;

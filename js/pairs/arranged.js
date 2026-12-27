// Cómo se muestra la mano del compañero cuando se la mira (ui/peek.js): igual que la tiene él. Aquí no hay pantalla.
import { sortCards } from '../engine/cards.js';
import { tidy } from '../engine/melds.js';
import { buildGroups } from '../engine/solver.js';

/**
 * mate: { hand, slots } ; slots, cómo las tiene repartidas, si es una persona que lo ha dicho. Devuelve { slots: las cartas de cada combinación que arma, rack: el resto }.
 * Una CPU no ordena las suyas: se ve lo más cerca que está de bajarse. De una persona que no lo ha dicho no se inventa nada.
 */
export function arranged({ hand, slots }, { needs, rules, down }) {
  const byId = new Map(hand.map((c) => [c.id, c])), told = slots?.length === needs.length;
  const groups = down ? needs.map(() => []) : told ? slots.map((ids) => ids.map((id) => byId.get(id)).filter(Boolean))
    : slots === undefined ? buildGroups(hand, needs, rules).groups.map((g, i) => tidy(needs[i], g, rules, { fill: true })) : needs.map(() => []);
  const used = new Set(groups.flat()), rest = hand.filter((c) => !used.has(c));
  return { slots: groups, rack: told ? rest : sortCards(rest) };
}

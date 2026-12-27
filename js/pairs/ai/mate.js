// Leer la mano de la pareja: cuánto le falta, si está por cerrar y qué va a haber en la mesa después de que juegue.
import { bestLayOffs } from '../../ai/layoff.js';
import { costOf, tally } from '../../engine/cost.js';
import { analyze, extendMeld } from '../../engine/melds.js';
import { isFull } from '../../engine/rules.js';
import { buildGroups } from '../../engine/solver.js';
import { mateOf } from '../teams.js';

/** Cuántas cartas le faltan a esa mano para bajarse. */
export const lacks = (hand, { needs, rules }) => costOf(tally(hand), needs, rules);
/** Qué tan seguro es que baje luego lo que arma, según cuántas cartas le faltan. */
const SURE = [1, .7, .4, .15];

/** { hand, down, lacks, closes: cierra en su próximo turno o le falta una sola carta que calce }. */
export function readMate(view, hand) {
  const { down } = view.players[mateOf(view.me)];
  return { hand, down, lacks: down ? 0 : lacks(hand, view), closes: down && hand.length - bestLayOffs(hand, view).cards <= 1 };
}

/** Lo que tendrá en la mesa después de jugar, y todavía no está: [{ meld, sure: de 0 a 1 }]. */
export function comingFrom(view, mate) {
  if (mate.down) return after(view, bestLayOffs(mate.hand, view).moves, mate.hand).map((meld) => ({ meld, sure: 1 }));
  const sure = SURE[mate.lacks], { needs, rules } = view;
  if (!sure || isFull(needs[0])) return [];
  return buildGroups(mate.hand, needs, rules).groups.flatMap((cards, i) => {
    const natural = cards.filter((c) => !c.joker), meld = needs[i] !== 'trio' ? analyze(needs[i], cards, rules) : { ok: natural.length > 1, type: 'trio', rank: natural[0]?.rank, cards };
    return meld.ok ? [{ meld, sure }] : [];
  });
}

/** Las combinaciones de la mesa que cambian con esas jugadas, como quedarían. */
function after({ melds, rules }, moves, hand) {
  let table = melds;
  for (const { card, meld, side } of moves) table = table.map((m) => (m.id === meld ? extendMeld(m, hand.find((c) => c.id === card), rules, side) ?? m : m));
  return table.filter((m, i) => m !== melds[i]);
}

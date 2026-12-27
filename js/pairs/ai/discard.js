// Qué botar pensando en los dos. Los puntos se suman, y lo que se bota sólo lo puede tomar el rival que sigue.
import { chooseDiscard } from '../../ai/discard.js';
import { fits } from '../../ai/layoff.js';
import { extendMeld } from '../../engine/melds.js';
import { cardPoints } from '../../engine/scoring.js';
import { comingFrom, lacks } from './mate.js';

const GUARD = 2; // cuánto más evita botar lo que le sirve al rival
const FAR = 3; // con tantas cartas por juntar, a la CPU le falta mucho
const NEAR = 1; // con tantas, a su pareja le falta poco

const nextOf = (view) => view.players[(view.me + 1) % view.players.length];

/** Si a ella le falta mucho y a su pareja poco, juega para su pareja: no suelta nada que le sirva al rival. */
export const guard = (view, mate) => (!view.down && (mate.down || mate.lacks <= NEAR) && lacks(view.hand, view) >= FAR ? GUARD : 0);

/** Cuánto le pesa botar cada carta que podrá agregar a lo que su pareja está por poner en la mesa. Antes de bajarse no: primero es armar lo propio. */
export function savesFor(view, mate, size) {
  if (!view.down) return () => 0;
  const coming = comingFrom(view, mate);
  return (card) => (card.joker || fits(card, view) ? 0 : size * Math.max(0, ...coming.filter(({ meld }) => extendMeld(meld, card, view.rules)).map((x) => x.sure)));
}

/** Su pareja está por cerrar y ella no alcanza a bajarse: bota lo que más pesa, sin regalarle nada al rival. Si no es el caso, null. */
export function coverFor(view, mate) {
  if (!mate.closes || view.down || lacks(view.hand, view) <= 1) return null;
  const next = nextOf(view), [card] = view.hand.filter((c) => (next.down ? !fits(c, view) : !c.joker)).toSorted((a, b) => cardPoints(b) - cardPoints(a));
  return card ? { type: 'discard', card: card.id } : null;
}

/** Las que puede botar sin romper lo que tiene listo para bajarse. */
export const spares = (view) => view.hand.filter((c) => lacks(view.hand.filter((x) => x !== c), view) === 0);

/** Su pareja le pidió esperar: conserva entero lo que tiene listo y, de lo que sobra, bota lo que botaría con calma. */
export function hold(cpu, view) {
  cpu.holding = true; // con la jugada guardada a propósito no hay descuidos (js/ai/discard.js)
  const free = spares(view), first = chooseDiscard(view, cpu), next = nextOf(view);
  if (free.includes(first)) return { type: 'discard', card: first.id };
  const cost = (c) => (next.down && fits(c, view) ? 200 : 0) + (c.joker ? 100 : 0) - cardPoints(c);
  return { type: 'discard', card: free.toSorted((a, b) => cost(a) - cost(b))[0].id };
}

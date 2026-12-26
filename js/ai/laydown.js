// Bajarse: con qué cartas y cuándo conviene guardarse la jugada.
import { cardKey } from '../engine/cards.js';
import { costOf, tally } from '../engine/cost.js';
import { analyze } from '../engine/melds.js';
import { isFull } from '../engine/rules.js';
import { cardPoints } from '../engine/scoring.js';
import { readyGroups } from '../engine/solver.js';
import { bestLayOffs, fits } from './layoff.js';

/** Entre las formas posibles de bajarse, la que deja la mano más fácil de soltar. */
export function planLayDown(view, { skill }) {
  const { hand, needs, rules } = view;
  const count = tally(hand);
  if (costOf(count, needs, rules, 1) > 0) return null;
  const first = readyGroups(hand, needs, rules);
  const rate = (groups) => {
    const used = new Set(groups.flat());
    const left = hand.filter((c) => !used.has(c.id));
    // Lo que calza en la mesa, o en lo que está por bajar, se irá el próximo turno: casi no pesa.
    const own = groups.map((ids, i) => ({ ...analyze(needs[i], ids.map((id) => hand.find((c) => c.id === id)), rules), id: -1 - i }));
    const table = { ...view, melds: [...view.melds, ...own] };
    const going = new Set(skill.chains ? bestLayOffs(left, table).moves.map((m) => m.card) : left.filter((c) => fits(c, table)).map((c) => c.id));
    const cost = left.reduce((s, c) => s + (going.has(c.id) ? 2 : cardPoints(c) + 4), 0);
    return { groups, left, cost };
  };
  let best = rate(first);
  if (!skill.chooses || !best.left.length || isFull(needs[0])) return best;
  for (const card of new Map(hand.map((c) => [cardKey(c), c])).values()) {
    count[cardKey(card)]--;
    const possible = costOf(count, needs, rules, 1) === 0;
    count[cardKey(card)]++;
    if (!possible) continue;
    const option = rate(readyGroups(hand.filter((c) => c !== card), needs, rules));
    if (option.cost < best.cost) best = option;
  }
  return best;
}

/**
 * Guardarse la jugada: mientras nadie se baja, mostrar las cartas sólo ayuda a los demás.
 * Medido jugando las dos opciones miles de veces: esperar conviene si sobran varias cartas (dos tríos),
 * da lo mismo con trío y escala, y cuesta puntos en cuanto la ronda pide tres combinaciones.
 * Apenas alguien se baja, o puede cerrar, se baja también; a quien le gusta esperar se le puede pasar un turno.
 */
export function shouldWait(view, plan, mind) {
  const spare = plan.left.length - 1; // una se bota
  const turns = (mind.skill.waits[spare] ?? (spare >= mind.style.waitsFrom ? 0 : -Infinity)) + mind.style.waits;
  if (turns <= 0 || isFull(view.needs[0])) return false;
  const memo = mind.round(view);
  if (view.players.some((p, i) => i !== view.me && (p.down || p.count <= 4))) return memo.lingered++ < mind.style.lingers;
  memo.patience ??= Math.round(turns * (.5 + mind.rng() * .5)); // no siempre lo mismo, para que no se le adivine
  if (memo.waited >= memo.patience) return false;
  memo.waited++;
  return true;
}

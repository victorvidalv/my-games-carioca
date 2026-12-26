// Botar: qué carta aleja menos de la meta, pesa más si otro cierra y ayuda menos al siguiente.
import { cardKey } from '../engine/cards.js';
import { isFull } from '../engine/rules.js';
import { cardPoints } from '../engine/scoring.js';
import { costOf, tally } from '../engine/cost.js';
import { affinity } from '../engine/solver.js';
import { fits } from './layoff.js';
import { chanceItHelps, trail } from './clues.js';
import { unseen } from './memory.js';
import { turnsToGo, expectedLoss } from './outlook.js';
import { hazard, wanted } from './reader.js';

/** Comodines que caben en lo que pide la ronda. */
export const jokerRoom = ({ needs, rules }) => (isFull(needs[0]) ? rules.fullJokers[needs[0]] : needs.length * rules.maxJokers);
const least = (list, score) => {
  let best = null, min = Infinity;
  for (const x of list) { const s = score(x); if (s < min) { min = s; best = x; } }
  return best;
};

export function chooseDiscard(view, mind) {
  return view.down ? whenDown(view, mind) : whileBuilding(view, mind);
}

/** Regalarle el cierre al siguiente es lo peor que puede pasar: casi prohibido si le queda una carta. */
function giftOf(view) {
  const next = view.players[(view.me + 1) % view.players.length];
  const price = !next.down || next.count > 2 ? 0 : next.count === 1 ? 1000 : 60;
  return (card) => (price && fits(card, view) ? price : 0);
}

/** Ya se bajó: guardar lo que podrá agregar luego y soltar los puntos altos. */
function whenDown(view, { skill, block, style }) {
  const gift = skill.guards ? giftOf(view) : () => 0;
  const stays = style.hoards ? 60 : 25; // quien remata no suelta ni un comodín que calce
  return least(view.hand, (c) => (fits(c, view) ? stays : 0) - cardPoints(c) + wanted(c, view) * block * .3 + gift(c));
}

/** ¿Ya hay apuro? Alguien se bajó o le quedan pocas cartas. */
const rushed = (view) => view.players.some((p, i) => i !== view.me && (p.down || p.count <= 3));
/** Cuánto le pesa cada punto de la carta que bota, por gusto. */
const heftOf = (view, { style }) => (rushed(view) ? style.rush ?? style.heft : style.heft);

function whileBuilding(view, mind) {
  const { hand, needs, rules } = view, { skill } = mind;
  // El comodín que no cabe en lo que pide la ronda sólo pesa 30 puntos: es lo primero que se va.
  const jokers = hand.filter((c) => c.joker);
  if (jokers.length > jokerRoom(view)) return jokers[0];
  // Lo que acaba de tomar del pozo no se devuelve.
  const { took } = mind.round(view);
  let naturals = hand.filter((c) => !c.joker && c.id !== took);
  // Ni se le da al siguiente la última carta que le falta, si hay otra que botar.
  if (skill.guards) {
    const gift = giftOf(view), safe = naturals.filter((c) => gift(c) < 1000);
    if (safe.length) naturals = safe;
  }
  if (!naturals.length) return hand[0];
  // Con la jugada lista y guardada a propósito no hay descuidos.
  if (!mind.holding && mind.slip('mistake')) {
    // Instinto: suelta una de las cartas que ve más sueltas, sin calcular. Con más nivel, nunca una que necesita.
    const spare = skill.outs ? naturals.filter((c) => stillFine(hand, c, view)) : [];
    const loose = (spare.length ? spare : naturals).slice().sort((a, b) => affinity(a, hand, needs) - affinity(b, hand, needs));
    const any = () => loose[Math.floor(mind.rng() * Math.min(5, loose.length))], heft = heftOf(view, mind);
    // Hasta los descuidos son a su manera: entre tres que soltaría, la que más le tienta.
    return heft || mind.style.block ? least([any(), any(), any()], (c) => wanted(c, view) * mind.block - cardPoints(c) * heft) : any();
  }
  const count = tally(hand);
  const without = (card, fn) => { const k = cardKey(card); count[k]--; const out = fn(count); count[k]++; return out; };
  const options = [...new Map(naturals.map((c) => [cardKey(c), c])).values()].map((card) => {
    const rest = hand.filter((c) => c !== card);
    return { card, rest, cost: without(card, (n) => costOf(n, needs, rules)), link: affinity(card, hand, needs) };
  });
  return (skill.outs ? byOutlook : byLook)(options, view, mind, without).card;
}

function stillFine(hand, card, { needs, rules }) {
  const count = tally(hand), before = costOf(count, needs, rules);
  count[cardKey(card)]--;
  return costOf(count, needs, rules) === before;
}

/** A ojo: lo que menos combina y, si alguien ya se bajó, lo que más pesa. */
function byLook(options, view, mind) {
  const { caution, block, style } = mind, hurry = rushed(view), heft = heftOf(view, mind);
  const min = Math.min(...options.map((o) => o.cost));
  if (hurry && min >= style.quits) { // no va a llegar: suelta lo que pesa
    mind.round(view).letGo = true;
    return least(options, (o) => wanted(o.card, view) * block - cardPoints(o.card));
  }
  return least(options.filter((o) => o.cost === min).sort((a, b) => a.link - b.link),
    (o) => o.link * 2 - cardPoints(o.card) * ((hurry && min > 1 ? 1.2 : .3) * caution + heft)
      + (block ? wanted(o.card, view) * block : 0));
}

/** Calculando: turnos que faltan con cada mano posible, peligro de cierre y a quién ayuda la carta. */
function byOutlook(options, view, mind, without) {
  const { skill, caution, block } = mind;
  const min = Math.min(...options.map((o) => o.cost));
  const deck = unseen(view, skill.memory);
  const danger = skill.reads ? hazard(view) : view.players.some((p, i) => i !== view.me && p.down) ? .1 : .02;
  const gift = skill.guards ? giftOf(view) : () => 0, heft = heftOf(view, mind);
  // Con la ronda por terminar también se piensa en romper el juego para no quedar con tantos puntos.
  const pool = options.filter((o) => o.cost === min);
  const ending = view.players.some((p) => p.down) && danger > (mind.style.breaks ?? skill.breaks);
  if (!mind.holding && ending) pool.push(...options.filter((o) => o.cost > min).sort((a, b) => cardPoints(b.card) - cardPoints(a.card)).slice(0, 3));
  // Mientras el siguiente arma su juego: no soltarle nada parecido a lo que recogió y, además, deducir qué le sirve.
  const seen = view.players[(view.me + 1) % view.players.length].down ? null : trail(view, skill.recalls);
  const helps = (card) => wanted(card, view) + (seen ? 40 * chanceItHelps(card, view, deck.left, seen) : 0);
  const pick = least(pool, (o) => {
    const turns = without(o.card, (n) => turnsToGo(n, view, deck, o.cost));
    return expectedLoss(o.rest, turns, danger, { pace: skill.pace, caution })
      + o.link * skill.link
      - cardPoints(o.card) * (skill.shed * caution + heft)
      + (skill.keeps && fits(o.card, view) ? skill.keeps : 0)
      + helps(o.card) * block
      + gift(o.card);
  });
  // Rompió su juego para soltar puntos: ya no vuelve a juntar, sólo toma del pozo lo que lo deja bajarse.
  if (pick.cost > min) mind.round(view).letGo = true;
  return pick;
}

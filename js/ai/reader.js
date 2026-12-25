// Lectura de la mesa: qué junta el jugador siguiente y cuánto falta para que alguien cierre.
// Trata igual a la persona y a los demás rivales: sólo mira asientos, nunca quién los ocupa.
import { isFull } from '../engine/rules.js';
import { fits } from './layoff.js';

// Medido en miles de turnos: con una carta se cierra en uno de cada tres; con dos o más es raro.
const CLOSES = [1, .33, .06, .04, .03, .02, .02];

/** Probabilidad de que un rival cierre en su próximo turno. */
function closing(view, seat) {
  const { down, count } = view.players[seat];
  if (down) return CLOSES[Math.min(count, 6)];
  // Hay rondas en que bajarse deja la mano vacía: ahí nadie avisa antes de cerrar.
  if (needed(view) < 12) return 0;
  const lap = lapOf(view), real = view.needs[0] === 'real';
  return real ? Math.min(.05, lap * .0015) : Math.min(.18, Math.max(0, lap - 2) * .012);
}
const needed = ({ needs, rules }) => needs.reduce((n, t) => n + (t === 'trio' ? rules.minTrio : isFull(t) ? 13 : rules.minRun), 0);
/** Vueltas jugadas, según las cartas que se han botado. */
const lapOf = (view) => view.history.reduce((n, h) => n + (h.type === 'discard'), 0) / view.players.length;

/** Peligro de que la ronda termine antes de que vuelva a jugar: 0 a 1. */
export function hazard(view) {
  let safe = 1;
  view.players.forEach((_, i) => { if (i !== view.me) safe *= 1 - closing(view, i); });
  if (view.players.some((p, i) => i !== view.me && !p.down)) safe *= .99;
  return 1 - safe;
}

/** Qué tan útil parece una carta para quien juega después, de -8 a 40. Es el único que puede tomarla. */
export function wanted(card, view) {
  const next = (view.me + 1) % view.players.length;
  if (view.players[next].down) return fits(card, view) ? 40 : 0;
  if (card.joker) return 40;
  const full = isFull(view.needs[0]);
  let score = 0;
  for (const h of view.history) {
    if (h.player !== next || h.card.joker) continue;
    const near = Math.abs(h.card.rank - card.rank), gap = Math.min(near, 13 - near);
    const related = full
      ? view.needs[0] === 'real' && h.card.suit === card.suit
      : (view.needs.includes('trio') && near === 0) ||
        (view.needs.includes('escala') && h.card.suit === card.suit && gap > 0 && gap <= 3);
    if (related) score += h.type === 'take' ? 14 : -4;
  }
  return Math.max(-8, Math.min(40, score));
}

// Cómo juega una CPU cuando tiene un compañero y le ve las cartas. La CPU es la de siempre (js/ai) y no sabe de equipos:
// aquí se la escucha y, sólo cuando la mano del compañero cambia lo que conviene, se le ajusta el gusto por ese turno o se bota otra carta.
// Al compañero no se le pueden pasar cartas (lo que se bota sólo lo puede tomar el rival que sigue), así que ayudarlo es cubrirlo:
//   si le falta poco y a la CPU mucho, no suelta nada que le sirva al rival;
//   si está por cerrar, la CPU se saca de encima lo que pesa y no se guarda nada, porque los puntos se suman.
// Medido con `node tests/equipos-cpu.js`: ayuda un poco, y no hace a la CPU más difícil de ganar.
import { bestLayOffs, fits } from '../../js/ai/layoff.js';
import { costOf, tally } from '../../js/engine/cost.js';
import { cardPoints } from '../../js/engine/scoring.js';
import { mateOf } from '../../js/multi/teams.js';

const GUARD = 2; // cuánto más evita botar lo que le sirve al rival
const FAR = 3; // con tantas cartas por juntar, a la CPU le falta mucho
const NEAR = 1; // con tantas, a su compañero le falta poco

/** Cuántas cartas le faltan para bajarse. */
const lacks = (hand, { needs, rules }) => costOf(tally(hand), needs, rules);
/** ¿Cierra en su próximo turno, o le falta una sola carta que calce? */
const closing = (hand, view) => hand.length - bestLayOffs(hand, view).cards <= 1;

/** La próxima acción de cpu, que ve la partida con view y además la mano de su compañero. */
export function playWith(cpu, view, mateHand) {
  if (view.phase === 'draw') return cpu.next(view);
  cpu.round(view); // quien improvisa elige ahora a qué juega esta ronda, antes de ajustarle nada
  const { block, style } = cpu, down = view.players[mateOf(view.me)].down, soon = down && closing(mateHand, view), far = !view.down && lacks(view.hand, view);
  if (far >= FAR && (down || lacks(mateHand, view) <= NEAR)) cpu.block += GUARD;
  if (soon && view.down) cpu.style = { ...style, hoards: 0 };
  const action = cpu.next(view);
  Object.assign(cpu, { block, style });
  return soon && action.type === 'discard' && far > 1 ? { type: 'discard', card: heaviest(view)?.id ?? action.card } : action;
}

/** Lo que más pesa, sin regalarle nada al rival que sigue. */
function heaviest(view) {
  const next = view.players[(view.me + 1) % view.players.length];
  return view.hand.filter((c) => (next.down ? !fits(c, view) : !c.joker)).toSorted((a, b) => cardPoints(b) - cardPoints(a))[0];
}

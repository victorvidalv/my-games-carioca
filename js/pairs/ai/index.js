// Cómo juega una CPU cuando tiene pareja y le ve las cartas. Toda la inteligencia de a dos está en esta carpeta; la CPU es la de siempre (js/ai) y no sabe de equipos:
//   levels.js   qué hace en pareja cada nivel
//   mate.js     leer la mano de la pareja: cuánto le falta, si está por cerrar y qué va a tener en la mesa
//   discard.js  qué botar pensando en los dos
//   melds.js    con qué bajarse y dónde agregar para que la pareja también pueda
// Aquí se junta: se le ajusta el criterio a la CPU sólo por esa jugada, se la escucha y, si a la pareja le conviene otra cosa, se cambia.
// A la pareja no se le pueden pasar cartas (lo que se bota sólo lo puede tomar el rival que sigue): se la ayuda cubriéndola y con lo que queda en la mesa.
// Si es una persona, antes de bajarse se le pregunta (ready), y se hace lo que diga.
// Se mide con `node tests/equipos-cpu.js`.
import { planLayDown } from '../../ai/laydown.js';
import { coverFor, guard, hold, savesFor, spares } from './discard.js';
import { levelOf } from './levels.js';
import { readMate } from './mate.js';
import { favors, place } from './melds.js';

/** Hace fn con la CPU ajustada, y la deja como estaba. */
function tuned(cpu, changes, fn) {
  const before = Object.fromEntries(Object.keys(changes).map((k) => [k, cpu[k]]));
  Object.assign(cpu, changes);
  try { return fn(); } finally { Object.assign(cpu, before); }
}

/** Lo que cambia en su criterio por tener pareja: { mate: lo que se sabe de ella, level: lo que hace en pareja este nivel, seen: la vista de la mesa, changes }. */
function think(cpu, view, mateHand, person) {
  cpu.round(view); // quien improvisa elige ahora a qué juega esta ronda, antes de ajustarle nada
  const level = levelOf(cpu.level, person), mate = readMate(view, mateHand);
  const changes = { skill: { ...cpu.skill, ...level.skill }, block: cpu.block + guard(view, mate) };
  if (level.saves) changes.regret = savesFor(view, mate, level.saves);
  if (level.opens) changes.favor = favors(view, mate);
  if (mate.closes && view.down) changes.style = { ...cpu.style, hoards: 0 }; // la ronda se acaba: no es hora de guardarse nada
  return { level, mate, changes, seen: level.counts ? { ...view, known: mateHand } : view };
}

/** Si ya se puede bajar, y también esperar sin romper su juego: { groups: con qué se bajaría, left: cuántas cartas le quedarían después de botar }. Si no, null. */
export function ready(cpu, view, mateHand, { person = true } = {}) {
  if (view.phase !== 'play' || view.down || !spares(view).length) return null;
  const { seen, changes } = think(cpu, view, mateHand, person), plan = tuned(cpu, changes, () => planLayDown(seen, cpu));
  return plan && { groups: plan.groups.map((ids) => ids.map((id) => view.hand.find((c) => c.id === id))), left: plan.left.length - 1 };
}

/**
 * La próxima acción de cpu, que ve la partida con view y además la mano de su pareja.
 * told: lo que ella le contestó cuando le preguntó si se bajaba, o null si decide sola. person: su pareja es una persona.
 */
export function playWith(cpu, view, mateHand, { told = null, person = false } = {}) {
  const { level, mate, seen, changes } = think(cpu, view, mateHand, person);
  return tuned(cpu, changes, () => {
    if (told === true) return { type: 'layDown', groups: planLayDown(seen, cpu).groups };
    if (told === false) return hold(cpu, seen);
    const action = cpu.next(seen);
    if (action.type === 'discard') return coverFor(view, mate) ?? action;
    return action.type === 'layOff' && level.opens ? place(view, action, mate) : action;
  });
}

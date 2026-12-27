// Los logros del Solitario: diez, y cada uno da una estrella para el nivel de quien juega y los mazos. Se calculan de lo guardado (save.js), así que no se anotan aparte.
import { LEVELS, MODES } from './levels.js';
import { bestRun, countDays } from './daily.js';
import { cleanSolo, keyOf, readSolo } from './save.js';

const levels = Object.keys(LEVELS), modes = Object.keys(MODES), FAST = 4 * 60 * 1000;
const inLevel = (s, level) => modes.reduce((n, mode) => n + (s.wins[keyOf({ mode, level })] ?? 0), 0);
const inMode = (s, mode) => levels.filter((level) => s.wins[keyOf({ mode, level })]);
// levels: en cuáles ya está, si se pide uno por nivel · have: cuánto se lleva, si se cuenta
const FEATS = [
  { id: 'diez', name: 'Gana 10 solitarios', about: 'En cualquier modo y nivel', goal: 10, have: (s) => s.won },
  { id: 'niveles', name: 'Gana en cada nivel', about: 'Uno en cada uno', levels: (s) => levels.filter((l) => inLevel(s, l)) },
  { id: 'modos', name: 'Gana en los tres modos', about: 'Uno en cada uno', goal: modes.length, have: (s) => modes.filter((m) => inMode(s, m).length).length },
  { id: 'reloj', name: 'Contra el reloj', about: 'Un Contrarreloj ganado en cada nivel', levels: (s) => inMode(s, 'reloj') },
  { id: 'medido', name: 'Sin pasos de más', about: 'Movimientos limitados, en cada nivel', levels: (s) => inMode(s, 'medido') },
  { id: 'racha', name: 'Gana 5 seguidos', about: 'Sin dejar ninguno a medias', goal: 5, have: (s) => s.streak },
  { id: 'limpio', name: 'Gana 3 sin ayuda', about: 'Sin pistas y sin deshacer', goal: 3, have: (s) => s.clean },
  { id: 'retos', name: 'Cumple 10 retos', about: 'Cada partida trae uno distinto', goal: 10, have: (s) => s.dares },
  { id: 'veloz', name: 'Gana en menos de 4 minutos', about: 'En cualquier modo y nivel', goal: 1, have: (s) => (s.fast && s.fast < FAST ? 1 : 0) },
  { id: 'experto', name: 'Gana 10 en Experto', about: 'En cualquier modo', goal: 10, have: (s) => inLevel(s, 'experto') },
];
export const TOTAL = FEATS.length;

/** Todos, con su avance, como los entiende featRow (js/ui/feats.js). */
export function listSolo(saved) {
  const s = readSolo(saved);
  return FEATS.map(({ id, name, about, goal, have, levels: which }) => {
    const done = which?.(s), n = Math.min(done ? done.length : have(s), goal ?? levels.length);
    return { id, name, about, goal: goal ?? levels.length, have: n, done: n === (goal ?? levels.length), ...(done && { levels: done }) };
  });
}
export const countSolo = (saved) => listSolo(saved).filter((x) => x.done).length;
/** Lo que cuenta fuera de aquí: las estrellas de sus logros, la mejor racha de días y cuántos se ganaron, sin los del día, que son de cada persona. */
export function soloSummary(saved) {
  const { days } = cleanSolo(saved);
  return { stars: countSolo(saved), streak: bestRun(days), won: readSolo(saved).won - countDays(days) };
}
/** Los que avanzaron de lo uno a lo otro: [{ id, name, done, lit: puntos recién prendidos }]. */
export function soloGains(before, after) {
  const old = listSolo(before);
  return listSolo(after).flatMap((x, i) => {
    if (x.have <= old[i].have) return [];
    return [{ id: x.id, name: x.name, done: x.done, lit: x.levels ? levels.flatMap((l, k) => (x.levels.includes(l) && !old[i].levels.includes(l) ? [k] : [])) : Array.from({ length: x.have - old[i].have }, (_, k) => old[i].have + k) }];
  });
}

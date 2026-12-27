// Lo elegido en cada modo: quiénes se sientan, nivel y formato. Los ajustes llevan a la vista lo del modo en que se está; el resto espera en `modes`.
import { PAIRS } from '../engine/names.js';
import { SCORING, TALLIES, tallyOf } from '../engine/scoring.js';
import { LEVELS } from '../ai/levels.js';
import { cleanCast } from '../people/characters.js';
import { fillCast, openCast } from '../rewards/unlocks.js';

/** ¿Se juega de a dos contra dos? Entonces los tres puestos van siempre ocupados, en orden de turno: un rival, la pareja y el otro rival. */
export const inPairs = (mode) => mode === PAIRS;
/** El puesto de la pareja, entre los tres. */
export const MATE_AT = 1;

const setup = ({ cast, level, tally }) => ({ cast, level, tally });

/** Al abrir: cada modo con lo suyo. Lo que falte o no sirva parte de lo que está a la vista, que hasta la 1.26 valía para todos; el formato no se elegía hasta la 1.71, ni en el torneo hasta la 1.72. */
export function cleanSetups(s) {
  s.modes = Object.fromEntries(Object.keys(SCORING).map((id) => {
    const saved = s.modes?.[id];
    return [id, {
      cast: Array.isArray(saved?.cast) ? cleanCast(saved.cast) : s.cast,
      level: Object.hasOwn(LEVELS, saved?.level) ? saved.level : s.level,
      tally: Object.hasOwn(TALLIES, saved?.tally ?? '') ? saved.tally : tallyOf({ scoring: id }),
    }];
  }));
  s.tally = s.modes[s.scoring].tally;
  keepSetup(s);
}

/** Anota lo que está a la vista como lo del modo elegido. */
export function keepSetup(s) { s.modes[s.scoring] = setup(s); }

/** Nadie que todavía no se abra queda sentado, y donde se juega de a dos no sobran puestos. */
export function seated(cast, id, won, kept) {
  const seats = openCast(cast, id, won, kept);
  return inPairs(id) ? fillCast(seats, id, won, kept) : seats;
}
/** Lo mismo en todos los modos que tienen puestos que recordar (Online no: los guarda la sala). stars: estrellas por personaje de cada modo; donde no hay, están todos. */
export function openSetups(s, stars, kept) {
  for (const [id, won] of Object.entries(stars)) if (s.modes[id]) s.modes[id].cast = seated(s.modes[id].cast, id, won, kept);
  s.cast = s.modes[s.scoring].cast;
}

/** Lo que cambia en los ajustes al pasar a otro modo. */
export const setupOf = (s, scoring) => ({ scoring, ...s.modes[scoring] });

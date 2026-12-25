// Lo elegido en cada modo: rivales, nivel y largo. Los ajustes llevan a la vista lo del modo en que se está; el resto espera en `modes`.
import { SCORING } from '../engine/scoring.js';
import { LENGTHS } from '../engine/rules.js';
import { LEVELS } from '../ai/levels.js';
import { cleanCast } from './characters.js';
import { openCast } from './unlocks.js';

const setup = ({ cast, level, length }) => ({ cast, level, length });

/** Al abrir: cada modo con lo suyo. Lo que falte o no sirva parte de lo que está a la vista, que hasta la 1.26 valía para todos. */
export function cleanSetups(s) {
  s.modes = Object.fromEntries(Object.keys(SCORING).map((id) => {
    const saved = s.modes?.[id];
    return [id, {
      cast: Array.isArray(saved?.cast) ? cleanCast(saved.cast) : s.cast,
      level: Object.hasOwn(LEVELS, saved?.level) ? saved.level : s.level,
      length: Object.hasOwn(LENGTHS, saved?.length) ? saved.length : s.length,
    }];
  }));
  keepSetup(s);
}

/** Anota lo que está a la vista como lo del modo elegido. */
export function keepSetup(s) { s.modes[s.scoring] = setup(s); }

/** En ningún modo queda sentado un rival que todavía no se abre. stars: estrellas por rival de cada modo; donde no hay, están todos. */
export function openSetups(s, stars, kept) {
  for (const [id, won] of Object.entries(stars)) s.modes[id].cast = openCast(s.modes[id].cast, id, won, kept);
  s.cast = s.modes[s.scoring].cast;
}

/** Lo que cambia en los ajustes al pasar a otro modo. */
export const setupOf = (s, scoring) => ({ scoring, ...s.modes[scoring] });

/** Con quién se parte el torneo: es el único rival que se elige. */
export const firstRival = (s) => s.cast.find(Boolean);

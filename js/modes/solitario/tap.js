// A dónde va una carta cuando sólo se la toca: a su casa si puede; si no, a la columna donde más conviene. Quien la toca de nuevo le está diciendo que ahí no: prueba la siguiente.
import { cardsOf, COLUMNS, fitsColumn, goesHome } from './rules.js';

/** place: { from, at, count }. been: las columnas donde ya estuvo en estos toques. Devuelve 'h', el número de una columna, o null si no hay dónde. */
export function bestFor(state, place, been = new Set()) {
  const [card] = cardsOf(state, place);
  if (card === undefined || place.from === 'home') return null;
  if (place.count === 1 && goesHome(state, card)) return 'h';
  const mine = place.from === 'col' ? state.cols[place.at] : null, whole = mine && !mine.down.length && mine.up.length === place.count;
  const fits = Array.from({ length: COLUMNS }, (_, i) => i).filter((i) => !(mine && i === place.at) && fitsColumn(state, card, i) && !(whole && !state.cols[i].up.length)); // de una columna vacía a otra no cambia nada
  const fresh = fits.filter((i) => !been.has(i));
  return (fresh.length ? fresh : fits).sort((a, b) => state.cols[a].down.length - state.cols[b].down.length || a - b)[0] ?? null;
}

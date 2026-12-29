// Tour mundial: 33 jugadores, 15 fechas en mesas de a tres y una tabla. No conoce la pantalla ni las cartas: recibe cómo terminó cada partida de la persona
// y juega las de los demás según la fuerza de cada uno.
//   { version, level, tally, rng, seats, tiers, order, dates }
//   tally   con qué puntaje se juega cada partida (scoring.js): 'copa' o 'clasico'. Los tours empezados antes de la 1.59 no lo traen y son de Moderna
//   seats   los 32 rivales, en su puesto del calendario (la persona va siempre en MY_SEAT)
//   tiers   { id: 'favorito' | 'debil' }: el resto son medianos. Se sortean al empezar el tour y no cambian: nadie se ajusta a cómo le va a la persona.
//   dates   por cada fecha jugada, sus once mesas en el orden de tableSeats: [[lugar, marca] de cada puesto]. La marca son los puntos de Moderna o, en un tour clásico, los de cartas
import { CLASSIC, MODERN } from './names.js';
import { createRng, shuffle } from './rng.js';
import { TALLIES, tourTally } from './scoring.js';

const VERSION = 1;
export const ME = 'yo'; // la persona, entre los ids de los rivales
export const DATES = 15;
/** Puntos del tour por salir primero, segundo o tercero. */
export const POINTS = [3, 1, 0];

// ── Calendario ──────────────────────────────────────────────────────────
// Dos vueltas de 15 puestos (0 a 14 y 15 a 29) y tres fijos (30, 31 y 32). Estas son las mesas de la primera fecha; en cada fecha siguiente los puestos
// de las dos vueltas avanzan uno. Así las quince salen sin que nadie se repita rival, y a cada uno le quedan sólo dos sin enfrentar.
const FIRST = [[7, 18, 30], [12, 29, 31], [14, 23, 32], [0, 11, 15], [6, 24, 26], [5, 13, 19], [1, 2, 4], [22, 27, 28], [3, 8, 16], [10, 17, 20], [9, 21, 25]];
export const SEATS = 33;
const MY_SEAT = 30;
const moved = (seat, date) => (seat > 29 ? seat : seat < 15 ? (seat + date) % 15 : 15 + (seat + date) % 15);
const tableSeats = (date) => FIRST.map((t) => t.map((seat) => moved(seat, date)));

// ── Fuerza ──────────────────────────────────────────────────────────────
// Entre tres, cada uno gana en proporción a su fuerza: un mediano vale 1. En los niveles altos los favoritos se despegan menos, porque todos juegan bien.
// favorites: el primero es el que más gana. Medido con tests/tour.js.
const FORCE = {
  facil: { favorites: [12, 7, 5.5, 3], debil: .6 },
  normal: { favorites: [3.4, 2.7, 2.3, 2], debil: .6 },
  dificil: { favorites: [1.9, 1.7, 1.5, 1.4], debil: .8 },
  experto: { favorites: [1.7, 1.6, 1.5, 1.4], debil: .9 },
};
const WEAK = 10; // cuántos débiles hay
/** En qué fechas toca cada favorito, desde 0: repartidos, y el más fuerte en la última. */
const MEET = [[14, 14], [9, 12], [5, 8], [1, 4]];
const FAVORITES = MEET.length;
/** En qué fechas tocan los que la persona todavía no conoce: desde la primera, salteadas. */
const DEBUTS = [0, 2, 4, 6, 8, 10];

/** ids: todos los rivales posibles; juegan 32. champion: quien ganó el tour anterior, que parte de favorito. tally: el puntaje de las partidas. debuts: los que la persona todavía no conoce; juegan seguro, le tocan en las primeras fechas y son medianos. */
export function createLeague({ ids, level, seed, champion = null, tally, debuts = [] }) {
  const rng = createRng(seed), int = (from, to) => from + Math.floor(rng() * (to - from + 1));
  const late = debuts.filter((id) => ids.includes(id) && id !== champion).slice(0, DEBUTS.length), known = shuffle(ids, rng).filter((id) => !late.includes(id));
  const players = [...known.slice(0, FAVORITES), ...late, ...known.slice(FAVORITES)].slice(0, SEATS - 1);
  if (players.length !== SEATS - 1) throw new Error('Faltan rivales');
  if (ids.includes(champion)) players.unshift(...(players.includes(champion) ? players.splice(players.indexOf(champion), 1) : (players.pop(), [champion])));
  const favorites = players.slice(0, FAVORITES), rest = shuffle(players.slice(FAVORITES), rng);
  const tiers = Object.fromEntries([...favorites.map((id) => [id, 'favorito']), ...rest.filter((id) => !late.includes(id)).slice(0, WEAK).map((id) => [id, 'debil'])]);
  const seats = Array(SEATS).fill(null), others = shuffle(rest, rng).filter((id) => !late.includes(id));
  seats[MY_SEAT] = ME;
  favorites.forEach((id, i) => { const [a, b] = tableSeats(int(...MEET[i]))[0]; seats[rng() < .5 ? a : b] = id; });
  late.forEach((id, i) => { const [a, b] = tableSeats(DEBUTS[i])[0]; seats[seats[a] ? b : a] = id; });
  return { version: VERSION, level, tally: tourTally({ tally }), rng: rng.getState(), seats: seats.map((id) => id ?? others.pop()), tiers, order: favorites, dates: [] };
}

/** Cuál tour es, en pocas letras: sale de su sorteo, que no cambia. */
export function idOf(l) {
  let id = 7;
  for (const c of l.seats.join()) id = Math.imul(id ^ c.codePointAt(0), 16777619) >>> 0;
  return id.toString(36);
}
/** Fecha por jugar, desde 0. DATES: el tour terminó. */
export const dateOf = (l) => l.dates.length;
export const isOver = (l) => dateOf(l) === DATES;
/** Los dos rivales de la persona en una fecha. */
export const rivalsOf = (l, date = dateOf(l)) => tableSeats(date)[0].slice(0, 2).map((seat) => l.seats[seat]);
export const tierOf = (l, id) => l.tiers[id] ?? 'mediano';

// Con cuánto terminan las tres personas de una mesa: resultados de partidas completas entre CPU, de los más comunes a los más raros.
const MARKS = {
  [MODERN]: [[1, 0, -1], [2, 0, -1], [2, 1, -2], [2, 0, -2], [3, 0, -2], [3, -1, -2], [2, 1, -1], [3, 0, -1], [1, 0, -2], [4, -1, -2], [3, 1, -2], [1, 0, 0], [2, -1, -2], [3, 1, -3], [1, 1, -1], [4, 0, -2], [3, 0, -3], [2, 1, 0], [4, 1, -3], [5, -1, -2]],
  [CLASSIC]: [[227, 277, 381], [198, 287, 383], [116, 363, 421], [120, 359, 373], [174, 268, 474], [38, 360, 438], [199, 350, 386], [171, 323, 324], [131, 259, 412], [280, 322, 350], [127, 231, 426], [236, 256, 479], [176, 246, 340], [296, 344, 357], [158, 179, 400], [309, 338, 380], [122, 205, 379], [258, 308, 500], [128, 225, 294], [189, 378, 561]],
};

function play(l, table, rng) {
  const { favorites, debil } = FORCE[l.level], left = table.map((seat, i) => ({ i, force: l.tiers[l.seats[seat]] === 'favorito' ? favorites[l.order.indexOf(l.seats[seat])] : l.tiers[l.seats[seat]] ? debil : 1 }));
  const all = MARKS[tourTally(l)], marks = all[Math.floor(rng() ** 1.4 * all.length)], row = [];
  for (let place = 1; place <= 3; place++) {
    let at = rng() * left.reduce((n, x) => n + x.force, 0), k = 0;
    while (k < left.length - 1 && (at -= left[k].force) > 0) k++;
    row[left.splice(k, 1)[0].i] = [place, marks[place - 1]];
  }
  return row;
}

/** Anota la partida de la persona y juega las otras diez mesas de la fecha. mine: { places, marks } de la mesa, la persona primero y sus rivales en el orden de rivalsOf. */
export function settle(l, { places: [me, ...rivals], marks: [mark, ...theirs] }) {
  if (isOver(l)) throw new Error('El tour terminó');
  const rng = createRng(l.rng), [, ...tables] = tableSeats(dateOf(l));
  const mine = [[rivals[0], theirs[0]], [rivals[1], theirs[1]], [me, mark]];
  const dates = [...l.dates, [mine, ...tables.map((t) => play(l, t, rng))]];
  return { ...l, dates, rng: rng.getState() };
}

/** Las once mesas de una fecha jugada, cada una del primero al último: [[{ id, place, points, mark }]]. La de la persona va primero. */
export const tablesOf = (l, date) => tableSeats(date).map((t, m) => t.map((seat, i) => {
  const [place, mark] = l.dates[date][m][i];
  return { id: l.seats[seat], place, mark, points: POINTS[place - 1] };
}).sort((a, b) => a.place - b.place));

/** La tabla después de tantas fechas: [{ id, place, points, wins, seconds, mark, form }]. form: el lugar que sacó en cada fecha. Manda el puntaje; si empatan, las fechas ganadas y después los puntos de Moderna o, en un tour clásico, quien haya juntado menos en las cartas. */
export function standings(l, dates = dateOf(l)) {
  const sign = tourTally(l) === MODERN ? 1 : -1, rows = new Map(l.seats.map((id) => [id, { id, points: 0, wins: 0, seconds: 0, mark: 0, form: [] }]));
  for (let d = 0; d < dates; d++) for (const x of tablesOf(l, d).flat()) {
    const r = rows.get(x.id);
    r.points += x.points; r.mark += x.mark; r.wins += x.place === 1; r.seconds += x.place === 2; r.form.push(x.place);
  }
  const order = (a, b) => b.points - a.points || b.wins - a.wins || sign * (b.mark - a.mark), all = [...rows.values()];
  return all.map((r) => ({ ...r, place: 1 + all.filter((x) => order(x, r) < 0).length })).sort((a, b) => order(a, b) || (b.id === ME) - (a.id === ME));
}
export const placeOf = (l, id = ME, dates) => standings(l, dates).find((r) => r.id === id).place;

/** Lo guardado, o null si no se puede seguir. known y levels: qué rivales y niveles existen. */
export function restoreLeague(l, known, levels) {
  const cell = (x) => Array.isArray(x) && x.length === 2 && [1, 2, 3].includes(x[0]) && Number.isInteger(x[1]);
  const ok = l?.version === VERSION && levels.includes(l.level) && (l.tally === undefined || Object.hasOwn(TALLIES, l.tally)) && Number.isInteger(l.rng)
    && Array.isArray(l.seats) && l.seats.length === SEATS && new Set(l.seats).size === SEATS && l.seats[MY_SEAT] === ME && l.seats.every((id) => id === ME || known.includes(id))
    && l.tiers && typeof l.tiers === 'object' && Array.isArray(l.order) && l.order.length === FAVORITES && l.order.every((id) => l.tiers[id] === 'favorito')
    && Array.isArray(l.dates) && l.dates.length <= DATES && l.dates.every((d) => Array.isArray(d) && d.length === FIRST.length && d.every((t) => Array.isArray(t) && t.length === 3 && t.every(cell)));
  return ok ? l : null;
}

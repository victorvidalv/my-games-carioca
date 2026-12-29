// El álbum: lo que Tessa recuerda de cada tour, el que se está jugando y los de antes. El tour guardado se borra al empezar otro; esto queda. No conoce la pantalla, el guardado ni el reloj.
//   Lo guardado, del más antiguo al más reciente: [{ id, n, story, level, tally, best, place, final, dates, met }]
//     id     cuál tour es (engine/league.js) · story: qué historia contó Tessa, si no fue la primera (stories/) · n: su número, desde 1; uno que se dejó a medias y el que lo reemplazó llevan el mismo
//     best   los favoritos de ese tour, del más fuerte al menos · place: el lugar final, y final, la tabla con que terminó: [[quién, puntos]]. null y [] si no terminó o no se sabe
//     dates  por cada fecha jugada, { city, place: el lugar en su mesa, mark: su marca (league.js), table: en qué lugar de la tabla quedó, first: quién iba primero, with: sus dos rivales, [[id, lugar, marca]],
//            at: cuándo terminó, points: sus puntos en las cartas, closed: rondas que cerró, down: rondas en que se bajó, rounds: los puntos de cada ronda, la persona primero y después sus rivales }
//            De lo que se jugó antes de la 1.102 puede faltar todo lo que no sea city, place y mark: lo que no está no se sabe, y Tessa no lo cuenta
//     met    sólo si se armó después, con lo que quedó de él (rebuilt): { rival: 'won' o 'lost' }
//   Quedan enteros los últimos (KEEP). De los de antes, en pocas palabras, los que nadie más reemplaza: el último en que se contó cada historia y el último en que se fue a cada ciudad.
import { DATES, ME, dateOf, idOf, isOver, rivalsOf, standings, tablesOf } from '../engine/league.js';
import { TALLIES, tourTally } from '../engine/scoring.js';
import { FIRST_ROUTE, stopsOf } from './routes.js';

const KEEP = 30, WITH_ROUNDS = 6; // tours que se recuerdan enteros, y de cuántos, ronda por ronda
const REBUILT = 'antes-'; // con qué parte el id de uno armado después

const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
const isWord = (x) => typeof x === 'string' && /^[\w-]{1,30}$/.test(x);
const isPlace = (x) => [1, 2, 3].includes(x);
/** De un objeto, lo que esté bien. */
const only = (x, checks) => Object.fromEntries(Object.entries(checks).filter(([k, ok]) => x[k] !== undefined && ok(x[k])).map(([k]) => [k, x[k]]));
const RIVAL = (x) => Array.isArray(x) && x.length === 3 && isWord(x[0]) && isPlace(x[1]) && Number.isSafeInteger(x[2]);
const DATE = {
  city: isWord, place: isPlace, mark: Number.isSafeInteger, table: isCount, first: isWord, with: (x) => Array.isArray(x) && x.length === 2 && x.every(RIVAL), at: isCount, points: isCount, closed: isCount, down: isCount,
  rounds: (x) => Array.isArray(x) && x.every((r) => Array.isArray(r) && r.length === 3 && r.every(isCount)),
};
const TOUR = {
  id: isWord, story: isWord, n: (x) => isCount(x) && x > 0, level: isWord, tally: (x) => Object.hasOwn(TALLIES, x), place: isCount,
  best: (x) => Array.isArray(x) && x.every(isWord),
  final: (x) => Array.isArray(x) && x.every((r) => Array.isArray(r) && isWord(r[0]) && isCount(r[1])), met: (x) => isMap(x) && Object.entries(x).every(([id, how]) => isWord(id) && ['won', 'lost'].includes(how)),
};
function cleanTour(x) {
  if (!isMap(x) || !Array.isArray(x.dates)) return null;
  const tour = only(x, TOUR), dates = x.dates.map((d) => (isMap(d) ? only(d, DATE) : {})), bad = dates.findIndex((d) => !d.city || !d.place || d.mark === undefined);
  if (!tour.id || !tour.n || !tour.level || !tour.tally || !dates.length || dates.length > DATES || bad >= 0) return null;
  return { ...tour, place: tour.place || null, final: tour.final ?? [], dates };
}

const same = (a, b) => a.place === b.place && a.mark === b.mark;
const order = (a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1);
/** El mismo tour, visto por dos equipos: se suma lo que sabe cada uno. Si no calzan, porque se jugó sin conexión en los dos, queda el que va más adelante. */
function joinTour(x, y) {
  const [a, b] = [x, y].sort((p, q) => q.dates.length - p.dates.length || order(p, q));
  if (!b.dates.every((d, i) => same(d, a.dates[i]))) return a;
  return { ...b, ...a, place: a.place ?? b.place, final: a.final.length ? a.final : b.final, dates: a.dates.map((d, i) => ({ ...b.dates[i], ...d })) };
}
/** Los tours armados después se juntan con lo que se sabía de ellos: sobran si está el verdadero completo, y si está a medias, porque se terminó en otro equipo, lo completan. */
function fold(tours) {
  let real = tours.filter((t) => !t.id.startsWith(REBUILT));
  for (const t of tours.filter((x) => !real.includes(x))) {
    if (real.some((x) => x.n === t.n && x.dates.length === DATES)) continue;
    const part = real.find((x) => x.n === t.n && x.dates.every((d, i) => same(d, t.dates[i])));
    real = part ? real.with(real.indexOf(part), { ...part, met: t.met, dates: t.dates.map((d, i) => ({ ...d, ...part.dates[i] })) }) : [...real, t];
  }
  return real;
}
/** De los tours que ya no caben enteros, lo que Tessa no puede olvidar: sin esto volvería a contar una historia como nueva, o diría que no conoce una ciudad. Los dejados a medias también ocupan lugar, así que puede pasar antes del tour 31. */
function essentials(tours) {
  const told = new Set(), seen = new Set(), old = [];
  tours.toReversed().forEach((t, i) => {
    const tale = t.dates.length === DATES && t.story && !told.has(t.story), place = t.dates.some((d) => !seen.has(d.city));
    if (tale) told.add(t.story);
    for (const d of t.dates) seen.add(d.city);
    if (i >= KEEP && (tale || place)) old.unshift({ ...only(t, { id: isWord, n: isCount, story: isWord, level: isWord, tally: isWord }), place: t.place, final: [], dates: t.dates.map(({ city, place: p, mark }) => ({ city, place: p, mark })) });
  });
  return [...old, ...tours.slice(-KEEP)];
}
/** Cada tour una vez y en orden, sin pasarse de lo que se guarda. */
function tidy(list) {
  const all = new Map();
  for (const t of list) all.set(t.id, all.has(t.id) ? joinTour(all.get(t.id), t) : t);
  const real = fold([...all.values()]), when = (t) => t.dates.find((d) => d.at)?.at ?? 0;
  return essentials(real.sort((a, b) => a.n - b.n || when(a) - when(b) || (a.id < b.id ? -1 : 1)))
    .map((t, i, { length }) => (length - i > WITH_ROUNDS && t.dates.some((d) => d.rounds) ? { ...t, dates: t.dates.map(({ rounds, ...d }) => d) } : t));
}

export const cleanAlbum = (saved) => tidy((Array.isArray(saved) ? saved : []).map(cleanTour).filter(Boolean));
export const joinAlbums = (a, b) => tidy([...cleanAlbum(a), ...cleanAlbum(b)]);

/** Una partida anotada aparte (rewards/marks.js), ¿es la de esta fecha? */
const fits = (row, date, level) => row.level === level && row.place === date.place && (row.cup ?? row.points) === date.mark;
const details = ({ at, points, closed, down }) => ({ at, points, closed, ...(down !== null && { down }) });

/**
 * El tour anterior, si ya se borró sin que nadie lo anotara: lo jugó una versión de antes, aquí o en otro equipo. Se arma con las quince partidas que vienen justo antes de las de éste, siempre que cuadren
 * con lo que el tour recuerda de cada rival. Esas versiones sólo conocían la primera ruta. Si algo no calza, null: antes que contar algo que quizás no pasó, no se cuenta.
 */
function rebuilt(l, rows) {
  const dates = rows.slice(-DATES), met = l.before ?? {}, results = Object.values(met), lost = results.filter((x) => x === 'lost').length;
  if (!l.tours || l.route || dates.length < DATES || dates.some((r) => r.level !== dates[0].level || r.tally !== dates[0].tally || !isPlace(r.place))) return null;
  // Con quien se empató no hay recuerdo, y quedar igual con alguien no cambia cuántos le ganaron. Si faltan dos y la primera se ganó, también podría ser un tour dejado en la fecha 14.
  const tied = 2 * DATES - results.length;
  if (lost !== dates.reduce((n, r) => n + r.place - 1, 0) || tied > 3 || (tied > 1 && dates[0].place === 1)) return null;
  return { id: `${REBUILT}${l.tours}`, n: l.tours, level: dates[0].level, tally: dates[0].tally, place: null, final: [], met, dates: dates.map((r, d) => ({ city: FIRST_ROUTE[d], place: r.place, mark: r.cup ?? r.points, ...details(r) })) };
}

/**
 * El álbum al día con el tour guardado: se puede llamar siempre, y lo que ya estaba no se pierde. l: el tour o null. rows: las partidas del Tour anotadas aparte, de la más antigua a la más reciente (rewards/marks.js, marksOf):
 * de ahí sale lo que el tour no guarda, también de las fechas que ya se habían jugado. rounds: los puntos de cada ronda de la fecha recién terminada.
 */
export function recall(saved, l, rows = [], rounds = null) {
  const album = cleanAlbum(saved);
  if (!l) return album;
  const n = dateOf(l), id = idOf(l), before = album.find((t) => t.id === id), over = isOver(l), stops = stopsOf(l);
  const dates = Array.from({ length: n }, (_, d) => {
    const table = tablesOf(l, d)[0], all = standings(l, d + 1), me = table.find((x) => x.id === ME), rivals = rivalsOf(l, d).map((x) => table.find((y) => y.id === x)); // en el orden en que se sientan, que es el de rounds
    const now = { city: stops[d].id, place: me.place, mark: me.mark, table: all.find((r) => r.id === ME).place, first: all[0].id, with: rivals.map((x) => [x.id, x.place, x.mark]) }, old = before?.dates[d];
    return { ...(old && same(old, now) && old), ...now, ...(rounds && d === n - 1 && { rounds: rounds.map((r) => [...r]) }) };
  });
  // Las partidas anotadas aparte son las mismas y en el mismo orden, así que se calzan desde la última; con la primera que no cuadra se deja de mirar.
  let i = rows.length;
  for (let d = n - 1; d >= 0 && rows[i - 1] && fits(rows[i - 1], dates[d], l.level); d--) dates[d] = { ...dates[d], ...details(rows[--i]) };
  const table = over ? standings(l) : [], mine = { id, n: (l.tours ?? 0) + 1, ...(l.story && { story: l.story }), level: l.level, tally: tourTally(l), best: [...l.order], place: over ? table.find((r) => r.id === ME).place : null, final: table.map((r) => [r.id, r.points]), dates };
  const others = album.filter((t) => t.id !== id), last = rows.length - i === n && !others.some((t) => t.n === l.tours && t.dates.length === DATES) ? rebuilt(l, rows.slice(0, i)) : null;
  return tidy([...others, last, n && mine].filter(Boolean));
}

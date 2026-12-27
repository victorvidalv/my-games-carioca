// Rivales que se abren jugando, en el Torneo y en el Tour: ahí nadie se elige, así que al abrirse entran al sorteo. Los demás de esos modos están desde el primer día.
// Se cuenta lo jugado, no lo ganado: torneos terminados, también si la persona quedó fuera, y fechas completadas.
//   { base: { modo: n }, by: { equipo: { modo: n } }, seen: [ids], open: [ids] }
//   base   lo que se sabe que ya se había jugado cuando todavía no se contaba (hasta la 1.75)
//   by     lo de cada equipo, con su propio nombre: así al juntar dos no se suma dos veces la misma (como en plays.js)
//   seen   con quiénes ya se jugó. A los que faltan los trae el próximo torneo o tour, y se presentan
//   open   los que ya se abrieron: no se cierran aunque después se pida más
import { TOUR, TOURNAMENT } from '../engine/names.js';
import { rosterOf } from '../people/characters.js';
import { DATES } from '../engine/league.js';

/** Cuánto pide cada uno, en el orden en que se abren. */
export const NEEDS = {
  [TOURNAMENT]: { paige: 1, morris: 4, mortimer: 10, agatha: 18, angus: 28, winifred: 40 },
  [TOUR]: { ernest: 3, melissa: 10, archibald: 22, kelly: 40, rodney: 60, octavia: 90 }, // un tour son 15 fechas
};
/** Lo que se pedía hasta la 1.85, cuando no se anotaba a quiénes ya se había abierto. */
const OLD_NEEDS = {
  [TOURNAMENT]: { paige: 1, morris: 3, mortimer: 6, agatha: 10, angus: 15, winifred: 21 },
  [TOUR]: { ernest: 3, melissa: 7, archibald: 12, kelly: 18, rodney: 24, octavia: 30 },
};
const MODES = Object.keys(NEEDS), LOCKED = MODES.flatMap((mode) => Object.keys(NEEDS[mode]));

const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const whole = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);
const counts = (x) => Object.fromEntries(MODES.map((mode) => [mode, whole(x?.[mode])]));

const openWith = (needs, guests) => MODES.flatMap((mode) => { const n = playedIn(guests, mode); return Object.keys(needs[mode]).filter((id) => n >= needs[mode][id]); });
export function cleanGuests(saved) {
  const base = counts(saved?.base);
  const by = Object.fromEntries(Object.entries(isMap(saved?.by) ? saved.by : {}).filter(([id, x]) => /^\w{1,20}$/.test(id) && isMap(x)).map(([id, x]) => [id, counts(x)]));
  const opened = [...(Array.isArray(saved?.open) ? saved.open : openWith(OLD_NEEDS, { base, by })), ...openWith(NEEDS, { base, by })];
  return { base, by, seen: LOCKED.filter((id) => Array.isArray(saved?.seen) && saved.seen.includes(id)), open: LOCKED.filter((id) => opened.includes(id)) };
}

/** Al abrir el juego. Si todavía no se cuenta, parte de lo que se sabe: feats y reach (feats.js) y el tour guardado. */
export function openGuests(saved, { feats, reach, league }) {
  if (isMap(saved)) return cleanGuests(saved);
  const won = Object.values(feats.wins).reduce((a, b) => a + b, 0), tried = Object.values(reach).some((n) => n > 0) ? 1 : 0;
  return cleanGuests({ base: { [TOURNAMENT]: Math.max(won, tried), [TOUR]: Math.max(feats.league.dates, league ? whole(league.tours) * DATES + league.dates.length : 0) } });
}
export const hasPlayed = (guests) => [guests.base, ...Object.values(guests.by)].some((x) => MODES.some((mode) => x[mode] > 0));

/** Se terminó un torneo o una fecha en este equipo. */
export const addPlayed = (guests, mode, device) => cleanGuests({ ...guests, by: { ...guests.by, [device]: { ...counts(guests.by[device]), [mode]: whole(guests.by[device]?.[mode]) + 1 } } });
export const addSeen = (guests, id) => cleanGuests({ ...guests, seen: [...guests.seen, id] });

/** De cada equipo queda lo más nuevo, que ya trae lo anterior. */
export function joinGuests(a, b) {
  const [x, y] = [cleanGuests(a), cleanGuests(b)], most = (p, q) => Object.fromEntries(MODES.map((mode) => [mode, Math.max(whole(p?.[mode]), whole(q?.[mode]))]));
  return cleanGuests({ base: most(x.base, y.base), by: Object.fromEntries([...new Set([...Object.keys(x.by), ...Object.keys(y.by)])].map((id) => [id, most(x.by[id], y.by[id])])), seen: [...x.seen, ...y.seen], open: [...x.open, ...y.open] });
}

/** Cuántos torneos o fechas se han jugado, entre todos los equipos. */
export const playedIn = (guests, mode) => [guests.base, ...Object.values(guests.by)].reduce((n, x) => n + whole(x[mode]), 0);

/** Los de un modo, en orden: [{ id, need, left, open, fresh }]. left: cuánto falta jugar. fresh: ya se abrió y todavía no se juega con él. */
export function listGuests(guests, mode) {
  const n = playedIn(guests, mode);
  return Object.entries(NEEDS[mode] ?? {}).map(([id, need]) => { const seen = guests.seen.includes(id), open = seen || guests.open.includes(id) || n >= need; return { id, need, left: open ? 0 : need - n, open, fresh: open && !seen }; });
}
/** Cuántos torneos o fechas faltan para el próximo; null si ya están todos o si en ese modo no hay. */
export const nextGuest = (guests, mode) => listGuests(guests, mode).find((x) => !x.open)?.left ?? null;

/** Quiénes entran al sorteo: { ids, debuts }. debuts: los recién abiertos, que tienen que tocarle pronto a la persona. */
export function poolOf(mode, guests = cleanGuests(null)) {
  const list = listGuests(guests, mode), shut = list.filter((x) => !x.open).map((x) => x.id);
  return { ids: rosterOf(mode).filter((id) => !shut.includes(id)), debuts: list.filter((x) => x.fresh).map((x) => x.id) };
}

const UNIT = { [TOURNAMENT]: ['torneo', 'torneos'], [TOUR]: ['fecha', 'fechas'] };
/** '1 torneo', '4 fechas'. */
export const amount = (n, mode) => `${n} ${UNIT[mode][n === 1 ? 0 : 1]}`;
/** Cuánto falta para el próximo, en una línea para el inicio; null si no falta ninguno. */
export const guestHint = (guests, mode) => { const left = nextGuest(guests, mode); return left && `${amount(left, mode)} más para otro rival`; };

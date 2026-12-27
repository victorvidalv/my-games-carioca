// Junta el avance de este equipo con el que está en línea, sin que nadie pierda.
//   Estrellas, logros y lo que ya se abrió: se suman; nunca bajan. Las partidas jugadas y ganadas, por equipo (plays.js, deeds.js y, las del Solitario, modes/solitario/save.js), y lo que abre rivales (guests.js), igual.
//   Lo demás: si cambió en un solo lado, queda ese. Si cambió en los dos, de una partida queda la que va más adelante, y del resto, lo de este equipo.
// Para saber qué cambió se guarda una huella de cada parte de la última vez que quedaron iguales (sumsOf).
import { byDuel, byLeague } from '../engine/scoring.js';
import { cleanClaims, fillClaims, joinClaims, oldClaims, openPeople } from './claims.js';
import { cleanFeats, cleanReach } from './feats.js';
import { joinDeeds, readDeeds } from './deeds.js';
import { joinGuests, openGuests } from './guests.js';
import { joinPlays } from './plays.js';
import { cleanStars } from './stars.js';
import { CLAIMS, DEEDS, GAME_KEYS, GUESTS, LETTERS, PLAYS, SOLO, SOLO_DAY, SOLO_GAME, STAR_KEYS, VISIT } from './storage.js';
import { joinSolo } from '../modes/solitario/save.js';
import { joinLetters } from '../letters/engine.js';
import { joinVisits } from '../tessa/visit.js';

const SETTINGS = 'carioca.ajustes', FEATS = 'carioca.logros', KEPT = 'carioca.abiertos';
const REACH = Object.keys(STAR_KEYS).find((key) => byDuel(STAR_KEYS[key])), TOUR = Object.keys(GAME_KEYS).find((key) => byLeague(GAME_KEYS[key]));
/** Ajustes de cada equipo: no se juntan ni cuentan como un cambio. */
const OWN = ['at', 'paused', 'volume', 'music', 'round', 'known', 'open', 'queue'];

/** El mismo texto para el mismo contenido, venga en el orden que venga. */
const text = (x) => JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
const sum = (x) => { let n = 2166136261; for (const c of text(x)) n = Math.imul(n ^ c.codePointAt(0), 16777619); return (n >>> 0).toString(36); };

/** El avance en partes: cada clave es una, salvo los ajustes, que van uno por uno. */
function split(data) {
  const { [SETTINGS]: settings = {}, ...rest } = data;
  return new Map([...Object.entries(rest), ...Object.entries(settings).filter(([k]) => !OWN.includes(k)).map(([k, v]) => [`${SETTINGS}/${k}`, v])]);
}
export const sumsOf = (data) => Object.fromEntries([...split(data)].map(([part, value]) => [part, sum(value)]));
const sameSums = (a, b) => text(a) === text(b);
/** ¿Cambió algo desde esas huellas? */
export const isChanged = (data, sums) => !sameSums(sumsOf(data), sums ?? {});

const union = (a = [], b = []) => [...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])];
const each = (a, b, fn) => Object.fromEntries([...new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])].map((k) => [k, fn(a?.[k], b?.[k])]));
const most = (a, b) => each(a, b, (x = 0, y = 0) => Math.max(x, y));
const best = (a, b) => each(a, b, (x = 0, y = 0) => (x && y ? Math.min(x, y) : x || y)); // un lugar: 1 es el mejor y 0, ninguno
const joinFeats = (a, b) => ({
  wins: most(a.wins, b.wins), pure: most(a.pure, b.pure), sweeps: most(a.sweeps, b.sweeps), before: Math.max(a.before, b.before),
  league: { dates: Math.max(a.league.dates, b.league.dates), streak: Math.max(a.league.streak, b.league.streak), best: best(a.league.best, b.league.best) },
  online: most(a.online, b.online),
});

// Un lado sin actualizar no trae lo que todavía no se anotaba en su versión: se deduce de lo que sí trae, igual que al abrir el juego ahí. all: ese lado, en partes.
/** Los premios que ya había abierto: no se le vuelven a regalar los mazos ni a anunciar los personajes que ya tenía. */
const claimsOf = (all) => {
  const stars = Object.fromEntries(Object.entries(STAR_KEYS).filter(([key]) => key !== REACH).map(([key, id]) => [id, cleanStars(all.get(key), id)]));
  return fillClaims({ personajes: openPeople(all.get(KEPT), all.get(GUESTS)), ...cleanClaims(all.get(CLAIMS), oldClaims(all.get(KEPT)?.mazos)) }, { stars, feats: cleanFeats(all.get(FEATS), cleanReach(all.get(REACH))), deeds: all.get(DEEDS), plays: all.get(PLAYS) });
};
/** Cuánto había jugado del Torneo y del Tour. */
const guestsOf = (all) => { const reach = cleanReach(all.get(REACH)); return openGuests(all.get(GUESTS), { feats: cleanFeats(all.get(FEATS), reach), reach, league: all.get(TOUR)?.league }); };

/** Cuánto lleva algo a medias, de lo que más pesa a lo que menos. */
function progress(mode, data) {
  const table = data?.state ? [data.state.roundIndex + 1, data.state.turnCount] : [0, 0];
  if (byLeague(mode) && data?.league) return [1, data.league.tours ?? 0, data.league.dates.length, ...table];
  if (byDuel(mode) && data?.tournament) return [data.tournament.scores.length, ...table];
  return [0, ...table];
}
/** Lo que va más adelante; si van iguales, lo primero. */
function further(mode, a, b) {
  if (!a || !b) return a ?? b;
  const [x, y] = [progress(mode, a), progress(mode, b)], at = x.findIndex((n, i) => n !== y[i]);
  return at < 0 || x[at] > y[at] ? a : b;
}

/** mine y theirs: el avance de aquí y el de allá, ya revisados (progress.js). sums: huellas de la última vez que fueron iguales, o null si es la primera. */
export function mergeProgress(mine, theirs, sums) {
  const [a, b] = [split(mine), split(theirs)], out = {}, settings = {};
  const old = (part) => (sums && Object.hasOwn(sums, part) ? sums[part] : undefined);
  const now = (part, side) => (side.has(part) ? sum(side.get(part)) : undefined);
  for (const part of new Set([...a.keys(), ...b.keys()])) {
    const [x, y] = [a.get(part), b.get(part)];
    let value;
    const adds = [KEPT, CLAIMS, PLAYS, GUESTS, DEEDS, FEATS, LETTERS, VISIT, SOLO].includes(part) || Object.hasOwn(STAR_KEYS, part); // lo que sólo se suma
    if (now(part, a) === now(part, b)) value = x;
    else if (part === CLAIMS) value = joinClaims(claimsOf(a), claimsOf(b), readDeeds(joinDeeds(a.get(DEEDS), b.get(DEEDS))).games);
    else if (part === GUESTS) value = joinGuests(guestsOf(a), guestsOf(b));
    else if (adds && (x === undefined || y === undefined)) value = x ?? y;
    else if (part === KEPT) value = each(x, y, union);
    else if (part === PLAYS) value = joinPlays(x, y);
    else if (part === DEEDS) value = joinDeeds(x, y);
    else if (part === LETTERS) value = joinLetters(x, y);
    else if (part === VISIT) value = joinVisits(x, y);
    else if (part === SOLO) value = joinSolo(x, y);
    else if (part === REACH) value = most(cleanReach(x), cleanReach(y));
    else if (part === FEATS) value = joinFeats(cleanFeats(x, cleanReach(a.get(REACH))), cleanFeats(y, cleanReach(b.get(REACH))));
    else if (adds) value = each(x, y, union);
    else if (sums && now(part, a) === old(part)) value = y; // aquí no cambió: manda lo de allá, también si ya no está
    else if (sums && now(part, b) === old(part)) value = x;
    else if (Object.hasOwn(GAME_KEYS, part)) value = further(GAME_KEYS[part], x, y);
    else if (part === SOLO_GAME) value = (y?.made ?? 0) > (x?.made ?? 0) ? y : x;
    else if (part === SOLO_DAY) value = !x || !y ? x ?? y : (y.day - x.day || y.made - x.made) > 0 ? y : x; // el del día más nuevo
    else value = sums ? x ?? y : y ?? x; // la primera vez, un equipo recién conectado toma lo que la persona ya tenía
    if (value === undefined) continue;
    if (part.startsWith(`${SETTINGS}/`)) settings[part.slice(SETTINGS.length + 1)] = value; else out[part] = value;
  }
  for (const k of OWN) { const value = mine[SETTINGS]?.[k] ?? theirs[SETTINGS]?.[k]; if (value !== undefined) settings[k] = value; }
  return Object.keys(settings).length ? { [SETTINGS]: settings, ...out } : out;
}

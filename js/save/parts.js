// Todo lo que es de la persona y viaja con ella: una ficha por cosa, con el nombre con que se guarda, cómo se revisa y qué se hace cuando dos equipos traen algo distinto.
// Para guardar algo nuevo se agrega su ficha aquí y sus dos funciones, load y save, en storage.js. Lo que es sólo del equipo va en HERE (storage.js).
//
//   clean(valor)    lo que se puede usar de él, o undefined si nada: puede venir dañado, a medias o de otra versión
//   y una de estas dos, según qué sea:
//   join(a, b, A, B)  sólo suma, así que nadie pierde nada. a y b: los dos lados, ya distintos; A y B: todo lo que trae cada uno, por si hace falta
//   pick(a, b, first)  hay que elegir uno. Sólo se pregunta si cambió en los dos. a: el de aquí; first: es la primera vez que se juntan
//   alone: true     con join: se llama también si un solo lado lo trae, porque lo que falta en el otro se deduce
//   played(valor)   ¿muestra que ya se jugó? Con eso se empieza a guardar en línea
import { byDuel, byLeague, SCORING } from '../engine/scoring.js';
import { INDIVIDUAL, PAIRS, SOLITAIRE, TOUR } from '../engine/names.js';
import { cleanLetters, joinLetters } from '../letters/engine.js';
import { openGame } from '../modes/solitario/game.js';
import { cleanSolo, joinSolo, readSolo } from '../modes/solitario/save.js';
import { APART } from '../people/skins.js';
import { cleanClaims, fillClaims, joinClaims, oldClaims, openPeople } from '../rewards/claims.js';
import { cleanDeeds, joinDeeds, readDeeds } from '../rewards/deeds.js';
import { cleanEncounters, joinEncounters } from '../rewards/encounters.js';
import { cleanFeats, cleanReach } from '../rewards/feats.js';
import { cleanGuests, joinGuests, openGuests } from '../rewards/guests.js';
import { cleanMarks, joinMarks, marksOf } from '../rewards/marks.js';
import { readFacts } from '../rewards/medals.js';
import { cleanPlays, joinPlays, readPlays } from '../rewards/plays.js';
import { cleanStars } from '../rewards/stars.js';
import { bridge } from '../rewards/steady.js';
import { cleanAlbum, joinAlbums, recall } from '../tessa/album.js';
import { cleanCall, joinCalls } from '../tessa/call.js';
import { cleanFriend, joinFriends } from '../tessa/friend.js';
import { cleanVisit, joinVisits } from '../tessa/visit.js';
import { cleanEvents, EVENTS as WEEKLY, joinEvents, modeOf } from '../week/events.js';
import { cleanPast, joinPast } from '../week/history.js';
import { isMap, texts } from './check.js';
import { cleanGame } from './sound.js';

// ── Los nombres ─────────────────────────────────────────────────────────
/** Cada modo tiene lo suyo aparte. Lo de Individual conserva el nombre que tenía cuando era el único. */
const keyOf = (name, mode) => (mode === INDIVIDUAL ? name : `${name}.${mode}`);
export const gameKey = (mode) => keyOf('carioca.partida', mode), starsKey = (mode) => keyOf('carioca.estrellas', mode);
export const SETTINGS = 'carioca.ajustes', LAST_VOICE = 'carioca.voz', CHEERS = 'carioca.tessa', KEPT = 'carioca.abiertos', PHRASES = 'carioca.frases', HISTORY = 'carioca.historial', MET = 'carioca.enfrentados',
  FEATS = 'carioca.logros', PLAYS = 'carioca.jugadas', GUESTS = 'carioca.invitados', LETTERS = 'carioca.cartas', VISIT = 'carioca.visita', FRIEND = 'carioca.compania', CALL = 'carioca.llamada', EVENTS = 'carioca.eventos', PAST = 'carioca.eventos.historia', DEEDS = 'carioca.hazanas', CLAIMS = 'carioca.premios', MARKS = 'carioca.marcas', ENCOUNTERS = 'carioca.encuentros', ALBUM = 'carioca.album',
  SOLO = 'carioca.solitario', SOLO_GAME = gameKey(SOLITAIRE), SOLO_DAY = gameKey(`${SOLITAIRE}-dia`), CALL_GAME = gameKey(`${PAIRS}-llamada`);
const MODES = Object.keys(SCORING);
/** Dónde queda la partida a medias y dónde las estrellas de cada modo: { clave: modo }. Online guarda estrellas, pero no partidas: ésas están en el servidor. */
export const GAME_KEYS = Object.fromEntries(MODES.map((id) => [gameKey(id), id])), STAR_KEYS = Object.fromEntries([...MODES, ...APART].map((id) => [starsKey(id), id]));
const REACH = starsKey(MODES.find(byDuel)), TOUR_GAME = gameKey(MODES.find(byLeague)); // en el Torneo, las estrellas son hasta dónde se llegó en cada nivel

// ── Cómo se revisa ──────────────────────────────────────────────────────
const map = (value) => (isMap(value) ? value : undefined), list = (value) => (Array.isArray(value) ? value : undefined), words = (value) => (texts(value) ? value : undefined);
const mapWith = (clean) => (value) => (isMap(value) ? clean(value) : undefined);
/** Los ajustes que el juego usa sin preguntar. Lo demás se revisa al abrir (App). */
const CHECKED = { name: (x) => typeof x === 'string' && x.length <= 40, volume: (x) => x >= 0 && x <= 1, paused: (x) => typeof x === 'boolean', at: Number.isFinite };
const some = (value) => (isMap(value) ? Object.keys(value).length > 0 : !!value?.length);

// ── Cómo se junta ───────────────────────────────────────────────────────
const union = (a = [], b = []) => [...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])];
const each = (a, b, fn) => Object.fromEntries([...new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])].map((k) => [k, fn(a?.[k], b?.[k])]));
const unions = (a, b) => each(a, b, union);
const most = (a, b) => each(a, b, (x = 0, y = 0) => Math.max(x, y));
const best = (a, b) => each(a, b, (x = 0, y = 0) => (x && y ? Math.min(x, y) : x || y)); // un lugar: 1 es el mejor y 0, ninguno
/** Lo de este equipo; la primera vez, uno recién conectado toma lo que la persona ya tenía. */
export const ours = (a, b, first) => (first ? b ?? a : a ?? b);

const reachOf = (all) => cleanReach(all.get(REACH)), featsOf = (all) => cleanFeats(all.get(FEATS), reachOf(all));
const joinFeats = (a, b) => ({
  wins: most(a.wins, b.wins), pure: most(a.pure, b.pure), sweeps: most(a.sweeps, b.sweeps), before: Math.max(a.before, b.before),
  league: { dates: Math.max(a.league.dates, b.league.dates), streak: Math.max(a.league.streak, b.league.streak), best: best(a.league.best, b.league.best) },
  online: most(a.online, b.online),
});
// Un lado sin actualizar no trae lo que todavía no se anotaba en su versión: se deduce de lo que sí trae, igual que al abrir el juego ahí. all: ese lado.
/** Los premios que ya había abierto: no se le vuelven a regalar los mazos ni a anunciar los personajes que ya tenía. */
const claimsOf = (all) => {
  const stars = Object.fromEntries(Object.entries(STAR_KEYS).filter(([key]) => key !== REACH).map(([key, id]) => [id, cleanStars(all.get(key), id)]));
  const facts = { stars, feats: featsOf(all), deeds: all.get(DEEDS), plays: all.get(PLAYS) }, ajuste = bridge(all.get(KEPT)?.mazos, readFacts(facts).played);
  return fillClaims({ personajes: openPeople(all.get(KEPT), all.get(GUESTS)), ...cleanClaims(all.get(CLAIMS), oldClaims(all.get(KEPT)?.mazos)) }, { ...facts, ajuste });
};
/** Cuánto había jugado del Torneo y del Tour. */
const guestsOf = (all) => openGuests(all.get(GUESTS), { feats: featsOf(all), reach: reachOf(all), league: all.get(TOUR_GAME)?.league });

/** Lo que Tessa recuerda de cada tour, puesto al día con el que hay en ese lado: si allá se terminó y aquí ya se empezó otro, el terminado no se pierde. */
const albumOf = (all) => recall(all.get(ALBUM), all.get(TOUR_GAME)?.league, marksOf(all.get(MARKS), TOUR, 3));

/** Cuánto lleva algo a medias, de lo que más pesa a lo que menos. */
function progress(mode, data) {
  const table = data?.state ? [data.state.roundIndex + 1, data.state.turnCount] : [0, 0];
  if (byLeague(mode) && data?.league) return [1, data.league.tours ?? 0, data.league.dates.length, ...table];
  if (byDuel(mode) && data?.tournament) return [data.tournament.scores.length, ...table];
  return [0, ...table];
}
/** Lo que va más adelante; si van iguales, lo primero. */
const further = (mode) => (a, b) => {
  if (!a || !b) return a ?? b;
  const [x, y] = [progress(mode, a), progress(mode, b)], at = x.findIndex((n, i) => n !== y[i]);
  return at < 0 || x[at] > y[at] ? a : b;
};
/** La partida de un día: manda la más nueva y, si las dos son del mismo, la que va más adelante. key: dónde lleva el día. */
const dated = (key, mode) => (a, b) => (a && b && a[key] !== b[key] ? (b[key] > a[key] ? b : a) : further(mode)(a, b));
const newestDay = (a, b) => (!a || !b ? a ?? b : (b.day - a.day || b.made - a.made) > 0 ? b : a);

// ── Las fichas ──────────────────────────────────────────────────────────
export const PARTS = {
  // Al juntar se miran de a uno, y los de cada equipo no se juntan (merge.js).
  [SETTINGS]: { clean: mapWith((value) => Object.fromEntries(Object.entries(value).filter(([k, x]) => !Object.hasOwn(CHECKED, k) || CHECKED[k](x)))), pick: ours },
  // La última frase de voz de cada ocasión, las exclamaciones de Tessa y las frases de los rivales ya dichas, para no repetirlas.
  [LAST_VOICE]: { clean: map, pick: ours },
  [CHEERS]: { clean: words, pick: ours },
  // Rivales y mazos que ya se abrieron (rewards/kept.js).
  [KEPT]: { clean: map, join: unions },
  [PHRASES]: { clean: words, pick: ours },
  // Cómo terminaron las últimas partidas, y con quiénes tocó en los últimos torneos. Hasta la 1.50 era uno solo.
  [HISTORY]: { clean: list, pick: ours, played: some },
  [MET]: { clean: (value) => (Array.isArray(value) ? value.filter((id) => typeof id === 'string') : typeof value === 'string' ? value : undefined), pick: ours },
  [FEATS]: { clean: map, join: (a, b, A, B) => joinFeats(cleanFeats(a, reachOf(A)), cleanFeats(b, reachOf(B))), played: some },
  // Cuánto se ha jugado; de eso sale también qué rivales se abrieron.
  [PLAYS]: { clean: mapWith(cleanPlays), join: joinPlays, played: (value) => readPlays(value).games > 0 },
  [GUESTS]: { clean: mapWith(cleanGuests), join: (a, b, A, B) => joinGuests(guestsOf(A), guestsOf(B)), alone: true },
  // Tessa: lo que ha conversado, sus cartas y su visita.
  [FRIEND]: { clean: mapWith(cleanFriend), join: joinFriends },
  [LETTERS]: { clean: mapWith(cleanLetters), join: joinLetters },
  [VISIT]: { clean: mapWith(cleanVisit), join: joinVisits },
  // Lo que recuerda de cada tour.
  [ALBUM]: { clean: (value) => { const all = cleanAlbum(value); return all.length ? all : undefined; }, join: (a, b, A, B) => joinAlbums(albumOf(A), albumOf(B)), alone: true },
  // La llamada de la semana, y su partida a medias, que es de Parejas y lleva de qué día es (call).
  [CALL]: { clean: mapWith(cleanCall), join: joinCalls },
  [CALL_GAME]: { clean: (value) => (Number.isSafeInteger(value?.call) ? cleanGame(PAIRS, value) : undefined), pick: dated('call', PAIRS), played: some },
  // Los minieventos de la semana, lo ganado en todos los eventos y la partida a medias de cada uno, que lleva de qué día es (event).
  [EVENTS]: { clean: mapWith(cleanEvents), join: joinEvents },
  [PAST]: { clean: mapWith(cleanPast), join: joinPast },
  ...Object.fromEntries(Object.keys(WEEKLY).filter((id) => WEEKLY[id].mini).map((id) => [modeOf(id), id]).map(([mode, id]) => [gameKey(`${mode}-${id}`), { clean: (value) => (Number.isSafeInteger(value?.event) ? cleanGame(mode, value) : undefined), pick: dated('event', mode), played: some }])),
  // Partidas terminadas y ganadas, y los premios ya abiertos.
  [DEEDS]: { clean: mapWith(cleanDeeds), join: joinDeeds },
  [CLAIMS]: { clean: mapWith(cleanClaims), join: (a, b, A, B) => joinClaims(claimsOf(A), claimsOf(B), readDeeds(joinDeeds(A.get(DEEDS), B.get(DEEDS))).games), alone: true },
  // Cómo le ha ido en las últimas de cada tipo, y cuántas veces ha jugado con cada rival.
  [MARKS]: { clean: mapWith(cleanMarks), join: joinMarks },
  [ENCOUNTERS]: { clean: mapWith(cleanEncounters), join: joinEncounters },
  // El Solitario: lo ganado, la partida a medias y la del día.
  [SOLO]: { clean: mapWith(cleanSolo), join: joinSolo, played: (value) => readSolo(value).won > 0 },
  [SOLO_GAME]: { clean: (value) => (openGame(value) ? value : undefined), pick: (a, b) => ((b?.made ?? 0) > (a?.made ?? 0) ? b : a), played: Boolean },
  [SOLO_DAY]: { clean: (value) => (openGame(value)?.day ? value : undefined), pick: newestDay, played: Boolean },
  ...Object.fromEntries(Object.keys(STAR_KEYS).map((key) => [key, { clean: map, join: key === REACH ? (a, b) => most(cleanReach(a), cleanReach(b)) : unions, played: some }])),
  ...Object.fromEntries(Object.entries(GAME_KEYS).map(([key, mode]) => [key, { clean: (value) => cleanGame(mode, value), pick: further(mode), played: some }])),
};
/** Todas las claves, en el orden en que se guardan. */
export const KEYS = Object.keys(PARTS);

// Lo que se guarda en el equipo: leer y escribir cada cosa. Qué es cada una y cómo se junta entre equipos está en su ficha (parts.js).
import { INDIVIDUAL } from '../engine/names.js';
import { ALBUM, CALL, CHEERS, CLAIMS, DEEDS, ENCOUNTERS, EVENTS, FEATS, FRIEND, gameKey, GUESTS, HISTORY, KEPT, KEYS, LAST_VOICE, LETTERS, MARKS, MET, PAST, PHRASES, PLAYS, SETTINGS, SOLO, starsKey, VISIT } from './parts.js';
import { newCode } from './save-code.js';

/** El diario de lo que se juega, que espera aquí hasta poder enviarse (journal.js). Es lo único que se puede perder: si falta espacio, se suelta para que quepa el avance. */
const JOURNAL = 'carioca.diario';
let closed = false; // con el avance recién cambiado por otro, lo que hay en pantalla ya no se guarda: falta sólo volver a cargar
const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const write = (key, value) => {
  if (closed) return;
  const text = JSON.stringify(value);
  try { localStorage.setItem(key, text); } catch { // modo privado o sin espacio
    if (key !== JOURNAL) try { localStorage.removeItem(JOURNAL); localStorage.setItem(key, text); } catch { /* no hay más que soltar */ }
  }
};
export const loadGame = (scoring) => read(gameKey(scoring), null);
export const saveGame = (scoring, data) => write(gameKey(scoring), data);
const erase = (key) => { if (!closed) try { localStorage.removeItem(key); } catch { /* idem */ } };
export const clearGame = (scoring) => erase(gameKey(scoring));
/** Hasta la 1.25 había una sola partida guardada para todos los modos: pasa al suyo. */
export function sortSavedGame(scoringOf) {
  const data = loadGame(INDIVIDUAL), scoring = scoringOf(data?.state?.scoring);
  if (!data || scoring === INDIVIDUAL) return;
  if (!loadGame(scoring)) saveGame(scoring, data);
  if (loadGame(scoring)) clearGame(INDIVIDUAL);
}
export const loadSettings = (defaults) => ({ ...defaults, ...read(SETTINGS, {}) });
export const saveSettings = (s) => write(SETTINGS, s);
/** Última frase de voz usada en cada ocasión, para no repetirla en la próxima partida. */
export const lastVoice = (key) => read(LAST_VOICE, {})[key];
/** Las exclamaciones de Tessa ya dichas (tessa/voice.js), de la más antigua a la más reciente. */
export const loadCheers = () => read(CHEERS, []);
export const rememberCheer = (id) => write(CHEERS, [...loadCheers().filter((x) => x !== id), id]);
export const rememberVoice = (key, file) => write(LAST_VOICE, { ...read(LAST_VOICE, {}), [key]: file });
export const loadStars = (scoring) => read(starsKey(scoring), null);
export const saveStars = (scoring, stars) => write(starsKey(scoring), stars);
/** Rivales y mazos que ya se abrieron (kept.js). */
export const loadKept = () => read(KEPT, null);
export const saveKept = (kept) => write(KEPT, kept);
/** Frases que los rivales ya dijeron, de la más antigua a la más reciente. */
export const loadPhrases = () => read(PHRASES, []);
export const savePhrases = (used) => write(PHRASES, used);
/** Resultado de las últimas partidas terminadas. */
export const loadHistory = () => read(HISTORY, []);
export const saveHistory = (games) => write(HISTORY, games);
/** Rivales enfrentados en los últimos torneos, el más reciente primero: el próximo sorteo los evita. */
export const loadMet = () => [read(MET, [])].flat();
export const saveMet = (ids) => write(MET, ids);
/** Lo ganado en el torneo, el tour y Online, para sus logros (feats.js). */
export const loadFeats = () => read(FEATS, null);
export const saveFeats = (feats) => write(FEATS, feats);
/** Cuántas partidas se han jugado, cuánto rato y cuándo fue la última (plays.js). */
export const loadPlays = () => read(PLAYS, null);
export const savePlays = (plays) => write(PLAYS, plays);
/** Cuánto se ha jugado en el Torneo y en el Tour, y con qué rivales de los que se abren así (guests.js). */
export const loadGuests = () => read(GUESTS, null);
export const saveGuests = (guests) => write(GUESTS, guests);
/** Partidas terminadas y ganadas, para las canciones y las medallas (deeds.js), y los premios que ya se abrieron (claims.js). */
export const loadDeeds = () => read(DEEDS, null);
export const saveDeeds = (deeds) => write(DEEDS, deeds);
export const loadClaims = () => read(CLAIMS, null);
export const saveClaims = (claims) => write(CLAIMS, claims);
/** Las últimas partidas de cada tipo, para comparar a la persona consigo misma (marks.js), y cuántas ha jugado con cada rival (encounters.js). */
export const loadMarks = () => read(MARKS, null);
export const saveMarks = (marks) => write(MARKS, marks);
export const loadEncounters = () => read(ENCOUNTERS, null);
export const saveEncounters = (encounters) => write(ENCOUNTERS, encounters);

export const loadJournal = () => read(JOURNAL, null);
export const saveJournal = (journal) => write(JOURNAL, journal);

/** Las cartas de Tessa que ya se leyeron y qué se le contestó (js/letters/engine.js). */
export const loadLetters = () => read(LETTERS, null);
export const saveLetters = (letters) => write(LETTERS, letters);

/** Tessa como compañía: lo que ya dijo y lo que se le contestó (js/tessa/friend.js). */
export const loadFriend = () => read(FRIEND, null);
export const saveFriend = (friend) => write(FRIEND, friend);

/** Lo que Tessa recuerda de cada tour (js/tessa/album.js). */
export const loadAlbum = () => read(ALBUM, null);
export const saveAlbum = (album) => write(ALBUM, album);

/** La visita de Tessa: hasta cuándo se avisó, si se la eligió y cuándo se jugó con ella (js/tessa/visit.js). */
export const loadVisit = () => read(VISIT, null);
export const saveVisit = (visit) => write(VISIT, visit);

/** La llamada de la semana (js/tessa/call.js). La partida va con loadGame, en su propio lugar. */
export const loadCall = () => read(CALL, null);
export const saveCall = (call) => write(CALL, call);

/** Los eventos de la semana (js/week/events.js). Sus partidas van con loadGame, cada una en su lugar. */
export const loadEvents = () => read(EVENTS, null);
export const saveEvents = (events) => write(EVENTS, events);
export const loadPast = () => read(PAST, null);
export const savePast = (past) => write(PAST, past);

/** El Solitario: ganados, récords y por qué reparto va (js/modes/solitario/save.js), y la partida a medias; la del día, aparte. */
export const loadSolo = () => read(SOLO, null);
export const saveSolo = (solo) => write(SOLO, solo);

// ── Todo junto, para el avance en línea (progress.js, merge.js) ─────────
const LINK = 'carioca.enlace', ROOM = 'carioca.sala', SEAT = 'carioca.mesa', DEVICE = 'carioca.equipo', BEFORE = 'carioca.antes', DONE = 'carioca.cargado';
/** Lo que es sólo de este equipo. */
export const HERE = [LINK, ROOM, SEAT, DEVICE, JOURNAL, BEFORE, DONE];

/** Con qué nombre cuenta sus partidas este equipo. Se inventa una vez. */
export function loadDevice() {
  const saved = read(DEVICE, null);
  if (saved) return saved;
  const id = newCode();
  write(DEVICE, id);
  return id;
}

/** El código del avance de este equipo y qué fue lo último que se igualó (cloud.js), o null. Los de la 1.60 eran de otra forma (con url) y no alcanzaron a usarse. */
export const loadLink = () => { const link = read(LINK, null); return link?.url ? null : link; };
export const saveLink = (link) => (link ? write(LINK, link) : erase(LINK));
/** El código de sala, que se escribe una vez por equipo: sirve para ver cómo van los demás y para jugar en línea. '' si no está. */
export const loadCode = () => read(ROOM, '');
export const saveCode = (code) => (code ? write(ROOM, code) : erase(ROOM));
/** Quién es este equipo en la mesa en línea y en qué partida quedó (modes/online/index.js), o null. */
export const loadSeat = () => read(SEAT, null);
export const saveSeat = (seat) => write(SEAT, seat);

/** Todo el avance: { clave: valor }. */
export const readAll = () => Object.fromEntries(KEYS.map((key) => [key, read(key, null)]).filter(([, value]) => value !== null));

const put = (raw) => {
  for (const key of KEYS) localStorage.removeItem(key);
  for (const [key, text] of Object.entries(raw)) localStorage.setItem(key, text);
};
/**
 * Cambia todo el avance por otro, o nada: lo de antes queda aparte hasta que el juego abra bien con lo nuevo (tryReplaced).
 * link y failed: con qué queda conectado el equipo si resulta y si no. Desde aquí la pantalla que está abierta no guarda más, así que después hay que volver a cargar. Devuelve si se pudo.
 */
export function replaceAll(data, link, failed) {
  try {
    const before = Object.fromEntries(KEYS.map((key) => [key, localStorage.getItem(key)]).filter(([, text]) => text !== null));
    localStorage.removeItem(DONE);
    localStorage.setItem(BEFORE, JSON.stringify({ all: before, link: read(LINK, null), failed }));
    put(Object.fromEntries(Object.entries(data).filter(([key]) => KEYS.includes(key)).map(([key, value]) => [key, JSON.stringify(value)])));
    localStorage.setItem(LINK, JSON.stringify(link));
    localStorage.setItem(DONE, '1');
  } catch { undoReplace(true); return false; }
  closed = true;
  return true;
}
/** bad: lo nuevo no sirvió, y el equipo queda anotando eso para no insistir. */
function undoReplace(bad) {
  const before = read(BEFORE, null);
  if (before) { put(before.all); localStorage.setItem(LINK, JSON.stringify(bad ? before.failed : before.link)); }
  for (const key of [BEFORE, DONE]) localStorage.removeItem(key);
}
/**
 * Abre el juego. Si el avance se acababa de cambiar y con él no abre, vuelve el de antes. open(): abre; failed(): se deshizo y hay que volver a cargar.
 */
export function tryReplaced(open, failed) {
  let fresh = false;
  closed = false;
  try {
    fresh = localStorage.getItem(BEFORE) !== null;
    if (fresh && localStorage.getItem(DONE) === null) { undoReplace(false); fresh = false; } // se cortó a la mitad
  } catch { /* sin guardado */ }
  try { open(); } catch (error) {
    if (!fresh) throw error;
    undoReplace(true);
    closed = true;
    return failed();
  }
  if (fresh) for (const key of [BEFORE, DONE]) localStorage.removeItem(key);
}

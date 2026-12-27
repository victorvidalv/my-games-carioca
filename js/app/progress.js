// El avance que llega de afuera: se revisa antes de usarlo, porque puede venir dañado, a medias o de otra versión.
// Lo que no se puede leer se descarta, igual que hace el juego al abrir; lo demás queda tal como venía, y lo ponen al día los mismos que leen lo guardado.
import { LEVELS } from '../ai/levels.js';
import { createDeck } from '../engine/cards.js';
import { GROUP_NAMES, getRound } from '../engine/rules.js';
import { byDuel, SCORING } from '../engine/scoring.js';
import { getAvatar, getCharacter } from './characters.js';
import { cleanFeats, cleanReach, countFeats, TOTAL_FEATS } from './feats.js';
import { openSave } from './saves.js';
import { ongoing } from '../modes/tour/save.js';
import { cleanClaims, fillClaims } from './claims.js';
import { cleanDeeds } from './deeds.js';
import { cleanGuests } from './guests.js';
import { listChallenges, medalStars, readFacts } from './medals.js';
import { cleanPlays, readPlays } from './plays.js';
import { cleanStars, totalStars } from './stars.js';
import { bestRun, countDays } from '../modes/solitario/daily.js';
import { countSolo } from '../modes/solitario/feats.js';
import { openGame } from '../modes/solitario/game.js';
import { cleanSolo, readSolo } from '../modes/solitario/save.js';
import { cleanLetters } from '../letters/engine.js';
import { cleanVisit } from '../tessa/visit.js';
import { CLAIMS, DEEDS, GAME_KEYS, GUESTS, KEYS, LETTERS, PLAYS, SOLO, SOLO_DAY, SOLO_GAME, STAR_KEYS, VISIT } from './storage.js';

export const APP = 'carioca';
const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
const texts = (x) => Array.isArray(x) && x.every((t) => typeof t === 'string');

/** ¿La versión a es más nueva que la b? '1.60' lo es más que '1.9'. */
export function isNewer(a, b) {
  const [[a1, a2], [b1, b2]] = [a, b].map((v) => v.split('.').map(Number));
  return a1 - b1 > 0 || (a1 === b1 && a2 > b2);
}

const DECK = createDeck();
/** ¿Se puede seguir esta partida? Que estén las 108 cartas, una vez cada una, y que cada quien tenga lo suyo. */
export function isSound(s) {
  if (!isMap(s) || !Array.isArray(s.players) || s.players.length < 2 || s.players.length > 4) return false;
  const n = s.players.length, each = (list, ok) => Array.isArray(list) && list.length === n && list.every(ok);
  const card = (c) => { const real = isMap(c) && DECK[c.id]; return !!real && c.rank === real.rank && c.suit === real.suit && c.joker === real.joker; };
  const cards = (list) => Array.isArray(list) && list.every(card);
  const known = (p) => isMap(p) && typeof p.name === 'string' && (p.character === undefined || !!getCharacter(p.character, s.scoring)) && (!p.cpu || Object.hasOwn(LEVELS, p.level));
  if (!s.players.every(known) || s.players[0].cpu || !s.players.slice(1).every((p) => p.cpu)) return false;
  if (!Array.isArray(s.rounds) || !s.rounds.every(getRound) || !isCount(s.roundIndex) || s.roundIndex >= s.rounds.length) return false;
  if (!isMap(s.rules) || !Array.isArray(s.scores) || !s.scores.every((r) => each(r, isCount)) || !Array.isArray(s.history) || !s.history.every(isMap)) return false;
  if (!['draw', 'play', 'roundEnd', 'gameEnd'].includes(s.phase) || !isCount(s.turnCount) || !isCount(s.turn) || s.turn >= n || !Number.isInteger(s.rng) || !isCount(s.starter)) return false;
  if (/End$/.test(s.phase) && !isMap(s.result)) return false;
  if (!each(s.downTurn, (t) => t === null || isCount(t)) || !each(s.hands, cards) || !cards(s.stock) || !cards(s.discard)) return false;
  if (!Array.isArray(s.melds) || !s.melds.every((m) => isMap(m) && Object.hasOwn(GROUP_NAMES, m.type) && cards(m.cards) && m.cards.length)) return false;
  const all = [...s.hands.flat(), ...s.stock, ...s.discard, ...s.melds.flatMap((m) => m.cards)].map((c) => c.id);
  return all.length === DECK.length && new Set(all).size === all.length;
}

const isTable = (ui) => isMap(ui) && Array.isArray(ui.order) && Array.isArray(ui.slots) && ui.slots.every(Array.isArray) && Number.isInteger(ui.round) && (ui.tessa === undefined || (Array.isArray(ui.tessa?.said) && texts(ui.tessa.tried)));

/** Lo que quedó a medias en un modo, o undefined si no se puede seguir. */
function cleanGame(mode, data) {
  if (!isMap(data) || !openSave(mode, data)) return undefined;
  const { league: l } = data;
  if (l && !((l.heard === undefined || texts(l.heard)) && (l.before === undefined || isMap(l.before)) && (l.tours === undefined || isCount(l.tours)))) return undefined;
  if (data.state !== undefined && !isSound(data.state)) {
    if (!l && !data.tournament) return undefined;
    const { state, ui, ...rest } = data; // la fecha o el duelo parten de nuevo
    return rest;
  }
  return data.ui === undefined || isTable(data.ui) ? data : { ...data, ui: undefined };
}

/** Los ajustes que el juego usa sin preguntar. Lo demás se revisa al abrir (App). */
const SETTINGS = { name: (x) => typeof x === 'string' && x.length <= 40, volume: (x) => x >= 0 && x <= 1, paused: (x) => typeof x === 'boolean', at: Number.isFinite };

function cleanPart(key, value) {
  if (Object.hasOwn(GAME_KEYS, key)) return cleanGame(GAME_KEYS[key], value);
  if (key === 'carioca.ajustes') return isMap(value) ? Object.fromEntries(Object.entries(value).filter(([k, x]) => !Object.hasOwn(SETTINGS, k) || SETTINGS[k](x))) : undefined;
  if (key === 'carioca.tessa' || key === 'carioca.frases') return texts(value) ? value : undefined;
  if (key === 'carioca.historial') return Array.isArray(value) ? value : undefined;
  if (key === 'carioca.enfrentados') return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : typeof value === 'string' ? value : undefined; // hasta la 1.50 era uno solo
  if (key === GUESTS) return isMap(value) ? cleanGuests(value) : undefined;
  if (key === PLAYS) return isMap(value) ? cleanPlays(value) : undefined;
  if (key === DEEDS) return isMap(value) ? cleanDeeds(value) : undefined;
  if (key === LETTERS) return isMap(value) ? cleanLetters(value) : undefined;
  if (key === VISIT) return isMap(value) ? cleanVisit(value) : undefined;
  if (key === CLAIMS) return isMap(value) ? cleanClaims(value) : undefined;
  if (key === SOLO) return isMap(value) ? cleanSolo(value) : undefined;
  if (key === SOLO_GAME) return openGame(value) ? value : undefined;
  if (key === SOLO_DAY) return openGame(value)?.day ? value : undefined;
  return isMap(value) ? value : undefined;
}

/** Deja sólo lo que se puede usar. */
export const cleanProgress = (data) => Object.fromEntries(KEYS.filter((key) => Object.hasOwn(data, key)).map((key) => [key, cleanPart(key, data[key])]).filter(([, value]) => value !== undefined && value !== null));

/** Lo que se sube: { app, version, data }. */
export const pack = (data, version) => ({ app: APP, version, data });
/** Lo que se baja: { data } listo para usar, o { trouble }: 'nuevo' si viene de una versión que este equipo todavía no tiene, 'ajeno' si no es de este juego. */
export function unpack(box, version) {
  if (!isMap(box) || box.app !== APP || !/^\d{1,4}\.\d{1,5}$/.test(box.version) || !isMap(box.data)) return { trouble: 'ajeno' };
  return isNewer(box.version, version) ? { trouble: 'nuevo' } : { data: cleanProgress(box.data) };
}

/** ¿Ya hay algo que valga la pena guardar en línea? Los ajustes solos no. */
export const hasPlayed = (data) => [...Object.keys(GAME_KEYS), ...Object.keys(STAR_KEYS), 'carioca.logros', 'carioca.historial'].some((key) => isMap(data[key]) ? Object.keys(data[key]).length > 0 : !!data[key]?.length) || readPlays(data[PLAYS]).games > 0 || readSolo(data[SOLO]).won > 0 || !!data[SOLO_GAME] || !!data[SOLO_DAY];

/**
 * Cómo va alguien, en pocas palabras: { name, avatar, stars, lines, games, since, time, timed, played }. name es '' si no se ha puesto uno; los cinco últimos son los de plays.js.
 * Lo ven los demás. El solitario del día es de cada persona: si lo resuelve, aquí no se dice.
 */
export function describeProgress(data) {
  const stars = Object.fromEntries(Object.entries(STAR_KEYS).filter(([, id]) => !byDuel(id)).map(([key, id]) => [id, cleanStars(data[key], id)]));
  const duel = Object.keys(STAR_KEYS).find((key) => byDuel(STAR_KEYS[key])), feats = cleanFeats(data['carioca.logros'], cleanReach(data[duel]));
  const tour = Object.keys(GAME_KEYS).find((key) => SCORING[GAME_KEYS[key]].league), now = ongoing(openSave(GAME_KEYS[tour], data[tour]));
  const { days } = cleanSolo(data[SOLO]), facts = { stars, feats, deeds: data[DEEDS], plays: data[PLAYS], days: bestRun(days) }, medals = listChallenges(readFacts(facts), fillClaims(cleanClaims(data[CLAIMS]), facts).ganadas);
  const { name } = data['carioca.ajustes'] ?? {}, solo = readSolo(data[SOLO]).won - countDays(days);
  return {
    name: typeof name === 'string' && name !== 'Tú' ? name.trim().slice(0, 20) : '',
    avatar: getAvatar(data['carioca.ajustes']?.avatar).id,
    stars: totalStars(stars, feats) + medalStars(medals) + countSolo(data[SOLO]),
    lines: [now ? `Tour: fecha ${now.date}, ${now.city}${now.date > 1 ? `, va ${now.place}º` : ''}` : 'Sin tour en curso', `Torneo: ${countFeats(feats)} de ${TOTAL_FEATS} logros`, ...(solo > 0 ? [`Solitario: ${solo} ${solo === 1 ? 'ganado' : 'ganados'}`] : [])],
    ...readPlays(data[PLAYS]),
  };
}

// ¿Se puede seguir lo que quedó a medias? Lo guardado puede venir dañado, incompleto o de otra versión. No conoce la pantalla.
import { LEVELS } from '../ai/levels.js';
import { createDeck } from '../engine/cards.js';
import { GROUP_NAMES, getRound } from '../engine/rules.js';
import { getCharacter } from '../people/characters.js';
import { isCount, isMap, texts } from './check.js';
import { openSave } from './saves.js';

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
export function cleanGame(mode, data) {
  if (!isMap(data) || !openSave(mode, data)) return undefined;
  const { league: l } = data;
  if (l && !((l.heard === undefined || texts(l.heard)) && (l.before === undefined || isMap(l.before)) && (l.tours === undefined || isCount(l.tours)))) return undefined;
  if ([l, data.tournament].some((x) => x && x.was !== undefined && !isCount(x.was))) return undefined;
  if (data.state !== undefined && !isSound(data.state)) {
    if (!l && !data.tournament) return undefined;
    const { state, ui, ...rest } = data; // la fecha o el duelo parten de nuevo
    return rest;
  }
  return data.ui === undefined || isTable(data.ui) ? data : { ...data, ui: undefined };
}

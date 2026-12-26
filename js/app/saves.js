// Lo que queda a medias en cada modo: leerlo y decir en qué va. No conoce la pantalla.
import { Game } from '../engine/game.js';
import { byDuel, byLeague, TALLIES, tallyOf } from '../engine/scoring.js';
import { LEVELS } from '../ai/levels.js';
import { readSaved as readTournament, describe as describeTournament } from './tournament-save.js';
import { readSaved as readLeague, describe as describeLeague, ongoing } from './league-save.js';

/** Lo guardado de un modo: { game, ui }, y también tournament o league. En el tour puede ser una copa invertida de antes de la 1.52: { game, ui }. null si no hay o no se puede leer. */
export function openSave(scoring, data) {
  if (byDuel(scoring)) return readTournament(data);
  if (byLeague(scoring) && data?.league) return readLeague(data);
  try { return data && { game: Game.restore(data.state), ui: data.ui }; } catch { return null; }
}

/** El nivel de algo guardado. */
export const levelOf = ({ league, tournament, game }) => {
  const level = (league ?? tournament)?.level ?? game.state.players.find((p) => p.cpu)?.level;
  return Object.hasOwn(LEVELS, level) ? level : 'normal';
};

/** Lo que se dice de algo guardado: { label, faces }, y lines si conviene en dos líneas. null si es un tour que ya terminó. */
export function summary(saved) {
  const level = LEVELS[levelOf(saved)].name;
  if (saved.league) {
    const now = ongoing(saved);
    const lines = [`${level} · ${TALLIES[tallyOf(saved.league)].name}`, `Fecha\u00a0${now?.date}, ${now?.city}`];
    return now && { label: lines.join(' · '), lines, faces: describeLeague(saved).rivals };
  }
  if (saved.tournament) {
    const { where, rival } = describeTournament(saved);
    return { label: `${level} · ${where}`, faces: [rival] };
  }
  const { roundIndex, rounds, players } = saved.game.state;
  return { label: `${level} · Ronda ${roundIndex + 1} de ${rounds.length}`, faces: players.filter((p) => p.cpu) };
}

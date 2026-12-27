// Lo que queda a medias en cada modo: leerlo y decir en qué va. No conoce la pantalla.
import { Game } from '../engine/game.js';
import { byDuel, byLeague, TALLIES, tallyOf, tourTally } from '../engine/scoring.js';
import { LEVELS } from '../ai/levels.js';
import { readSaved as readTournament, describe as describeTournament } from '../modes/torneo/save.js';
import { readSaved as readLeague, describe as describeLeague, ongoing } from '../modes/tour/save.js';
import { inPairs } from './setups.js';

/**
 * Lo guardado de un modo: { game, ui }, y también tournament, league o pairs. null si no hay o no se puede leer.
 * Hay partidas de antes que siguen en su lugar y se terminan como se empezaron: en el tour, una copa invertida (hasta la 1.52), sin league;
 * en Parejas, una Copa de cada uno por su cuenta (hasta la 1.71), sin pairs.
 */
export function openSave(scoring, data) {
  if (byDuel(scoring)) return readTournament(data);
  if (byLeague(scoring) && data?.league) return readLeague(data);
  try {
    if (!data) return null;
    const game = Game.restore(data.state);
    return { game, ui: data.ui, ...(inPairs(scoring) && data.pairs === true && game.state.players.length === 4 && { pairs: true }) };
  } catch { return null; }
}

/** Con qué nivel y puntaje se juega algo guardado. */
export const setupIn = ({ league, tournament, game }) => {
  const level = (league ?? tournament)?.level ?? game.state.players.find((p) => p.cpu)?.level;
  return { level: Object.hasOwn(LEVELS, level) ? level : 'normal', ...(!tournament && { tally: league ? tourTally(league) : tallyOf(game.state) }) };
};

/** Lo que se dice de algo guardado: { label, faces }, y lines si conviene en dos líneas. null si es un tour que ya terminó. */
export function summary(saved) {
  const { level, tally } = setupIn(saved), name = LEVELS[level].name;
  if (saved.tournament) {
    const { where, rival } = describeTournament(saved);
    return { label: `${name} · ${where}`, faces: [rival] };
  }
  const told = (how, where, faces) => ({ label: [how, where].join(' · '), lines: [how, where], faces });
  if (saved.league) {
    const now = ongoing(saved);
    return now && told(`${name} · ${TALLIES[tally].name}`, `Fecha\u00a0${now.date}, ${now.city}`, describeLeague(saved).rivals);
  }
  const { scoring, roundIndex, rounds, players } = saved.game.state, alone = inPairs(scoring) && !saved.pairs;
  return told(`${name} · ${TALLIES[tally].name}${alone ? ' de antes' : ''}`, `Ronda ${roundIndex + 1} de ${rounds.length}`, players.filter((p) => p.cpu));
}

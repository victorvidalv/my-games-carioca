// El torneo entre una visita y otra: leer el guardado y decir en qué va. No conoce la pantalla.
import { Game } from '../../engine/game.js';
import { STAGES } from '../../engine/rules.js';
import { byDuel, duelWins } from '../../engine/scoring.js';
import { isOver, myDuel, restoreTournament, stageOf } from '../../engine/tournament.js';
import { LEVELS } from '../../ai/levels.js';
import { getCharacter, nameRivals, rosterOf } from '../../app/characters.js';
import { versus } from '../../ui/points.js';

export const MODE = 'eliminatoria';

/** Lo guardado: { tournament, game, ui }, con game en null si se quedó en el cuadro. null si no hay nada que seguir. */
export function readSaved(data) {
  const tournament = restoreTournament(data?.tournament, rosterOf(MODE), Object.keys(LEVELS));
  if (!tournament || isOver(tournament)) return null;
  const { rival } = myDuel(tournament);
  let game = null;
  try { if (byDuel(data.state?.scoring) && data.state.players[1].character === rival) { game = Game.restore(data.state); nameRivals(game.state); } } catch { /* el duelo parte de nuevo */ }
  return { tournament, game, ui: game ? data.ui : undefined };
}

/** En qué quedó, para el inicio: { where: 'Semifinal, 1–0', at: 'la semifinal', rival, level }. */
export function describe({ tournament, game }) {
  const f = stageOf(tournament), { rival } = myDuel(tournament), wins = game ? duelWins(game.state.scores) : [0, 0];
  return { where: `${STAGES[f].name}${wins[0] + wins[1] ? `, ${versus(...wins)}` : ''}`, at: STAGES[f].at, score: wins[0] + wins[1] ? versus(...wins) : null, rival: { name: getCharacter(rival, MODE).name, character: rival }, level: LEVELS[tournament.level].name };
}

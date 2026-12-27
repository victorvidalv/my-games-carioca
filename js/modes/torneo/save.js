// El torneo entre una visita y otra: leer el guardado y decir en qué va. No conoce la pantalla.
import { TOURNAMENT } from '../../engine/names.js';
import { Game } from '../../engine/game.js';
import { STAGES } from '../../engine/rules.js';
import { byDuel, tournamentTally, duelWins, tallyOf } from '../../engine/scoring.js';
import { isOver, myDuel, restoreTournament, stageOf } from '../../engine/tournament.js';
import { LEVELS } from '../../ai/levels.js';
import { getCharacter, nameRivals, rosterOf } from '../../people/characters.js';
import { versus } from '../../ui/points.js';
import { isClassic } from './words.js';

export const MODE = TOURNAMENT;

/** Lo guardado: { tournament, game, ui }, con game en null si se quedó en el cuadro. null si no hay nada que seguir. */
export function readSaved(data) {
  const tournament = restoreTournament(data?.tournament, rosterOf(MODE), Object.keys(LEVELS));
  if (!tournament || isOver(tournament)) return null;
  const { rival } = myDuel(tournament);
  let game = null;
  try { if (byDuel(data.state?.scoring) && data.state.players[1].character === rival && tallyOf(data.state) === tournamentTally(tournament)) { game = Game.restore(data.state); nameRivals(game.state); } } catch { /* el duelo parte de nuevo */ }
  return { tournament, game, ui: game ? data.ui : undefined };
}

/** En qué quedó, para el inicio: { where: 'Semifinal, 1–0' o, en Clásica, 'Semifinal, 12–40 pts', at: 'la semifinal', rival, level }. */
export function describe({ tournament, game }) {
  const f = stageOf(tournament), { rival } = myDuel(tournament), played = game?.state.scores ?? [], wins = duelWins(played);
  const score = isClassic(tournament) ? played.length > 0 && `${versus(...game.totals)} pts` : wins[0] + wins[1] > 0 && versus(...wins);
  return { where: `${STAGES[f].name}${score ? `, ${score}` : ''}`, at: STAGES[f].at, score: score || null, rival: { name: getCharacter(rival, MODE).name, character: rival }, level: LEVELS[tournament.level].name };
}

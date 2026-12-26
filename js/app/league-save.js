// La liga entre una visita y otra: empezar una, leer la guardada y decir en qué va. No conoce la pantalla.
import { Game } from '../engine/game.js';
import { byLeague } from '../engine/scoring.js';
import { DATES, ME, createLeague, dateOf, isOver, restoreLeague, rivalsOf, standings } from '../engine/league.js';
import { LEVELS } from '../ai/levels.js';
import { meetings } from '../talk/coach.js';
import { getCharacter, nameRivals, rosterOf } from './characters.js';

export const MODE = 'invertido';

/** Una liga nueva. last: la anterior, si la hubo: quien la ganó parte de favorito, y se recuerda cómo le fue a la persona con cada rival (before). */
export const newLeague = (level, last, seed) => ({ ...createLeague({ ids: rosterOf(MODE), level, seed, champion: last && isOver(last) ? standings(last)[0].id : null }), before: last ? meetings(last) : {} });

/** Lo guardado: { league, game, ui }, con game en null si se quedó entre dos fechas. La liga terminada también se guarda, para volver a ver su tabla. null si no hay. */
export function readSaved(data) {
  const league = restoreLeague(data?.league, rosterOf(MODE), Object.keys(LEVELS));
  if (!league) return null;
  let game = null;
  try {
    const rivals = isOver(league) ? null : rivalsOf(league).join();
    if (byLeague(data.state?.scoring) && data.state.players.slice(1).map((p) => p.character).join() === rivals) { game = Game.restore(data.state); nameRivals(game.state); }
  } catch { /* la fecha parte de nuevo */ }
  return { league, game, ui: game ? data.ui : undefined };
}

/** En qué va, para el inicio: { where: 'Fecha 5 de 15', round, place, points, played, over, rivals, level }. */
export function describe({ league, game }) {
  const over = isOver(league), mine = standings(league).find((r) => r.id === ME), n = dateOf(league);
  return {
    where: over ? 'Liga terminada' : `Fecha ${n + 1} de ${DATES}`, round: game ? game.state.roundIndex + 1 : null, place: mine.place, points: mine.points, played: n, over,
    rivals: over ? [] : rivalsOf(league).map((id) => ({ name: getCharacter(id, MODE).name, character: id })), level: LEVELS[league.level].name,
  };
}

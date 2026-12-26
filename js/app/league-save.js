// El tour entre una visita y otra: empezar uno, leer el guardado y decir en qué va. No conoce la pantalla.
import { Game } from '../engine/game.js';
import { byLeague } from '../engine/scoring.js';
import { DATES, ME, createLeague, dateOf, isOver, restoreLeague, rivalsOf, standings } from '../engine/league.js';
import { LEVELS } from '../ai/levels.js';
import { CITIES } from '../talk/cities.js';
import { meetings } from '../talk/coach.js';
import { getCharacter, nameRivals, rosterOf } from './characters.js';

export const MODE = 'invertido';

/** Un tour nuevo. last: el anterior, si lo hubo: quien lo ganó parte de favorito, y se recuerda cómo le fue a la persona con cada rival (before). */
export const newLeague = (level, last, seed) => ({ ...createLeague({ ids: rosterOf(MODE), level, seed, champion: last && isOver(last) ? standings(last)[0].id : null }), before: last ? meetings(last) : {} });

/** Lo guardado: { league, game, ui, step }, con game en null si se quedó entre dos fechas; step dice en qué pantalla (LeagueRun.start). El tour terminado también se guarda, para volver a ver su tabla. null si no hay. */
export function readSaved(data) {
  const league = restoreLeague(data?.league, rosterOf(MODE), Object.keys(LEVELS));
  if (!league) return null;
  let game = null;
  try {
    const rivals = isOver(league) ? null : rivalsOf(league).join();
    if (byLeague(data.state?.scoring) && data.state.players.slice(1).map((p) => p.character).join() === rivals) { game = Game.restore(data.state); nameRivals(game.state); }
  } catch { /* la fecha parte de nuevo */ }
  return { league, game, ui: game ? data.ui : undefined, step: game ? undefined : data.step };
}

/** En qué va, para el inicio: { where: 'Fecha 5 de 15', round, place, points, played, over, rivals, level }. */
export function describe({ league, game, step }) {
  const over = isOver(league) && step !== 'review', mine = standings(league).find((r) => r.id === ME), n = dateOf(league), late = step === 'review'; // terminó la partida y falta ver los resultados
  return {
    where: over ? 'Tour terminado' : late ? `Resultados de la fecha ${n}` : `Fecha ${n + 1} de ${DATES}, ${CITIES[n].name}`, round: game ? game.state.roundIndex + 1 : null, place: mine.place, points: mine.points, played: n, over,
    rivals: over ? [] : rivalsOf(league, late ? n - 1 : n).map((id) => ({ name: getCharacter(id, MODE).name, character: id })), level: LEVELS[league.level].name,
  };
}

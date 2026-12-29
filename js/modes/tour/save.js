// El tour entre una visita y otra: empezar uno, leer el guardado y decir en qué va. No conoce la pantalla.
import { TOUR } from '../../engine/names.js';
import { Game } from '../../engine/game.js';
import { byLeague } from '../../engine/scoring.js';
import { DATES, ME, createLeague, dateOf, idOf, isOver, restoreLeague, rivalsOf, standings, tablesOf } from '../../engine/league.js';
import { LEVELS } from '../../ai/levels.js';
import { heard, meetings } from '../../tessa/coach.js';
import { dearOf, isPast, pastOf, routesOf } from '../../tessa/memories.js';
import { homeRoute, isRoute, newRoute, stopsOf } from '../../tessa/routes.js';
import { nextStory, storyOf } from '../../tessa/stories/index.js';
import { getCharacter, nameRivals, rosterOf } from '../../people/characters.js';
import { poolOf } from '../../rewards/guests.js';

export const MODE = TOUR;

/** Con quién habla Tessa y de quiénes (tessa/coach.js). */
export const known = (name) => ({ name, nameOf: (id) => getCharacter(id, MODE).name, playsOf: (id) => getCharacter(id, MODE).plays });

/**
 * Un tour nuevo, con su nivel y su puntaje. last: el anterior, si lo hubo: quien lo ganó parte de favorito, y se recuerda cómo le fue a la persona con cada rival (before),
 * cuántos ha terminado (tours) y qué frases ya oyó (heard), para no repetírselas. pool: quiénes pueden tocar (rewards/guests.js).
 * El primero va por la ruta de siempre. Desde que hay uno terminado, cada tour trae su ruta (route), una historia que Tessa todavía no cuenta (story) y lo que ella recuerda de los anteriores (past), que sale del álbum (tessa/album.js).
 */
export function newLeague({ level, tally }, last, seed, name = '', pool = poolOf(MODE), album = []) {
  const over = last && isOver(last), league = createLeague({ ...pool, level, tally, seed, champion: over ? standings(last)[0].id : null });
  const tours = (last?.tours ?? 0) + (over ? 1 : 0), again = { ...league, before: last ? meetings(last) : {}, tours, heard: last ? heard(last, known(name)) : [] };
  if (!tours) return again;
  const story = nextStory(album.filter((t) => t.dates.length === DATES).map((t) => t.story)), route = storyOf({ story })?.home ? homeRoute(dearOf(album), seed) : newRoute(routesOf(album), seed);
  return { ...again, route, story, past: pastOf(album, route) };
}

/** Una ruta que ya no se puede seguir se deja, y el tour sigue por la de siempre. */
const onRoute = ({ route, story, past, ...l }) => (isRoute(route) && isPast(past) ? { ...l, route, story, past } : l);

/** Lo guardado: { league, game, ui, step }, con game en null si se quedó entre dos fechas; step dice en qué pantalla (LeagueRun.start). El tour terminado también se guarda, para volver a ver su tabla. null si no hay. */
export function readSaved(data) {
  const saved = restoreLeague(data?.league, rosterOf(MODE), Object.keys(LEVELS));
  if (!saved) return null;
  const league = onRoute(saved);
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
    where: over ? 'Tour terminado' : late ? `Resultados de la fecha ${n}` : `Fecha ${n + 1} de ${DATES}, ${stopsOf(league)[n].name}`, round: game ? game.state.roundIndex + 1 : null, place: mine.place, points: mine.points, played: n, over,
    rivals: over ? [] : rivalsOf(league, late ? n - 1 : n).map((id) => ({ name: getCharacter(id, MODE).name, character: id })), level: LEVELS[league.level].name,
  };
}

/** El tour en curso, en datos: { level: id del nivel, date: fecha desde 1, city, place, points }, o null si no hay o ya terminó. */
export function ongoing(saved) {
  if (!saved?.league || describe(saved).over) return null;
  const { league, step } = saved, date = Math.min(dateOf(league) + (step === 'review' ? 0 : 1), DATES), mine = standings(league).find((r) => r.id === ME);
  return { level: league.level, date, city: stopsOf(league)[date - 1].name, place: mine.place, points: mine.points };
}

/** El tour en pocos datos, para lo que Tessa recuerda en sus cartas (js/letters): { id: cuál tour es, form: el lugar en cada fecha, cities: sus ciudades, place: el lugar final o null si sigue, rivals y last (engine.js, recallOf) }, o null si no hay. album: el de Tessa. */
export function tripOf(saved, album = []) {
  if (!saved?.league) return null;
  const { league } = saved, { form, place } = standings(league).find((r) => r.id === ME);
  const id = idOf(league), before = album.findLast((t) => t.id !== id), rivals = form.map((p, d) => tablesOf(league, d)[0].find((x) => x.id !== ME && x.place === (p === 1 ? 2 : 1))?.id ?? null);
  return { id, form, rivals, cities: stopsOf(league).map((c) => c.id), place: isOver(league) ? place : null, last: before ? { id: before.id, n: before.dates.length, place: before.place, city: before.dates.at(-1).city } : null };
}

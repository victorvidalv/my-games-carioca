// Los minieventos, para la app: abrirlos, seguirlos y contar cómo terminan. Cada uno vive en su carpeta y no sabe de los demás; para sumar otro se agrega aquí, en events.js, en ui/icons.js y en calendar.js.
//   Table   su mesa (table.js), con lo suyo · create({ me, cast }): la partida · door: { art({ wins }), text, note }: el dibujo, la explicación y, si no es la de siempre, cómo se gana, que se ven antes de jugar
//   Run     en vez de Table, si es un torneo de varios duelos (el del domingo): su recorrido; ahí create({ ids }) arma el cuadro
import { STAGES } from '../engine/rules.js';
import { outcomeOf } from '../engine/scoring.js';
import { championOf, isOver, ME, reachOf, stageOf } from '../engine/tournament.js';
import { resumeGame } from '../modes/game.js';
import { poolOf } from '../rewards/guests.js';
import { KEPT } from './calendar.js';
import { pickCast } from './cast.js';
import { modeOf } from './events.js';
import { gran } from './gran/index.js';
import { ruleta } from './ruleta/index.js';
import { trios } from './trios/index.js';
import { closedWords, leaveEvent } from './ui/leave.js';
import { introOf } from './voice.js';

const MINIS = { gran, ruleta, trios };

/** Lo que muestra la puerta: { art, text, note, foes: quiénes tocan hoy, si son siempre los mismos, lead: cómo lo presenta Luisa, past: lo que ha ganado ahí }. */
export function doorOf(events, past, id, trophies) {
  const { Run, door: { art, text, note } } = MINIS[id], foes = events.cast(id, (last) => (Run ? [] : pickCast(trophies, last)));
  return { art: art({ wins: past.wins(id) }), text, note, foes, lead: introOf(id, events.row(id).day), past: past.lines(id) };
}

/** Salir de la mesa. Si el evento ya cerró, se pregunta antes; lo que quedaba a medias lo acaba el inicio (closeEvent). */
const leaving = ({ desk, events }, id) => ({
  mayExit: () => !events.late(id) || leaveEvent(id),
  onExit: (saved) => desk.exit(saved && !events.late(id) && KEPT),
});
/** La revancha. Si dieron las 23:00 con el final a la vista, ya no hay. */
async function rematch(app, id) {
  const { desk, events } = app;
  if (!events.more(id)) return desk.exit(closedWords(id));
  await desk.clear();
  events.again(id);
  deal(app, id);
}
/** desk: lo que la app le presta (js/app/app.js), con su propio lugar para guardar. past: su historia (history.js). No da estrellas ni entra a comparar marcas: no se juega lo mismo que en una partida entera. Sí cuenta como una partida más. */
function open(app, id, game, ui) {
  const { desk, events, past } = app, { day } = events.row(id);
  desk.show(new MINIS[id].Table(desk.root, game, {
    ui, again: events.isAgain(id), more: () => events.more(id),
    onSave: (data) => desk.save(data && { ...data, event: day }),
    onFinish: () => {
      const again = events.isAgain(id), won = outcomeOf(game.ranking, 0).how === 'win';
      desk.ended(game.state, game.ranking);
      events.ended(id);
      return { said: past.add(id, { day, again, won, points: game.totals[0] }), stars: [] };
    },
    ...leaving(app, id),
    onRematch: () => rematch(app, id),
  }));
}
/** Cuántos duelos le faltaron. */
const missing = (t) => STAGES.length + 1 - reachOf(t);
/** Un torneo que llega hasta donde iba, porque el evento cerró. Devuelve qué decir de su historia, o null. */
function stopRun({ events, past }, id, t) {
  const said = stageOf(t) > 0 && events.owns(id) ? past.add(id, { day: events.row(id).day, again: events.isAgain(id), won: false, points: missing(t) }) : null;
  events.close(id);
  return said;
}
/** Lo mismo para un torneo de varios duelos: { tournament, game, ui }, con game si uno quedó a medias. Cada duelo cuenta como una partida, y la historia anota el torneo. */
function openRun(app, id, { tournament, game = null, ui }) {
  const { desk, events, past } = app, { mayExit, onExit } = leaving(app, id), { day } = events.row(id), none = () => null, me = desk.me();
  if (game) Object.assign(game.state.players[0], me);
  desk.show(new MINIS[id].Run(desk.root, tournament, me, {
    rematch: events.isAgain(id), more: () => events.more(id), late: () => events.late(id), mayExit,
    save: (data) => desk.save(data && { ...data, event: day }),
    duel: (duel) => desk.ended(duel.state, duel.ranking),
    over: (t) => {
      const again = events.isAgain(id);
      events.ended(id);
      return past.add(id, { day, again, won: championOf(t) === ME, points: missing(t) });
    },
    stop: (t) => stopRun(app, id, t),
    celebrate: desk.celebrate,
    exit: onExit,
    again: () => rematch(app, id),
    // Lo que es sólo del modo Torneo: sus logros, sus presentaciones y Tessa.
    reach: () => [], stake: () => [], meet: none, debut: none, tessa: none, farewell: none,
  }), game, ui);
}
/** Una partida nueva con los de hoy: la revancha es con los mismos. En un torneo se sortean de nuevo, entre los que ya se presentaron. */
function deal(app, id) {
  const { Run, create } = MINIS[id];
  if (!Run) return open(app, id, create({ me: app.desk.me(), cast: app.events.row(id).cast }));
  const { ids, debuts } = poolOf(modeOf(id), app.desk.trophies.guests);
  openRun(app, id, { tournament: create({ ids: ids.filter((x) => !debuts.includes(x)) }) });
}
export function beginEvent(app, id) { app.events.begin(id); deal(app, id); }
export function resumeEvent(app, id, saved) {
  if (!MINIS[id].Run) return resumeGame(app.desk, saved, () => open(app, id, saved.game, saved.ui));
  if (saved.tournament) return openRun(app, id, saved);
  app.desk.save(null); // no se pudo leer
  app.desk.exit();
}
/** Lo que quedó a medias de un evento que ya cerró: se acaba, sin perder lo ganado. De un torneo queda hasta dónde se llegó. saved: lo guardado, o null si no se pudo leer. Devuelve qué contar en el inicio. */
export function closeEvent(app, id, saved) {
  const t = MINIS[id].Run && saved?.tournament, going = t && !isOver(t), reached = going && stageOf(t) > 0;
  if (going) stopRun(app, id, t); else app.events.close(id);
  app.desk.leave();
  return closedWords(id, reached ? `Llegaste a ${STAGES[stageOf(t)].at}` : '');
}

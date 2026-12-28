// Los minieventos, para la app: abrirlos, seguirlos y contar cómo terminan. Cada uno vive en su carpeta y no sabe de los demás; para sumar otro se agrega aquí, en events.js, en ui/icons.js y en calendar.js.
//   Table   su mesa (table.js), con lo suyo · create({ me, cast }): la partida · door: { art(), text }: el dibujo y la explicación que se ven antes de jugar
import { outcomeOf } from '../engine/scoring.js';
import { resumeGame } from '../modes/game.js';
import { pickCast } from './cast.js';
import { ruleta } from './ruleta/index.js';
import { trios } from './trios/index.js';
import { introOf } from './voice.js';

const MINIS = { ruleta, trios };

/** Lo que muestra la puerta: { art, text, foes: quiénes tocan hoy, lead: cómo lo presenta Luisa, past: lo que ha ganado ahí }. */
export function doorOf(events, past, id, trophies) {
  const foes = events.cast(id, (last) => pickCast(trophies, last)), { art, text } = MINIS[id].door;
  return { art: art(), text, foes, lead: introOf(id, events.row(id).day), past: past.lines(id) };
}

/** desk: lo que la app le presta (js/app/app.js), con su propio lugar para guardar. past: su historia (history.js). No da estrellas ni entra a comparar marcas: no se juega lo mismo que en una partida entera. Sí cuenta como una partida más. */
function open({ desk, events, past }, id, game, ui) {
  const { day } = events.row(id);
  desk.show(new MINIS[id].Table(desk.root, game, {
    ui, again: events.isAgain(id), more: () => events.more(id),
    onSave: (data) => desk.save(data && { ...data, event: day }),
    onFinish: () => {
      const again = events.isAgain(id), won = outcomeOf(game.ranking, 0).how === 'win';
      desk.ended(game.state, game.ranking);
      events.ended(id);
      return { said: past.add(id, { day, again, won, points: game.totals[0] }), stars: [] };
    },
    onExit: (saved) => desk.exit(saved && 'Partida guardada'),
    onRematch: async () => { await desk.clear(); events.again(id); deal({ desk, events, past }, id); },
  }));
}
/** Una partida nueva con los de hoy: la revancha es con los mismos. */
const deal = (app, id) => open(app, id, MINIS[id].create({ me: app.desk.me(), cast: app.events.row(id).cast }));
export function beginEvent(app, id) { app.events.begin(id); deal(app, id); }
export const resumeEvent = (app, id, saved) => resumeGame(app.desk, saved, () => open(app, id, saved.game, saved.ui));

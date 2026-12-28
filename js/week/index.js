// Los minieventos, para la app: abrirlos, seguirlos y contar cómo terminan. Cada uno vive en su carpeta y no sabe de los demás; para sumar otro se agrega aquí, en events.js y en calendar.js.
//   Table     su mesa: la de siempre (js/table/table.js), con lo suyo · pick(ganado, antes): quiénes tocan · create({ me, cast, level, day }): la partida · door({ cast, day }): lo que se muestra antes de jugar
import { resumeGame } from '../modes/game.js';
import { remontada } from './remontada/index.js';
import { ruleta } from './ruleta/index.js';

const MINIS = { ruleta, remontada };

export const castOf = (events, id, trophies) => events.cast(id, (last) => MINIS[id].pick(trophies, last));
export const doorOf = (events, id) => MINIS[id].door(events.row(id));

/** desk: lo que la app le presta (js/app/app.js), con su propio lugar para guardar. No da estrellas ni entra a comparar marcas: no se juega lo mismo que en una partida entera. Sí cuenta como una partida más. */
function open(desk, events, id, game, ui) {
  const { day } = events.row(id);
  desk.show(new MINIS[id].Table(desk.root, game, {
    ui,
    onSave: (data) => desk.save(data && { ...data, event: day }),
    onFinish: () => { events.ended(id); return { said: desk.ended(game.state, game.ranking), stars: [] }; },
    onExit: (saved) => desk.exit(saved && 'Partida guardada'),
  }));
}
export function beginEvent(desk, events, id) {
  const { cast, day } = events.row(id);
  events.begin(id);
  open(desk, events, id, MINIS[id].create({ me: desk.me(), cast, level: desk.settings.level, day }));
}
export const resumeEvent = (desk, events, id, saved) => resumeGame(desk, saved, () => open(desk, events, id, saved.game, saved.ui));

// Salir de una mesa en línea no es lo mismo que guardarla: los demás siguen jugando.
import { h } from '../../../ui/dom.js';

/** Devuelve 'pause' (sale un rato), 'leave' (la deja) o null (sigue jugando). */
export function askExit(room) {
  return new Promise((resolve) => {
    const others = room.seats.filter((x, i) => i && x && !x.left && x.here).length;
    let choice = null;
    const option = (cls, what, title, about) => h(`button.${cls}`, { type: 'button', on: { click: () => { choice = what; dlg.close(); } } }, h('strong', {}, title), h('small', {}, about));
    const dlg = h('dialog.dlg-options.leave', { 'aria-label': 'Salir de la mesa' }, h('h2', {}, '¿Salir de la mesa?'),
      h('div.ways', {},
        option('way', 'pause', 'Salir un rato', others ? 'La CPU juega por ti hasta que vuelvas' : 'La partida queda en pausa y la retomas cuando quieras'),
        option('way', 'leave', 'Dejar la partida', others ? 'La CPU termina por ti y los demás siguen' : 'No queda nadie más: la partida se termina')),
      h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, 'Seguir jugando'));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { dlg.remove(); resolve(choice); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

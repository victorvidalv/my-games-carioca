// Elegir quién hace de CPU: todos los personajes de la calle a la vista.
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { STYLES } from '../../../ai/styles.js';
import { getCharacter, portrait } from '../../../app/characters.js';
import { MODE, RIVALS } from '../cast.js';

/** now: quien está en ese puesto. taken: la otra CPU de la mesa, que no se puede repetir. Devuelve el elegido, o null si se cierra sin elegir. */
export function askRival(now, taken = null) {
  return new Promise((resolve) => {
    let choice = null;
    const dlg = h('dialog.rivals.street', { 'aria-label': 'Elige un rival' },
      h('header', {}, h('h2', {}, 'Elige un rival'), h('button.btn.round-btn', { type: 'button', 'aria-label': 'Cerrar', on: { click: () => dlg.close() } }, icon('close'))),
      h('div.rival-grid', {}, RIVALS.map((id) => {
        const c = getCharacter(id, MODE);
        return h('button.rival', { type: 'button', style: `--c:${c.color}`, class: id === now ? 'current' : '', disabled: id === taken, on: { click: () => { choice = id; dlg.close(); } } },
          h('img', { src: portrait(id, MODE), alt: '' }), h('strong', {}, c.name), h('small', {}, id === taken ? 'Ya está en la mesa' : STYLES[c.plays].name));
      })));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(choice); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

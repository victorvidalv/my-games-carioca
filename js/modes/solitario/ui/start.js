// Lo que se pregunta al empezar: el modo y la dificultad, con lo último que se eligió ya marcado, y las marcas que se tienen ahí.
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { bars, choice } from '../../../ui/setup-choice.js';
import { LEVELS, MODES } from '../levels.js';
import { keyOf } from '../save.js';
import { clock, moves } from '../words.js';

/** picked: { mode, level }. best: las marcas (save.js). going: lo que hay a medias y se perdería, en palabras, o null. Devuelve lo elegido, o null si se arrepiente. */
export function askStart({ picked: { mode, level }, best, going }) {
  return new Promise((resolve) => {
    const picked = { mode, level }, note = h('p.soli-about', { role: 'status' });
    let started = false;
    const paint = () => { const b = best[keyOf(picked)]; note.replaceChildren(h('span', {}, LEVELS[picked.level].about), h('b', {}, b ? `Tu récord: ${clock(b.time)} y ${moves(b.moves)}` : 'Todavía sin récord aquí')); };
    const start = h('button.btn.big', { type: 'button', autofocus: true, class: going ? 'danger' : 'solid', on: { click: () => { started = true; dlg.close(); } } }, going ? 'Dejarlo y repartir' : 'Repartir');
    const dlg = h('dialog.dlg-options.ask-level.soli-ask', { 'aria-label': 'Nuevo solitario' }, h('h2', {}, 'Nuevo solitario'),
      choice('tallies', 'Modo', mode, Object.entries(MODES).map(([id, m]) => ({ id, body: [icon(m.icon), h('strong', {}, m.name), h('small', {}, m.about)] })), (id) => { picked.mode = id; paint(); }),
      h('h3', {}, 'Dificultad'),
      choice('levels', 'Dificultad', level, Object.entries(LEVELS).map(([id, l]) => ({ id, body: [bars(id), h('strong', {}, l.name)] })), (id) => { picked.level = id; paint(); }), note,
      going && h('p.lose', {}, h('span', {}, 'Se dejará el que tienes a medias: ', h('b', {}, going))),
      h('div.ask-actions', {}, h('button.btn.soft.big', { type: 'button', on: { click: () => dlg.close() } }, 'Cancelar'), start));
    paint();
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { dlg.remove(); resolve(started ? picked : null); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

// Lo único que se pregunta al empezar algo nuevo, igual en todos los modos: el formato y la dificultad. Viene marcado lo último que se eligió en ese modo.
import { h } from './dom.js';
import { formatChoice, levelChoice } from './setup-choice.js';

/**
 * Devuelve { level, tally }, o null si se arrepiente. title: «Nuevo tour». rule: de qué se trata el modo. scoring: cuál es. about: lo que se dice de cada formato, si no es lo de siempre.
 * going: lo que hay a medias y se perdería ({ what: 'el tour que tienes', where: 'Fácil · Fecha 6, El Cairo' }) o null. level y tally: lo que viene marcado.
 */
export function askLevel({ title, rule, about, scoring, going, level, tally }) {
  return new Promise((resolve) => {
    let started = false;
    const picked = { level, tally };
    const start = h('button.btn.big', { type: 'button', autofocus: true, class: going ? 'danger' : 'solid', on: { click: () => { started = true; dlg.close(); } } }, going ? 'Borrar y empezar' : 'Empezar');
    const dlg = h('dialog.dlg-options.ask-level', { 'aria-label': title }, h('h2', {}, title), h('p', {}, rule),
      h('h3', {}, 'Formato'), formatChoice(scoring, tally, (id) => { picked.tally = id; }, { about }),
      h('h3', {}, 'Dificultad'), levelChoice(level, (id) => { picked.level = id; }),
      going && h('p.lose', {}, h('span', {}, `Se perderá ${going.what}: `, h('b', {}, going.where))),
      h('div.ask-actions', {}, h('button.btn.soft.big', { type: 'button', on: { click: () => dlg.close() } }, 'Cancelar'), start));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { dlg.remove(); resolve(started ? picked : null); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

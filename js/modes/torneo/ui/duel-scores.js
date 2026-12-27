// La ventana de puntajes de un duelo, desde la mesa: lo que muestre cada formato y cómo llegar al cuadro.
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';

/** body: el marcador. note: cómo se gana. onBoard abre el cuadro. */
export function duelScores(title, body, note, onBoard) {
  const dlg = h('dialog.dlg-scores.duel-scores', { 'aria-label': `${title}: marcador` }, h('h2', {}, title),
    h('div.dlg-body', {}, body), h('p.note', {}, note),
    h('div.ask-actions', {},
      h('button.btn.solid', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, 'Volver a la mesa'),
      h('button.btn.other', { type: 'button', on: { click: () => { dlg.close(); onBoard(); } } }, icon('bracket'), 'Ver el cuadro')));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

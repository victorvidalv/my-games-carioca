// Ventana de opciones del inicio: título, contenido y «Listo», al centro. Lo que se toca queda elegido al tiro.
import { h } from './dom.js';

/** opener: el botón que la abrió; al cerrar recupera el foco. Devuelve la ventana. */
export function optionDialog(title, opener, ...body) {
  const dlg = h('dialog.dlg-options', { 'aria-label': title }, h('h2', {}, title), body,
    h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, 'Listo'));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { dlg.remove(); opener.focus({ preventScroll: true, focusVisible: false }); });
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
}

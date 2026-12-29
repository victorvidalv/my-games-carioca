// La franja de abajo: qué hace cada botón en este momento. Va encima de todo, también de las ventanas, y no recibe toques.
import { h } from '../ui/dom.js';

const MARK = { Menu: '☰' };
/** El dibujo de un botón: las cuatro letras, con su color en el control de Xbox; los de arriba, como una pastilla. */
export const keycap = (key) => h('kbd', { 'data-key': key }, key === 'cruz' ? h('i') : MARK[key] ?? key);

let bar = null, painted = '';
/** hints: [{ key, label }]; sin etiqueta, el botón se dibuja pegado al que sigue. note: un aviso en vez de los botones. */
export function showBar({ hints = [], note = null }) {
  const key = JSON.stringify([note, hints.map((x) => [x.key, x.label])]);
  if (!bar) {
    bar = h('div.franja', { popover: 'manual', role: 'note', 'aria-label': 'Botones del control' });
    document.body.append(bar);
    painted = '';
  }
  document.body.classList.add('con-franja');
  if (key !== painted) {
    painted = key;
    bar.classList.toggle('aviso', !!note);
    bar.replaceChildren(...(note ? [h('p', {}, note)] : hints.map(({ key: k, label }) => h('span', { class: label ? '' : 'junto' }, keycap(k), label))));
  }
  if (!bar.matches(':popover-open')) bar.showPopover?.();
}
/** Una ventana recién abierta queda encima: la franja vuelve a subir. */
export function raiseBar() { if (bar?.matches(':popover-open')) { bar.hidePopover(); bar.showPopover(); } }
export function hideBar() {
  document.body.classList.remove('con-franja');
  bar?.remove();
  bar = null;
}

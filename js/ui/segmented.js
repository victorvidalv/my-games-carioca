// Selector de una opción entre varias, con una pastilla que se desliza hasta la elegida.
import { h } from './dom.js';

/** options: [{ id, body }]. pick recibe el id elegido. */
export const segmented = (name, label, value, options, pick) => h(`div.segmented.${name}`, { role: 'radiogroup', 'aria-label': label, style: `--n:${options.length}` },
  options.map(({ id, body }) => h('label', {}, h('input', { type: 'radio', name, checked: value === id, on: { change: () => pick(id) } }), h('span', {}, body))));

// Los menús y las ventanas: cualquier pantalla con botones. La cruceta va al más cercano, B vuelve y LB y RB pasan de pestaña.
import { nearest } from '../cerca.js';
import { isSlider, isText, press, pressables, reachables } from '../pantalla.js';

const nameOf = (el) => (el.getAttribute('aria-label') ?? el.textContent).trim();
const BACK = /^(Volver( .+)?|Cerrar|Cancelar|Ahora no|Más tarde|Listo|No|No, espera|Seguir jugando|Ver todas las cartas|¡A jugar!)$/, LEAVE = /^(Salir|Guardar y salir)/;
const TABS = '.scoring, .reward-tabs, .genres', NOW = '[aria-pressed="true"], [aria-selected="true"]';

/** Los botones con que se cambia de pestaña en esa pantalla, si tiene. */
function tabsOf(layer) {
  const row = layer.querySelector(TABS);
  if (!row) return null;
  const all = reachables(row.querySelectorAll('button, input')), now = all.findIndex((el) => el.querySelector('input:checked') || el.matches(NOW));
  return all.length > 1 ? { row, go: (d) => press(all[(now + d + all.length) % all.length]) } : null;
}

export const menus = {
  items: pressables,
  start: (layer, items) => items.find((el) => el.matches('[autofocus]')) ?? items.find((el) => el.matches('.btn.solid')) ?? items.find((el) => el.matches(NOW) || el.querySelector('input:checked')) ?? items[0],
  move(el, items, way) {
    const others = items.filter((x) => x !== el);
    return others[nearest(el.getBoundingClientRect(), others.map((x) => x.getBoundingClientRect()), way)];
  },
  /** Lo que hace cada botón aquí. Lo que no está no hace nada. */
  hints(layer, el, items, { focus, restart }) {
    const out = [], back = items.find((x) => BACK.test(nameOf(x))), leave = items.find((x) => LEAVE.test(nameOf(x))), tabs = tabsOf(layer);
    if (el) out.push({ key: 'A', label: isText(el) ? 'Escribir' : 'Elegir', run: () => press(el), off: isSlider(el) });
    if (back) out.push({ key: 'B', label: /^(No|Cancelar|Cerrar)/.test(nameOf(back)) ? nameOf(back) : 'Volver', run: () => press(back) });
    else if (leave && leave !== el) out.push({ key: 'B', label: 'Salir', run: () => focus(leave) }); // salir de verdad pide la A
    if (tabs) for (const [key, d] of [['LB', -1], ['RB', 1]]) out.push({ key, label: d < 0 ? '' : 'Pestañas', run: () => { const onTabs = tabs.row.contains(el); tabs.go(d); if (onTabs) restart(); } }); // el marco no se queda en la pestaña que se dejó
    return out.filter((x) => !x.off);
  },
};

// El Solitario con el control: la cruceta va de columna en columna y de carta en carta, y A mueve la carta sola, igual que al tocarla.
import { $ } from '../../ui/dom.js';
import { inColumns } from '../cerca.js';
import { press, pressables, reachables } from '../pantalla.js';

const box = (el) => el.getBoundingClientRect();
const onBoard = (el) => el.matches('.scard, .soli-slot');
const inColumn = (el) => /columna/.test(el.getAttribute('aria-label') ?? '');
const stockOf = (layer) => [...layer.querySelectorAll('.scard[aria-label^="Mazo"][tabindex="0"]')][0] ?? $('.soli-slot[data-slot="s"]', layer);
/** Una carta se aprieta con su botón; el lugar vacío del mazo sólo entiende de dedos. */
function tap(el) {
  if (el.matches('.scard')) return press(el);
  const r = box(el), at = { bubbles: true, isPrimary: true, pointerType: 'gamepad', pointerId: -1, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
  for (const type of ['pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(type, at));
}

export const solitario = {
  items(layer) {
    const cards = reachables(layer.querySelectorAll('.scard[tabindex="0"]')), spent = $('.soli-slot[data-slot="s"]', layer);
    return [...(cards.some((x) => x.getAttribute('aria-label').startsWith('Mazo')) || spent.matches('.spent') ? [] : reachables([spent])), ...cards, ...pressables(layer).filter((x) => !onBoard(x))];
  },
  start: (layer, items) => items.find(inColumn) ?? items[0],
  /** La carta se fue o quedó tapada: lo más cercano a donde estaba. */
  lost: (layer, items, from) => items.filter(onBoard).sort((a, b) => far(box(a), from) - far(box(b), from))[0] ?? items[0],
  move(el, items, way) {
    const others = items.filter((x) => x !== el), board = others.filter(onBoard), rest = others.filter((x) => !onBoard(x)), from = box(el);
    const go = (list) => list[inColumns(from, list.map(box), way)], tall = way === 'up' || way === 'down';
    if (!tall && onBoard(el)) return go(board.filter((x) => inColumn(x) === inColumn(el))); // arriba, entre el mazo y las pilas; abajo, entre columnas
    return go(board.length && tall ? board : rest) ?? go(rest); // entre los botones de arriba y los de abajo está la mesa
  },
  hints(layer, el, items, { focus }) {
    const out = [], [undo, hint] = ['.soli-bar > .btn:first-child', '.soli-bar > .btn:last-child'].map((x) => $(x, layer)), exit = $('.soli-top .round-btn', layer);
    if (el) out.push({ key: 'A', label: el.matches('[aria-label^="Mazo"]') ? 'Sacar' : onBoard(el) ? 'Mover' : 'Elegir', run: () => (onBoard(el) ? tap(el) : press(el)) });
    if (el && !onBoard(el)) out.push({ key: 'B', label: 'Las cartas', run: () => focus(solitario.start(layer, items)) });
    else out.push({ key: 'B', label: 'Salir', run: () => focus(exit) });
    out.push({ key: 'LB', label: 'Mazo', run: () => tap(stockOf(layer)) });
    if (undo && !undo.disabled) out.push({ key: 'X', label: 'Deshacer', run: () => press(undo) });
    if (hint && !hint.disabled) out.push({ key: 'LT', label: 'Pista', run: () => press(hint) });
    return out;
  },
};
const far = (a, b) => Math.hypot(a.left - b.left, a.top - b.top);
export const isSolitario = (layer) => layer.id === 'app' && !!$('.soli-board', layer);

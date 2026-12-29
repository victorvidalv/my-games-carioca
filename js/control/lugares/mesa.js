// La mesa de Carioca con el control: filas de arriba abajo (salir, mazo y pozo o bajadas, zona de armado, mano) y un botón para cada jugada.
// Todo se hace apretando lo mismo que aprieta el dedo, así que las reglas y los avisos son los de siempre. Lo que no se puede hacer ahora no aparece.
import { $ } from '../../ui/dom.js';
import { inLine } from '../cerca.js';
import { press, reachables } from '../pantalla.js';

const all = (sel, root) => [...root.querySelectorAll(sel)];
const box = (el) => el.getBoundingClientRect();
const isCard = (el) => !!el?.matches('.card');
/** «7 de corazones», sin lo que se le agrega (si calza, a quién reemplaza). */
const nameOf = (card) => card.getAttribute('aria-label').split(',')[0];

/** En qué va el turno, leído de la mesa. */
function read(table) {
  const mine = !!$('.prompt .step', table), draw = !!$('.piles.drawing', table), picked = all('.builder .card.selected, .rack .card.selected', table);
  return { table, picked, draw, play: mine && !draw, dealing: table.matches('.undealt, .unflipped, .secret'), peeking: table.matches('.peeking') };
}

function rows({ table, picked, draw, play, peeking }) {
  if (peeking) return [all('.to-mine', table)];
  const builder = $('.builder:not([hidden])', table), built = builder ? all('.slot .card', builder) : [];
  return [
    all('.top button:enabled', table),
    draw ? all('.piles .pile', table) : play && picked.length ? all('.meld.fits', table) : [],
    !builder ? [] : picked.length ? all('.slot', builder) : built.length ? [...built, ...all('.pair .btn:last-child:enabled', builder)] : [],
    all('.rack .card', table),
  ].filter((row) => row.length);
}

let lastInHand = 0; // dónde se iba en la mano, para volver ahí

/** Elige esas cartas y ninguna más. */
function pick(table, card) {
  for (const el of read(table).picked) if (el.dataset.card !== card.dataset.card) press($(`[data-card="${el.dataset.card}"]`, table));
  const el = $(`[data-card="${card.dataset.card}"]`, table);
  if (!el.matches('.selected')) press(el);
  return $(`[data-card="${card.dataset.card}"].selected`, table);
}
/** Devuelve a la mano una carta de la zona de armado. Un comodín que se puede cambiar de lugar no se elige solo: se elige junto con otra. */
function giveBack(table, card) {
  const id = card.dataset.card, get = (x) => $(`[data-card="${x}"]`, table);
  if (!pick(table, card)) {
    const mate = all('.card', card.closest('.slot')).find((x) => x.dataset.card !== id);
    if (!mate) return;
    press(get(mate.dataset.card)); press(get(id)); press(get(mate.dataset.card));
  }
  press($('.rack', table));
}

export const mesa = {
  items: ({ firstElementChild: table }) => rows(read(table)).flat(),
  start: (layer, items) => items.filter((x) => x.matches('.rack .card, .to-mine'))[0] ?? items[0],
  /** Lo que estaba marcado ya no está: en la mano, la que quedó en ese lugar; lo demás vuelve a la mano. */
  lost: (layer, items) => { const hand = items.filter((x) => x.matches('.rack .card')); return hand[Math.min(lastInHand, hand.length - 1)] ?? items[0]; },
  seen(el) { if (el.matches('.rack .card')) lastInHand = all('.rack .card', el.closest('.table')).indexOf(el); },

  move(el, items, way, layer) {
    const list = rows(read(layer.firstElementChild)), at = list.findIndex((row) => row.includes(el)), row = list[at];
    if (at < 0) return null;
    if (way === 'left' || way === 'right') {
      const next = row.indexOf(el) + (way === 'left' ? -1 : 1);
      return row[next] ?? (el.matches('.rack .card') ? row.at(next < 0 ? -1 : 0) : null); // la mano da la vuelta
    }
    const to = list[at + (way === 'up' ? -1 : 1)];
    if (!to) return null;
    return to[0].matches('.rack .card') ? to[Math.min(lastInHand, to.length - 1)] : to[inLine(box(el), to.map(box))];
  },

  hints({ firstElementChild: table }, el, items, { focus, want }) {
    const now = read(table), { picked, draw, play, peeking } = now, out = [], add = (key, label, run) => out.push({ key, label, run });
    if (peeking) { const back = $('.to-mine', table); for (const key of ['A', 'B']) add(key, key === 'A' ? 'Mis cartas' : '', () => press(back)); return out; }
    if (now.dealing) { add('A', 'Apurar', () => {}); return out; } // apurar lo hace el toque mismo (signal, en pantalla.js)
    const card = isCard(el) ? el : null, big = $('.actions .big:enabled', table), fresh = () => want('.rack .card.fresh');

    // A: lo que está marcado
    if (card) add('A', card.matches('.selected') ? 'Soltar' : 'Elegir', () => press(card));
    else if (el?.matches('.slot')) add('A', 'Poner aquí', () => press(el));
    else if (el?.matches('.meld')) add('A', 'Agregar', () => press(el));
    else if (el?.matches('.pile')) add('A', 'Robar', () => { press(el); fresh(); });
    else if (el) add('A', 'Elegir', () => press(el));
    // B: atrás
    if (picked.length) add('B', 'Soltar', () => { for (const x of picked) press($(`[data-card="${x.dataset.card}"]`, table)); });
    else if (card?.closest('.slot')) add('B', 'Devolver', () => giveBack(table, card));
    else if (el && !card) add('B', 'Mis cartas', () => focus(mesa.lost(null, items)));

    if (draw) {
      add('LB', 'Mazo', () => { press($('.pile-stock', table)); fresh(); });
      add('RB', 'Pozo', () => { press($('.pile-discard', table)); fresh(); });
    }
    const one = picked.length === 1 ? picked[0] : !picked.length && card?.closest('.rack') ? card : null; // de la zona de armado no se bota sin elegirla: sería fácil botar un comodín sin querer
    if (play && one) add('X', `Botar ${nameOf(one)}`, () => { if (pick(table, one)) { const go = $('.bar-tools > .btn.solid:not([hidden])', table); if (go) press(go); } });
    if (big) add('Y', 'Bajarme', () => press(big));
    else if (play && (picked.length ? $('.meld.fits', table) : one && $('.fits-mark.now', one)))
      add('Y', 'Agregar', () => { if (!picked.length) pick(table, one); const meld = $('.meld.fits', table); if (meld) press(meld); });
    if ($('.builder:not([hidden])', table)) add('LT', 'Sugerir', () => press($('.pair .btn', table)));
    add('RT', 'Ordenar', () => { const [suit, rank] = all('.sorter button', table); mesa.byRank = !mesa.byRank; press(mesa.byRank ? rank : suit); });
    return out;
  },
};
export const isMesa = (layer) => layer.id === 'app' && !!layer.firstElementChild?.matches('.table') && !!reachables([layer.firstElementChild]).length;

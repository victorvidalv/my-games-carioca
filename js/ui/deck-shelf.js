// Los mazos, en la pantalla de premios: arriba el que se mira y abajo todos. Los que faltan también se pueden mirar, y los recién ganados se abren ahí.
import { h } from './dom.js';
import { icon } from './icons.js';
import { picture } from './card-view.js';
import { DECKS, isOpen, openDeck } from '../rewards/decks.js';

// Lo que mejor muestra un mazo: un as, las tres figuras, un número y el comodín
const SAMPLE = [{ rank: 1, suit: 0 }, { rank: 13, suit: 1 }, { rank: 12, suit: 2 }, { rank: 11, suit: 3 }, { rank: 7, suit: 1 }, { rank: 0, suit: -1, joker: true }];

/** Un mazo de un vistazo: su reverso y un rey. */
export const deckPair = (id) => [picture(null, id), picture(SAMPLE[1], id)];

/** total: estrellas de todos los modos. kept: los que ya se ganaron. waiting: los que falta abrir. inUse(): el elegido. onPick(id): se eligió uno. onOpen(id): se tocó uno por abrir. */
export function deckShelf({ total, kept, waiting, inUse, onPick, onOpen }) {
  const show = h('div.deck-show', { 'aria-hidden': 'true' }), title = h('strong'), about = h('span'), state = h('div.deck-state', { 'aria-live': 'polite' });
  const open = (d) => isOpen(d, total, kept), wrapped = (d) => waiting.includes(d.id);
  const labelOf = (d) => (wrapped(d) ? `Mazo ${d.name}, por abrir` : open(d) ? d.name : `${d.name}, se abre con ${d.stars} estrellas`);
  const tiles = DECKS.map((d) => h('button.deck-tile', { type: 'button', class: wrapped(d) ? 'waiting' : open(d) ? '' : 'shut', 'aria-label': labelOf(d), on: { click: () => (wrapped(d) ? onOpen(d.id) : look(d)) } },
    h('span.tile-cards', { 'aria-hidden': 'true' }, wrapped(d) ? icon('gift') : deckPair(d.id)), h('strong', {}, d.name),
    h('small', {}, wrapped(d) ? 'Ábrelo' : open(d) ? '' : [icon('lock'), icon('star'), String(d.stars)])));
  /** Muestra un mazo. Si está abierto, queda elegido al tiro. */
  function look(d) {
    if (open(d) && inUse() !== d.id) onPick(d.id);
    show.replaceChildren(picture(null, d.id), ...SAMPLE.map((c) => picture(c, d.id)));
    title.textContent = d.name;
    about.textContent = d.about;
    state.replaceChildren(...(open(d) ? [h('p.in-use', {}, icon('check'), 'En uso')]
      : [h('p', {}, icon('star'), h('b', {}, String(total)), ` de ${d.stars}`), h('i.deck-bar', { style: `--v:${Math.round(100 * total / d.stars)}%` }),
        h('small', {}, d.stars - total === 1 ? 'Falta 1 estrella' : `Faltan ${d.stars - total} estrellas`)]));
    DECKS.forEach((x, i) => {
      tiles[i].setAttribute('aria-pressed', String(x === d));
      const used = inUse() === x.id;
      tiles[i].classList.toggle('used', used);
      if (open(x) && !wrapped(x)) tiles[i].lastChild.replaceChildren(...(used ? [icon('check'), 'En uso'] : []));
    });
  }
  look(openDeck(inUse(), total, kept));
  return h('div.deck-shelf', {}, h('div.deck-stage', {}, show, h('div.deck-info', {}, h('div', {}, title, about), state)), h('div.deck-tiles', {}, tiles));
}

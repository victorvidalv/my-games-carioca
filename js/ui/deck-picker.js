// Mazo: en el inicio es un botón con el que está en uso. Al tocarlo se ven los cinco; los que faltan también se pueden mirar.
import { h } from './dom.js';
import { icon } from './icons.js';
import { optionDialog } from './option-dialog.js';
import { picture } from './card-view.js';
import { DECKS, isOpen, openDeck } from '../app/decks.js';

// Lo que mejor muestra un mazo: un as, las tres figuras, un número y el comodín
const SAMPLE = [{ rank: 1, suit: 0 }, { rank: 13, suit: 1 }, { rank: 12, suit: 2 }, { rank: 11, suit: 3 }, { rank: 7, suit: 1 }, { rank: 0, suit: -1, joker: true }];

/** Un mazo de un vistazo: su reverso y un rey. */
export const deckPair = (id) => [picture(null, id), picture(SAMPLE[1], id)];

/** total: estrellas de todos los modos. kept: los que ya se abrieron. onPick recibe { deck }. */
export function deckButton(settings, total, kept, onPick) {
  const pair = h('span.pair-cards', { 'aria-hidden': 'true' }), name = h('strong');
  const button = h('button.opener.deck', { type: 'button', on: { click: () => ask() } }, pair, name);
  const paint = () => {
    const deck = openDeck(settings.deck, total, kept);
    pair.replaceChildren(...deckPair(deck.id));
    name.textContent = deck.name;
    button.setAttribute('aria-label', `Mazo: ${deck.name}`);
  };

  function ask() {
    const show = h('div.deck-show', { 'aria-hidden': 'true' }), title = h('strong'), about = h('span'), state = h('div.deck-state', { 'aria-live': 'polite' });
    const tiles = DECKS.map((d) => h('button.deck-tile', { type: 'button', class: isOpen(d, total, kept) ? '' : 'shut', 'aria-label': isOpen(d, total, kept) ? d.name : `${d.name}, se abre con ${d.stars} estrellas`, on: { click: () => look(d) } },
      h('span.tile-cards', { 'aria-hidden': 'true' }, deckPair(d.id)), h('strong', {}, d.name),
      h('small', {}, isOpen(d, total, kept) ? '' : [icon('lock'), icon('star'), String(d.stars)])));
    /** Muestra un mazo. Si está abierto, queda elegido al tiro. */
    function look(d) {
      const open = isOpen(d, total, kept);
      if (open && settings.deck !== d.id) { onPick({ deck: d.id }); paint(); }
      show.replaceChildren(picture(null, d.id), ...SAMPLE.map((c) => picture(c, d.id)));
      title.textContent = d.name;
      about.textContent = d.about;
      state.replaceChildren(...(open ? [h('p.in-use', {}, icon('check'), 'En uso')]
        : [h('p', {}, icon('star'), h('b', {}, String(total)), ` de ${d.stars}`), h('i.deck-bar', { style: `--v:${Math.round(100 * total / d.stars)}%` }),
          h('small', {}, d.stars - total === 1 ? 'Falta 1 estrella' : `Faltan ${d.stars - total} estrellas`)]));
      DECKS.forEach((x, i) => {
        tiles[i].setAttribute('aria-pressed', String(x === d));
        const inUse = settings.deck === x.id;
        tiles[i].classList.toggle('used', inUse);
        if (isOpen(x, total, kept)) tiles[i].lastChild.replaceChildren(...(inUse ? [icon('check'), 'En uso'] : []));
      });
    }
    optionDialog('Mazo', button,
      h('div.deck-stage', {}, show, h('div.deck-info', {}, h('div', {}, title, about), state)),
      h('div.deck-tiles', {}, tiles),
      h('p.deck-total', {}, icon('star'), h('span', {}, h('b', {}, String(total)), total === 1 ? ' estrella sumando todos los modos' : ' estrellas sumando todos los modos'))).classList.add('decks');
    look(openDeck(settings.deck, total, kept));
  }
  paint();
  return button;
}

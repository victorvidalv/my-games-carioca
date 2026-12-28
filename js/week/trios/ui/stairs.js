// La escalera del torneo: tres peldaños, con dos, tres y cuatro tríos. En los que ya se jugaron, de pie, quien cerró; en el de ahora, sus cartas a la vista; en los que faltan, boca abajo.
import { h } from '../../../ui/dom.js';
import { avatar, picture } from '../../../ui/card-view.js';
import { icon } from '../../../ui/icons.js';
import { STEPS } from '../rules.js';

const RANKS = [7, 12, 3, 10], SUITS = [0, 1, 2], BACK = null;
const fan = (rank) => h('span.step-trio', {}, SUITS.map((suit) => picture(rank === BACK ? null : { rank, suit, joker: false })));

/** now: en cuál va; closed: quién cerró los de antes (../../closers.js). Sin nada, los tres a la vista. */
export function stairs({ now = null, closed = [], players = [] } = {}) {
  return h('ol.trio-stairs', { 'aria-hidden': 'true' }, STEPS.map((id, i) => {
    const count = i + 2, state = now === null || i === now ? 'on' : i < now ? 'done' : 'next', who = players[closed[i]];
    return h('li', { class: state, style: `--i:${i}` },
      state === 'done' ? h('span.step-closer', {}, who ? avatar(who) : icon('check')) : h('span.step-trios', {}, RANKS.slice(0, count).map((rank) => fan(state === 'next' ? BACK : rank))),
      h('b', {}, String(count)));
  }));
}

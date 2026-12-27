// Abrir premios: el regalo se sacude, estalla y aparece lo que había adentro.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { confetti } from '../finale.js';
import { play } from '../../audio/index.js';
import { giftArt } from './art.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const SHAKE_MS = 1100;
/** Las estrellas que da una medalla. */
const given = (stars) => stars && h('span.given', { role: 'img', 'aria-label': stars === 1 ? 'Da 1 estrella' : `Da ${stars} estrellas` }, icon('star'), `+${stars}`);

/** El regalo que se abre solo, o antes si se toca. inside: lo que trae. actions(close): los botones; close(valor) cierra con esa respuesta. */
function unwrap(label, kind, inside, actions) {
  return new Promise((resolve) => {
    let choice;
    const dlg = h('dialog.unwrap', { 'aria-label': label, class: kind }, h('i.rays', { 'aria-hidden': 'true' }), inside, h('div.unwrap-actions', {}, actions((value) => { choice = value; dlg.close(); })));
    const reveal = () => {
      if (dlg.classList.contains('opened')) return;
      clearTimeout(timer);
      dlg.classList.add('opened');
      if (!calm.matches) dlg.prepend(confetti(46));
      play('win');
      dlg.querySelector('.solid').focus({ focusVisible: false });
    };
    dlg.querySelector('.unwrap-stage').addEventListener('click', reveal); // quien no quiere esperar, lo toca
    const timer = setTimeout(reveal, calm.matches ? 0 : SHAKE_MS);
    dlg.addEventListener('close', () => { clearTimeout(timer); dlg.remove(); resolve(choice); });
    document.body.append(dlg);
    dlg.showModal();
    if (!calm.matches) play('shuffle');
  });
}

/**
 * prize: { tag, name, about, art, stars: las que da, si da }. left: cuántos más quedan por abrir. use: { label, go }, si se puede usar al tiro.
 * Resuelve con 'next' si se quiere abrir el siguiente, o con nada.
 */
export const openPrize = ({ tag, name, about, art, stars }, { left = 0, use = null } = {}) => unwrap(`${tag}: ${name}`, '', [
  h('div.unwrap-stage', {}, giftArt(), h('div.unwrap-prize', {}, art)),
  h('div.unwrap-text', { role: 'status' }, h('small', {}, tag, given(stars)), h('h2', {}, name), h('p', {}, about)),
], (close) => [
  use && h('button.btn.soft.big', { type: 'button', on: { click: () => { use.go(); close(); } } }, use.label),
  h('button.btn.solid.big', { type: 'button', on: { click: () => close(left ? 'next' : undefined) } }, left ? `Abrir ${left === 1 ? 'el otro' : `el siguiente · quedan ${left}`}` : 'Listo'),
]);

/** Varios de una vez: un solo regalo con todos adentro. */
export const openAll = (prizes) => unwrap(`${prizes.length} premios`, 'every', [
  h('div.unwrap-stage', {}, giftArt()),
  h('div.unwrap-all', { role: 'status' }, h('h2', {}, `¡${prizes.length} premios!`), h('ul.haul', {}, prizes.map(({ tag, name, art, stars }, i) => h('li', { style: `--i:${Math.min(i, 12)}` }, art, h('strong', {}, name), h('small', {}, tag, given(stars)))))),
], (close) => h('button.btn.solid.big', { type: 'button', on: { click: () => close() } }, 'Listo'));

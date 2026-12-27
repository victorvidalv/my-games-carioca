// Abrir un premio: el regalo se sacude, estalla y aparece lo que había adentro.
import { h } from '../dom.js';
import { confetti } from '../finale.js';
import { play } from '../../audio/index.js';
import { giftArt } from './art.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const SHAKE_MS = 1100;

/**
 * prize: { tag, name, about, art }. left: cuántos más quedan por abrir. use: { label, go }, si se puede usar al tiro.
 * Resuelve con 'next' si se quiere abrir el siguiente, o con nada.
 */
export function openPrize({ tag, name, about, art }, { left = 0, use = null } = {}) {
  return new Promise((resolve) => {
    let choice;
    const pick = (what, go) => () => { choice = what; go?.(); dlg.close(); };
    const dlg = h('dialog.unwrap', { 'aria-label': `${tag}: ${name}` },
      h('i.rays', { 'aria-hidden': 'true' }), h('div.unwrap-stage', {}, giftArt(), h('div.unwrap-prize', {}, art)),
      h('div.unwrap-text', { role: 'status' }, h('small', {}, tag), h('h2', {}, name), h('p', {}, about)),
      h('div.unwrap-actions', {}, use && h('button.btn.soft.big', { type: 'button', on: { click: pick(null, use.go) } }, use.label),
        h('button.btn.solid.big', { type: 'button', on: { click: pick(left ? 'next' : null) } }, left ? `Abrir ${left === 1 ? 'el otro' : `el siguiente · quedan ${left}`}` : 'Listo')));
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

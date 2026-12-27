// Lo que se abre con las estrellas: aparece en su propia ventana al salir del final de la partida.
import { h } from './dom.js';
import { confetti } from './finale.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** prizes: [{ tag: 'Nuevo personaje', many: 'Nuevos personajes', name, color, art }], con art ya armado; many es el título cuando hay varios del mismo tipo. Se resuelve al cerrar. */
export function showPrizes(prizes) {
  const one = prizes.length === 1, mixed = new Set(prizes.map((p) => p.tag)).size > 1, title = `¡${one ? prizes[0].tag : (!mixed && prizes[0].many) || 'Premios nuevos'}!`;
  return new Promise((resolve) => {
    const dlg = h('dialog.prizes', { 'aria-label': title }, h('h2', {}, title),
      h('p', {}, one ? 'Lo ganaste con tus estrellas' : 'Los ganaste con tus estrellas'),
      h('ul', {}, prizes.map((p, i) => h('li', { style: `--c:${p.color ?? 'var(--felt-8)'};--i:${i}` }, p.art, h('div', {}, mixed && h('small', {}, p.tag), h('strong', {}, p.name))))),
      h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, 'Seguir'));
    if (!calm.matches) dlg.prepend(confetti(30));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

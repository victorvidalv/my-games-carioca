// Lo que se abre con las estrellas: aparece en su propia ventana al salir del final de la partida.
import { h } from './dom.js';
import { confetti } from './finale.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** prizes: [{ tag: 'Nuevo personaje', many: 'Nuevos personajes', name, color, art, why }], con art ya armado; why dice cómo se ganó, si no fue con estrellas; many es el título cuando hay varios del mismo tipo. Se resuelve al cerrar. */
export function showPrizes(prizes) {
  const one = prizes.length === 1, mixed = new Set(prizes.map((p) => p.tag)).size > 1, title = `¡${one ? prizes[0].tag : (!mixed && prizes[0].many) || 'Premios nuevos'}!`;
  const played = prizes.filter((p) => p.why).length, how = !played ? 'con tus estrellas' : played === prizes.length ? 'jugando' : 'con tus estrellas y jugando';
  return new Promise((resolve) => {
    const dlg = h('dialog.prizes', { 'aria-label': title }, h('h2', {}, title),
      h('p', {}, one ? prizes[0].why ?? `Lo ganaste ${how}` : `Los ganaste ${how}`),
      h('ul', {}, prizes.map((p, i) => h('li', { style: `--c:${p.color ?? 'var(--felt-8)'};--i:${i}` }, p.art, h('div', {}, mixed && h('small', {}, p.tag), h('strong', {}, p.name))))),
      h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, 'Seguir'));
    if (!calm.matches) dlg.prepend(confetti(30));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

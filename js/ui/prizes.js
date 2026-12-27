// Los personajes que se abren jugando: aparecen en su propia ventana al salir del final de la partida.
import { getCharacter, portrait } from '../app/characters.js';
import { NEEDS } from '../app/guests.js';
import { byLeague } from '../engine/scoring.js';
import { h } from './dom.js';
import { confetti } from './finale.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** people: [{ mode, id }] (app/rewards.js). Los del Torneo y del Tour se abren jugando; los demás, con estrellas. Se resuelve al cerrar. */
export function showPeople(people) {
  const one = people.length === 1, title = one ? '¡Nuevo personaje!' : '¡Nuevos personajes!';
  const played = people.filter(({ mode }) => NEEDS[mode]).length, how = !played ? 'con tus estrellas' : played === people.length ? 'jugando' : 'con tus estrellas y jugando';
  const line = !one ? `Los ganaste ${how}` : `Lo ganaste ${how}${played ? `. Te espera en tu próximo ${byLeague(people[0].mode) ? 'tour' : 'torneo'}` : ''}`;
  return new Promise((resolve) => {
    const dlg = h('dialog.prizes', { 'aria-label': title }, h('h2', {}, title),
      h('p', {}, line),
      h('ul', {}, people.map(({ mode, id }, i) => { const c = getCharacter(id, mode); return h('li', { style: `--c:${c.color};--i:${i}` }, h('img', { src: portrait(id, mode), alt: '' }), h('div', {}, h('strong', {}, c.name))); })),
      h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, 'Seguir'));
    if (!calm.matches) dlg.prepend(confetti(30));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

// Los rivales que se abren jugando (rewards/guests.js): la colección de cada modo, con siluetas en los que faltan, y la presentación de uno la primera vez que toca.
import { TOUR, TOURNAMENT } from '../engine/names.js';
import { h } from './dom.js';
import { icon } from './icons.js';
import { confetti } from './finale.js';
import { STYLES } from '../ai/styles.js';
import { getCharacter, portrait } from '../people/characters.js';
import { amount, listGuests, NEEDS } from '../rewards/guests.js';
import { play } from '../audio/index.js';

const NAMES = { [TOURNAMENT]: 'Rivales del Torneo', [TOUR]: 'Rivales del Tour' };
const picture = (id, mode) => h('img', { src: portrait(id, mode), alt: '' });

/** Una tarjeta por rival. La sección trae data-scoring, así toma los colores de su modo en cualquier pantalla. */
export function guestCollection(mode, guests) {
  const list = listGuests(guests, mode), n = list.filter((x) => x.open).length;
  const card = ({ id, need, left, open, fresh }) => {
    const c = getCharacter(id, mode);
    if (!open) return h('li.shut', { 'aria-label': `Rival por descubrir. Juega ${amount(left, mode)} más para abrirlo` }, picture(id, mode), h('span.asks', {}, icon('lock'), amount(need, mode)), h('div', {}, h('strong', {}, left === 1 ? 'Falta 1' : `Faltan ${left}`)));
    return h('li', { style: `--c:${c.color}` }, picture(id, mode), fresh && h('span.new', {}, 'Nuevo'), h('div', {}, h('strong', {}, c.name), h('small', {}, c.about), h('small', {}, STYLES[c.plays].name)));
  };
  return h('section.guests', { 'data-scoring': mode }, h('header', {}, h('h3', {}, NAMES[mode]), h('p', { 'aria-label': `${n} de ${list.length} abiertos` }, h('b', {}, String(n)), ` de ${Object.keys(NEEDS[mode]).length}`)),
    h('p.how', {}, mode === TOUR ? 'Se abren completando fechas, ganes o pierdas' : 'Se abren jugando torneos, ganes o pierdas'), h('ul', {}, list.map(card)));
}

/** La primera vez que toca uno: quién es y a qué juega. Se resuelve al cerrar. */
export function showDebut(id, mode) {
  const c = getCharacter(id, mode);
  return new Promise((resolve) => {
    const dlg = h('dialog.debut', { 'aria-label': `Rival nuevo: ${c.name}`, style: `--c:${c.color}` },
      h('div.bust', {}, picture(id, mode)),
      h('div.newcomer', {}, h('p.tag', {}, 'Rival nuevo'), h('h2', {}, c.name), h('p', {}, c.about), h('p.plays', {}, 'Su estilo: «', h('b', {}, STYLES[c.plays].name), '»'),
        h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, 'Listo')));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) dlg.prepend(confetti(24));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(); });
    document.body.append(dlg);
    dlg.showModal();
    play('win');
  });
}

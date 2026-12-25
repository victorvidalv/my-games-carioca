// Pantalla grande con todos los rivales, para decidir quién ocupa un puesto de la mesa.
import { h } from './dom.js';
import { icon } from './icons.js';
import { LEVELS } from '../ai/levels.js';
import { isMastered } from '../app/stars.js';
import { CHARACTERS, getCharacter, portrait } from '../app/characters.js';

/** Una estrella por nivel: encendida si ya le ganaste ahí. */
export const starRow = (won, mark = () => '') => h('span.stars', { 'aria-label': `${won.length} de ${Object.keys(LEVELS).length} estrellas` },
  Object.keys(LEVELS).map((id) => h('i', { class: `${won.includes(id) ? 'won' : ''} ${mark(id)}` }, icon('star'))));
export const crown = () => h('span.mastery', { title: 'Le ganaste en todos los niveles' }, icon('crown'));

/** Se crea una vez con el inicio, así los retratos ya están listos al abrirla. */
export function rivalPicker() {
  let settle = null, seated = [], seat = 0;
  const done = (choice) => { const go = settle; settle = null; dlg.close(); go?.(choice); };
  const tiles = CHARACTERS.map((c) => h('button.rival', { type: 'button', on: { click: () => done(c.id) } },
    h('img', { alt: '' }), h('strong'), h('em', {}, 'En la mesa')));
  // En cada modo son otras personas: al cambiarlo se renuevan nombres y retratos.
  const paint = () => CHARACTERS.forEach(({ id }, i) => {
    const c = getCharacter(id), [img, name] = tiles[i].children;
    tiles[i].style.setProperty('--c', c.color);
    if (img.getAttribute('src') !== portrait(id)) img.src = portrait(id);
    name.textContent = c.name;
  });
  paint();
  let shown = null;
  const award = (stars) => {
    if (shown === stars) return;
    shown = stars;
    CHARACTERS.forEach((c, i) => {
      tiles[i].querySelectorAll('.stars, .mastery').forEach((x) => x.remove());
      if (stars) tiles[i].append(starRow(stars[c.id]), ...(isMastered(stars, c.id) ? [crown()] : []));
    });
  };
  const nobody = h('button.btn.soft.nobody', { type: 'button', on: { click: () => done(null) } }, 'Nadie');
  const title = h('h2');
  const dlg = h('dialog.rivals', { 'aria-label': 'Elige un rival' },
    h('header', {}, title, nobody,
      h('button.btn.round-btn', { type: 'button', 'aria-label': 'Cerrar', on: { click: () => dlg.close() } }, icon('close'))),
    h('div.rival-grid', {}, tiles));
  dlg.addEventListener('close', () => { settle?.(undefined); settle = null; });
  return {
    element: dlg,
    paint,
    /** Resuelve con el personaje, null (nadie) o undefined si se cierra sin elegir. stars: null si en el modo no se ganan por rival; ahí tampoco se puede dejar el puesto vacío. */
    ask(cast, index, stars) {
      award(stars);
      title.textContent = stars ? 'Elige un rival' : 'Elige tu primer rival';
      nobody.hidden = !stars;
      [seated, seat] = [cast, index];
      CHARACTERS.forEach((c, i) => {
        const at = seated.indexOf(c.id);
        tiles[i].disabled = at >= 0 && at !== seat;
        tiles[i].classList.toggle('current', at === seat);
      });
      // Siempre queda al menos un rival.
      nobody.disabled = !seated.some((id, i) => id && i !== seat);
      nobody.classList.toggle('current', !seated[seat]);
      return new Promise((resolve) => { settle = resolve; dlg.showModal(); });
    },
  };
}

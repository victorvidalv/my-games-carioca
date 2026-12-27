// Pantalla grande con todos los personajes de un modo, para decidir quién ocupa un puesto de la mesa.
import { h } from './dom.js';
import { icon } from './icons.js';
import { LEVELS } from '../ai/levels.js';
import { STYLES } from '../ai/styles.js';
import { countStars, isMastered } from '../rewards/stars.js';
import { isOpen, needOf, nextIn, ROAD } from '../rewards/unlocks.js';
import { SCORING } from '../engine/scoring.js';
import { CHARACTERS, getCharacter, portrait } from '../people/characters.js';

/** Los niveles, por su letra: encendido si ya le ganaste ahí. Cada uno da una estrella. */
export const starRow = (won, mark = () => '') => h('span.stars', { 'aria-label': won.length ? `Le ganaste en ${new Intl.ListFormat('es').format(won.map((id) => LEVELS[id].name))}` : 'Todavía no le ganas' },
  Object.keys(LEVELS).map((id) => h('i', { class: `${won.includes(id) ? 'won' : ''} ${mark(id)}` }, LEVELS[id].name[0])));
export const crown = () => h('span.mastery', { title: 'Le ganaste en todos los niveles' }, icon('crown'));

/** Se crea una vez con el inicio, así los retratos ya están listos al abrirla. */
export function rivalPicker() {
  let settle = null, seated = [], seat = 0;
  const done = (choice) => { const go = settle; settle = null; dlg.close(); go?.(choice); };
  const tiles = CHARACTERS.map((c) => h('button.rival', { type: 'button', on: { click: () => done(c.id) } },
    h('img', { alt: '' }), h('strong'), h('small'), h('em', {}, 'En la mesa')));
  /** Quien está de visita va al final, sin candado ni estrellas, en un lugar que se nota. */
  const guest = h('button.rival.visitor', { type: 'button', hidden: true }, h('img', { alt: '' }), h('strong'), h('span.today', {}, 'Sólo hoy'));
  const tileOf = (id) => tiles[CHARACTERS.findIndex((c) => c.id === id)];
  let stars, scoring, kept;
  const locked = (id) => !isOpen(id, scoring, stars, kept);
  /** Todo lo que depende del modo: quién es cada uno, en qué orden se abren y qué se les ha ganado. won: sus estrellas. was: lo que ya se abrió. fresh: los recién abiertos. */
  const paint = (mode, won, was, fresh = []) => {
    [scoring, stars, kept] = [mode, won, was];
    const road = ROAD[mode], order = [...road.filter((id) => !locked(id)), ...road.filter(locked)], next = nextIn(mode, stars, kept);
    grid.replaceChildren(...order.map(tileOf), guest);
    for (const id of order) {
      const c = getCharacter(id), tile = tileOf(id), [img, name, plays] = tile.children, shut = locked(id);
      tile.style.setProperty('--c', c.color);
      if (img.getAttribute('src') !== portrait(id)) img.src = portrait(id);
      name.textContent = shut ? '' : c.name;
      plays.textContent = shut ? '' : STYLES[c.plays].name; // a qué juega: es parte de lo que se descubre
      tile.classList.toggle('shut', shut);
      tile.querySelectorAll('.stars, .mastery, .need, .new').forEach((x) => x.remove());
      tile.removeAttribute('aria-label');
      if (shut) {
        const need = needOf(id, mode), left = need - countStars(stars);
        tile.append(h('span.need', {}, icon('lock'), h('b', {}, icon('star'), String(need)), h('small', {}, left > 1 ? `Faltan ${left}` : 'Falta 1')));
        tile.setAttribute('aria-label', `Personaje por descubrir. Se abre con ${need} ${need > 1 ? 'estrellas' : 'estrella'} de ${SCORING[mode].name}; ${left > 1 ? `faltan ${left}` : 'falta 1'}`);
      } else tile.append(starRow(stars[id]), isMastered(stars, id) ? crown() : fresh.includes(id) ? h('span.new', {}, 'Nuevo') : '');
    }
    hint.hidden = !next;
  };
  const nobody = h('button.btn.soft.nobody', { type: 'button', on: { click: () => done(null) } }, 'Nadie');
  const hint = h('p'), grid = h('div.rival-grid');
  const title = h('h2');
  const dlg = h('dialog.rivals', {},
    h('header', {}, h('div', {}, title, hint), nobody,
      h('button.btn.round-btn', { type: 'button', 'aria-label': 'Cerrar', on: { click: () => dlg.close() } }, icon('close'))),
    grid);
  dlg.addEventListener('close', () => { settle?.(undefined); settle = null; });
  return {
    element: dlg,
    paint,
    /** Resuelve con el personaje, null (nadie) o undefined si se cierra sin elegir. what: 'rival' o 'pareja'. free: si el puesto puede quedar vacío. swap(puesto): qué es quien ya está sentado ahí, si se le puede cambiar el puesto; si no, no se puede elegir. visitor: quién está de visita, si se le puede elegir para este puesto. */
    ask(cast, index, { what = 'rival', free = true, swap = null, visitor = null } = {}) {
      [seated, seat] = [cast, index];
      title.textContent = what === 'pareja' ? 'Elige tu pareja' : 'Elige un rival';
      hint.textContent = swap ? 'Gana estrellas venciendo a los rivales y abre más parejas y rivales' : 'Gana estrellas venciéndolos y abre a los demás';
      dlg.setAttribute('aria-label', title.textContent);
      nobody.hidden = !free;
      guest.hidden = !visitor;
      grid.classList.toggle('visited', !!visitor);
      if (visitor) {
        const c = getCharacter(visitor), [img, name] = guest.children;
        img.src = portrait(visitor);
        name.textContent = c.name;
        guest.style.setProperty('--c', c.color);
        guest.classList.toggle('current', seated[seat] === visitor);
        guest.onclick = () => done(visitor);
      }
      CHARACTERS.forEach((c, i) => {
        const at = seated.indexOf(c.id), there = at >= 0 && at !== seat;
        tiles[i].disabled = locked(c.id) || (there && !swap);
        tiles[i].classList.toggle('there', there);
        tiles[i].querySelector('em').replaceChildren(...(at === seat ? [icon('check'), 'Elegido'] : [(there && swap?.(at)) || 'En la mesa']));
        tiles[i].classList.toggle('current', at === seat);
      });
      // Siempre queda al menos un rival.
      nobody.disabled = !seated.some((id, i) => id && i !== seat);
      nobody.classList.toggle('current', !seated[seat]);
      return new Promise((resolve) => { settle = resolve; dlg.showModal(); });
    },
  };
}

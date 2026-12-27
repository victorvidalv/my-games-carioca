// Los personajes que se abren jugando, modo por modo: los que ya están y, en silueta, los que faltan, con las estrellas que piden.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { getCharacter, portrait } from '../../app/characters.js';
import { countStars } from '../../app/stars.js';
import { isOpen, needOf, ROAD } from '../../app/unlocks.js';
import { SCORING } from '../../engine/scoring.js';

function person(id, mode, open) {
  const c = getCharacter(id, mode), need = needOf(id, mode);
  return h('li', { class: open ? '' : 'shut', style: `--c:${c.color}`, 'aria-label': open ? c.name : `Por descubrir, con ${need} estrellas` },
    h('img', { src: portrait(id, mode), alt: '', loading: 'lazy' }), open ? h('strong', {}, c.name) : h('span', {}, icon('star'), String(need)));
}

/** stars y kept: app/trophies.js. */
export const collection = ({ stars, kept }) => Object.entries(ROAD).map(([mode, road]) => {
  const open = road.filter((id) => isOpen(id, mode, stars[mode], kept)), shut = road.filter((id) => !open.includes(id));
  return h('section.people', { class: mode }, h('h3', {}, SCORING[mode].name, h('small', {}, `${open.length} de ${road.length}`), shut.length > 0 && h('small.mine', {}, icon('star'), `Tienes ${countStars(stars[mode])}`)),
    h('ul', {}, open.map((id) => person(id, mode, true)), shut.map((id) => person(id, mode, false))));
});

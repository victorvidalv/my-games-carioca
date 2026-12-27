// Un logro del torneo en el inicio: su estrella, qué hay que hacer y cuánto se lleva.
import { h } from './dom.js';
import { icon } from './icons.js';
import { LEVELS } from '../ai/levels.js';

const LIST = new Intl.ListFormat('es');

/** feat: uno de listFeats (rewards/feats.js). lit: puntos recién ganados (gains), que se prenden con una animación; si con ellos se completó, también la estrella. */
export function featRow({ name, about, goal, have, done, levels }, lit = []) {
  // Uno por nivel: cada punto lleva la inicial del suyo, porque se pueden ganar en cualquier orden.
  const dots = (levels ? Object.entries(LEVELS).map(([id, l]) => [levels.includes(id), l.name[0]]) : Array.from({ length: goal }, (_, i) => [i < have]))
    .map(([on, letter], i) => h(letter ? 'i.level-dot' : 'i', { class: `${on ? 'on' : ''} ${lit.includes(i) ? 'lit' : ''}` }, letter ?? ''));
  const missing = levels && Object.keys(LEVELS).filter((id) => !levels.includes(id)).map((id) => LEVELS[id].name);
  return h('li.feat', { class: `${done ? 'done' : ''} ${done && lit.length ? 'fresh' : ''}`, 'aria-label': `${name}. ${about}. ${done ? 'Completo' : `${have} de ${goal}${have && missing ? `, falta ${LIST.format(missing)}` : ''}`}` },
    h('span.feat-star', {}, icon('star')), h('div', {}, h('strong', {}, name), h('small', {}, about)),
    goal > 5 ? h('span.feat-bar', { style: `--part:${have / goal}` }) : h('span.feat-dots', {}, dots), h('b', {}, String(have), h('small', {}, `/${goal}`)));
}

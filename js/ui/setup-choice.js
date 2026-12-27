// Cómo se eligen el formato y la dificultad, igual en todos los modos: al empezar (ask-level.js) y en la sala de Online (modes/online/ui/room.js).
import { CLASSIC, MODERN } from '../engine/names.js';
import { h } from './dom.js';
import { icon } from './icons.js';
import { LEVELS } from '../ai/levels.js';
import { formatOf, TALLIES } from '../engine/scoring.js';

const MARK = { [CLASSIC]: 'scores', [MODERN]: 'cup' };
const levels = Object.keys(LEVELS);
/** Cuántas barras se encienden dice cuánto cuesta. */
export const bars = (level) => h('i.bars', { 'aria-hidden': 'true' }, levels.map((_, i) => h('b', { class: i <= levels.indexOf(level) ? 'on' : '' })));

/** Botones de los que uno queda marcado. options: [{ id, body }]. */
export function choice(cls, label, value, options, pick, disabled) {
  const group = h(`div.${cls}`, { role: 'group', 'aria-label': label }, options.map(({ id, body }) => h('button', {
    type: 'button', disabled, 'aria-pressed': String(id === value),
    on: { click: (e) => { for (const b of group.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); pick(id); } },
  }, body)));
  return group;
}

/** scoring: el modo, porque el mismo formato puede contarse distinto (scoring.js, formatOf). about: lo que se dice de cada uno, si no es lo de siempre. */
export const formatChoice = (scoring, tally, pick, { about = {}, disabled = false } = {}) => choice('tallies', 'Formato', tally, Object.keys(TALLIES).map((id) => {
  const { name, about: usual } = formatOf(scoring, id);
  return { id, body: [icon(MARK[id]), h('strong', {}, name), h('small', {}, about[id] ?? usual)] };
}), pick, disabled);

export const levelChoice = (level, pick, { disabled = false } = {}) => choice('levels', 'Dificultad', level, levels.map((id) => ({ id, body: [bars(id), h('strong', {}, LEVELS[id].name)] })), pick, disabled);

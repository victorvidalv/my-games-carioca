// Los cuatro modos, en pestañas arriba del inicio. Tocar una muestra lo de ese modo; cada una guarda lo suyo.
import { h } from './dom.js';
import { icon } from './icons.js';
import { segmented } from './segmented.js';
import { SCORING } from '../engine/scoring.js';

const MARK = { clasica: 'star', torneo: 'cup', eliminatoria: 'bracket', invertido: 'globe' };

/** going(modo): si ahí hay algo a medias; un punto lo recuerda desde las otras pestañas. */
export const modeTabs = (scoring, going, onPick) => segmented('scoring', 'Modo de juego', scoring,
  Object.entries(SCORING).map(([id, s]) => ({ id, body: [icon(MARK[id]), h('strong', {}, s.short ?? s.name), going(id) && h('i.going', { role: 'img', 'aria-label': 'En curso' })] })), onPick);

// Los modos, en pestañas arriba del inicio. Tocar una muestra lo de ese modo; cada una guarda lo suyo.
import { INDIVIDUAL, PAIRS, TOUR, TOURNAMENT } from '../engine/names.js';
import { h } from './dom.js';
import { icon } from './icons.js';
import { segmented } from './segmented.js';
import { SCORING } from '../engine/scoring.js';

const MARK = { [INDIVIDUAL]: 'person', [PAIRS]: 'people', [TOURNAMENT]: 'bracket', [TOUR]: 'globe' };

/** De qué se trata cada uno, en una línea, bajo el título. */
export const MOTTO = { [INDIVIDUAL]: 'Tú contra uno, dos o tres rivales', [PAIRS]: 'Tú y tu pareja contra otros dos', [TOURNAMENT]: 'Duelos de a dos hasta la final', [TOUR]: 'Quince ciudades y una sola tabla' };

const body = (mark, name, going) => [icon(mark), h('strong', {}, name), going && h('i.going', { role: 'img', 'aria-label': 'En pausa' }, icon('pause'))];

/** going(modo): si ahí hay algo a medias; una pausa lo recuerda desde las otras pestañas. extras: las pestañas de los modos que viven aparte, { id, icon, name, going }, siempre al final. */
export const modeTabs = (scoring, going, onPick, extras = []) => segmented('scoring', 'Modo de juego', scoring, [
  ...Object.entries(SCORING).map(([id, s]) => ({ id, body: body(MARK[id], s.short ?? s.name, going(id)) })),
  ...extras.map((x) => ({ id: x.id, body: body(x.icon, x.name, x.going) })),
], onPick);

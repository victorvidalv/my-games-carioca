// Los modos, en pestañas arriba del inicio. Tocar una muestra lo de ese modo; cada una guarda lo suyo.
import { h } from './dom.js';
import { icon } from './icons.js';
import { segmented } from './segmented.js';
import { SCORING } from '../engine/scoring.js';

const MARK = { clasica: 'star', torneo: 'cup', eliminatoria: 'bracket', invertido: 'globe' };

const body = (mark, name, going) => [icon(mark), h('strong', {}, name), going && h('i.going', { role: 'img', 'aria-label': 'En curso' })];

/** going(modo): si ahí hay algo a medias; un punto lo recuerda desde las otras pestañas. extra: la pestaña de un modo que vive aparte, { id, icon, name, short, going }, siempre al final. */
export const modeTabs = (scoring, going, onPick, extra) => segmented('scoring', 'Modo de juego', scoring, [
  ...Object.entries(SCORING).map(([id, s]) => ({ id, body: body(MARK[id], s.short ?? s.name, going(id)) })),
  ...(extra ? [{ id: extra.id, body: body(extra.icon, [h('span.long', {}, extra.name), h('span.short', { 'aria-hidden': 'true' }, extra.short)], extra.going) }] : []),
], onPick);

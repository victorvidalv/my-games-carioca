// Los modos, en pestañas arriba del inicio. Tocar una muestra lo de ese modo; cada una guarda lo suyo.
import { h } from './dom.js';
import { icon } from './icons.js';
import { segmented } from './segmented.js';
import { SCORING } from '../engine/scoring.js';

const MARK = { clasica: 'person', torneo: 'people', eliminatoria: 'bracket', invertido: 'globe' };

/** De qué se trata cada uno, en una línea, bajo el título. */
export const MOTTO = { clasica: 'Tú contra uno, dos o tres rivales', torneo: 'Tú y tu pareja contra otros dos', eliminatoria: 'Duelos de a dos hasta la final', invertido: 'Quince ciudades y una sola tabla' };

const body = (mark, name, going) => [icon(mark), h('strong', {}, name), going && h('i.going', { role: 'img', 'aria-label': 'En curso' })];

/** going(modo): si ahí hay algo a medias; un punto lo recuerda desde las otras pestañas. extra: la pestaña de un modo que vive aparte, { id, icon, name, going }, siempre al final. */
export const modeTabs = (scoring, going, onPick, extra) => segmented('scoring', 'Modo de juego', scoring, [
  ...Object.entries(SCORING).map(([id, s]) => ({ id, body: body(MARK[id], s.short ?? s.name, going(id)) })),
  ...(extra ? [{ id: extra.id, body: body(extra.icon, extra.name, extra.going) }] : []),
], onPick);

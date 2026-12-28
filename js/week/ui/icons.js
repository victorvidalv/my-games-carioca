// El dibujo chico de cada evento, para el inicio. El de cada minievento está en su carpeta.
import { h } from '../../ui/dom.js';
import { PAIRS } from '../../engine/names.js';
import { headshot } from '../../people/characters.js';
import { TESSA_ID } from '../../tessa/index.js';
import { ICON as GRAN } from '../gran/ui/cup.js';
import { ICON as RULETA } from '../ruleta/ui/icon.js';
import { ICON as TRIOS } from '../trios/ui/icon.js';

const DRAWN = { gran: GRAN, ruleta: RULETA, trios: TRIOS };

/** Los que no tienen dibujo son de Tessa, y va su cara. */
export function eventIcon(id) {
  if (!DRAWN[id]) return h('span.event-icon.hers', {}, h('img', { src: headshot(TESSA_ID, PAIRS), alt: '' }));
  const t = document.createElement('template');
  t.innerHTML = DRAWN[id];
  return h('span.event-icon', { class: id }, t.content.firstChild);
}

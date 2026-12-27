// Los récords y los diez logros, en una ventana.
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { featRow } from '../../../ui/feats.js';
import { optionDialog } from '../../../ui/option-dialog.js';
import { countSolo, listSolo, TOTAL } from '../feats.js';
import { LEVELS, MODES } from '../levels.js';
import { keyOf, readSolo } from '../save.js';
import { clock } from '../words.js';

export function showRecords(saved, opener) {
  const s = readSolo(saved), rate = s.games ? Math.round(s.won / s.games * 100) : 0;
  const cell = (key) => { const b = s.best[key]; return h('td', {}, b ? [h('b', {}, clock(b.time)), h('small', {}, `${b.moves} mov.`)] : h('span', { 'aria-label': 'Sin récord' }, '–')); };
  const fact = (value, name) => h('li', {}, h('b', {}, value), h('small', {}, name));
  const dlg = optionDialog('Récords y logros', opener, h('div.soli-records', {},
    h('section', {},
      h('ul.soli-facts', {}, fact(String(s.won), s.won === 1 ? 'ganado' : 'ganados'), fact(`${rate} %`, 'de los jugados'), fact(String(s.streak), 'mejor seguidilla'), fact(String(s.dares), s.dares === 1 ? 'reto' : 'retos')),
      h('table.soli-best', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Tus récords'), Object.values(MODES).map((m) => h('th', { title: m.name, 'aria-label': m.name }, icon(m.icon), h('span', {}, m.short ?? m.name))))),
        h('tbody', {}, Object.entries(LEVELS).map(([level, l]) => h('tr', {}, h('th', {}, l.name), Object.keys(MODES).map((mode) => cell(keyOf({ mode, level })))))))),
    h('section.feats', {}, h('h3', {}, 'Logros ', h('span.star-count', {}, icon('star'), h('b', {}, String(countSolo(saved))), ` de ${TOTAL}`)), h('ul', {}, listSolo(saved).map((x) => featRow(x))))));
  dlg.classList.add('soli-all');
  return dlg;
}

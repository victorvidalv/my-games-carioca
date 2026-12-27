// La puerta del Solitario, en el inicio: seguir o empezar y, en la bandeja, el del día y los logros que van más cerca.
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { featRow } from '../../../ui/feats.js';
import { countSolo, listSolo, TOTAL } from '../feats.js';
import { LEVELS, MODES } from '../levels.js';
import { readSolo } from '../save.js';
import { clock, moves } from '../words.js';
import { dailyCard } from './daily.js';
import { showRecords } from './records.js';

const SHOWN = 3;
export const labelOf = (game) => `${LEVELS[game.level].name}, ${MODES[game.mode].name}`;
const whereOf = (game) => (game.mode === 'reloj' ? `Te quedan ${clock(game.left)}` : game.mode === 'medido' ? `Te quedan ${moves(game.left)}` : `Llevas ${moves(game.made)}`);

/** saved: lo jugado (save.js). game: la partida a medias, o null. fresh: los logros recién ganados. daily(): cómo va el del día (index.js). on: { start, resume, daily }. */
export function soloDoor({ saved, game, fresh, daily, on }) {
  const list = listSolo(saved), done = countSolo(saved), s = readSolo(saved);
  // Primero lo recién ganado y lo que falta, en su orden; lo ya completo rellena.
  const lit = (x) => fresh.find((f) => f.id === x.id)?.lit ?? [], rank = (x) => (lit(x).length ? 0 : x.done ? 2 : 1);
  const rows = list.map((x, i) => ({ x, i })).sort((a, b) => rank(a.x) - rank(b.x) || a.i - b.i).slice(0, SHOWN).map(({ x }) => featRow(x, lit(x)));
  const go = h('div.go', {}, game
    ? [h('button.btn.solid.big.resume', { type: 'button', on: { click: on.resume } }, h('span', {}, h('strong', {}, 'Continuar'), h('small', {}, labelOf(game)), h('small', {}, whereOf(game))), icon(MODES[game.mode].icon)), h('button.btn.soft.big', { type: 'button', on: { click: on.start } }, 'Nuevo solitario')]
    : h('button.btn.solid.big', { type: 'button', on: { click: on.start } }, 'Jugar'));
  const all = h('button.opener.to-table', { type: 'button', on: { click: () => showRecords(saved, all) } }, icon('ribbon'), h('span', {}, h('strong', {}, 'Récords y logros'), h('small', {}, s.won ? `${s.won} ${s.won === 1 ? 'ganado' : 'ganados'}, ${s.streak > 1 ? `${s.streak} seguidos` : `${s.dares} ${s.dares === 1 ? 'reto' : 'retos'}`}` : 'Tus marcas en cada modo y nivel')));
  const panel = h('section', {}, h('div.roster-head', {}, h('div', {}, h('h2', {}, 'Logros del Solitario'), h('p', {}, done === TOTAL ? 'Los tienes todos' : 'Cada uno da una estrella')), h('p.star-count', { 'aria-label': `${done} de ${TOTAL} logros` }, icon('star'), h('b', {}, String(done)), ` de ${TOTAL}`)),
    h('div.chairs.feats', {}, dailyCard(daily, on.daily), h('ul', {}, rows), all));
  return { go, panel };
}

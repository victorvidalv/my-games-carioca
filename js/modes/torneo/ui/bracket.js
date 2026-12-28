// Cuadro del torneo: los 16, con sus caras y marcadores, y el camino de la persona marcado.
// Las dos mitades avanzan hacia el centro: de lado a lado en pantallas anchas y de arriba abajo en las altas (css/tournament.css).
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { avatar } from '../../../ui/card-view.js';
import { count, versus } from '../../../ui/points.js';
import { farewellLine } from '../../../tessa/ui/friend.js';
import { ownMark } from '../../../ui/own-mark.js';
import { confetti } from '../../../ui/finale.js';
import { STAGES } from '../../../engine/rules.js';
import { ME, SIZE, championOf, isOver, myDuel, stageOf, winnerOf } from '../../../engine/tournament.js';
import { isClassic } from '../words.js';
import { getCharacter } from '../../../people/characters.js';

const SVG = 'http://www.w3.org/2000/svg';
const HALF = STAGES.length; // columnas a cada lado de quien gana

/** El cuadro solo. me: { name, character } de la persona. fresh: fase cuyos resultados se acaban de saber, que entran con una animación. */
function bracketBoard(t, me, fresh = null) {
  const person = (id) => (id === ME ? me : { character: id, name: getCharacter(id).name });
  const duel = isOver(t) ? null : myDuel(t), now = stageOf(t);
  const nodes = STAGES.map((stage, f) => Array.from({ length: SIZE >> f }, (_, i) => {
    const id = t.slots[f]?.[i], score = t.scores[f]?.[i >> 1], side = i >= (SIZE >> f) / 2 ? 1 : 0;
    const at = i - side * ((SIZE >> f) / 2), span = 1 << f;
    const place = `--main:${side ? 2 * HALF + 1 - f : f + 1};--cross:${at * span + 1};--span:${span}`;
    if (!id) return h('div.entrant.empty', { style: place, 'data-stage': f, class: side ? 'far' : '', 'aria-hidden': 'true' }, h('span.avatar'));
    const p = person(id), mine = score?.[i % 2], won = winnerOf(t, f, i >> 1) === id;
    const said = !score ? 'por jugar' : `${won ? 'ganó' : 'perdió'} ${isClassic(t) ? `con ${count(mine)} contra ${score[1 - i % 2]}` : versus(mine, score[1 - i % 2])}`;
    return h('div.entrant', {
      style: place, 'data-stage': f, role: 'listitem', 'aria-label': `${stage.name}: ${p.name}, ${said}`,
      class: `${side ? 'far' : ''} ${id === ME ? 'me' : ''} ${score ? (won ? 'won' : 'lost') : ''} ${duel && f === now && (id === ME || id === duel.rival) ? 'next' : ''} ${fresh !== null && f > fresh ? 'fresh' : ''}`,
    }, h('div.face', {}, avatar(p), score && h('b', { class: mine > 99 ? 'long' : '' }, String(mine))), h('strong', {}, p.name));
  }));
  const champion = championOf(t), winner = champion && person(champion);
  const top = h('div.entrant.champion', { style: `--main:${HALF + 1};--cross:1;--span:${SIZE / 2}`, role: 'listitem', class: `${champion ? 'won' : 'empty'} ${champion === ME ? 'me' : ''} ${fresh !== null && champion ? 'fresh' : ''}`, 'aria-label': winner ? `Ganó el torneo: ${winner.name}` : 'Falta saber quién gana el torneo' },
    icon('crown'), h('div.face', {}, winner ? avatar(winner) : h('span.avatar')), winner && h('strong', {}, winner.name));
  const names = [...STAGES.map((s) => s.name.split(' ')[0]), '', ...STAGES.map((s) => s.name.split(' ')[0]).reverse()].map((name, i) => h('span.stage-name', { style: `--main:${i + 1}`, class: name && name === STAGES[now]?.name.split(' ')[0] ? 'now' : '', 'aria-hidden': 'true' }, name));

  const links = document.createElementNS(SVG, 'svg');
  links.setAttribute('class', 'links');
  links.setAttribute('aria-hidden', 'true');
  const board = h('div.bracket', { role: 'list', 'aria-label': 'Cuadro del torneo' }, links, names, nodes, top);

  /** Une cada cara con el lugar por el que juega. Se mide en pantalla porque el cuadro cambia de sentido según la forma. */
  const draw = () => {
    const box = board.getBoundingClientRect(), wide = getComputedStyle(board).getPropertyValue('--wide').trim() === '1';
    if (!box.width) return;
    links.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const spot = (el) => { const r = el.querySelector('.avatar').getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2]; };
    const line = ([x1, y1], [x2, y2]) => (wide ? `M${x1} ${y1}H${(x1 + x2) / 2}V${y2}H${x2}` : `M${x1} ${y1}V${(y1 + y2) / 2}H${x2}V${y2}`);
    const paths = nodes.flatMap((list, f) => list.map((el, i) => {
      const next = nodes[f + 1]?.[i >> 1] ?? top, id = t.slots[f]?.[i], passed = !!id && t.slots[f + 1]?.[i >> 1] === id;
      const path = document.createElementNS(SVG, 'path');
      path.setAttribute('d', line(spot(el), spot(next)));
      path.setAttribute('class', id === ME && (passed || f === now) ? `mine ${passed ? '' : 'ahead'}` : passed ? 'passed' : '');
      return path;
    }));
    // El camino propio va encima de los demás.
    links.replaceChildren(...paths.sort((a, b) => a.classList.contains('mine') - b.classList.contains('mine')));
  };
  const watch = new ResizeObserver(() => { if (board.isConnected) draw(); else watch.disconnect(); });
  watch.observe(board);
  return board;
}

/** Pantalla del cuadro. board: cómo se dibuja, si no es el de siempre (con lo mismo que recibe bracketBoard), y look, su clase. actions: [{ label, go, icon, main }]. gained: logros que avanzaron con este torneo (gains): primero los que se completaron, después cuánto llevan los otros. stake: los que se juegan en la final. said: si llegó más lejos que nunca. tessa: lo que dice ella al final, o null. */
const gainList = (kind, title, list, chip) => list.length > 0 && h(`p.won-stars${kind}`, {}, h('b', {}, title), list.map(chip));
export function showBracket(root, { board = bracketBoard, look = '', tournament, me, fresh, title, line, said, gained = [], stake, celebrate, tessa = null, actions }) {
  const done = gained.filter((x) => x.done), going = gained.filter((x) => !x.done);
  const screen = h('section.tournament', { class: `${look} ${celebrate ? 'celebrates' : ''}` },
    h('header', {}, h('h1', { role: 'status' }, title), h('p', {}, line), ownMark(said),
      stake && h('p.stake', {}, icon('star'), stake),
      gainList('', done.length > 1 ? 'Logros completos' : 'Logro completo', done, ({ name }) => h('span', {}, icon('star'), name)),
      gainList('.advances', 'Avanzas en', going, ({ name, have, goal }) => h('span.so-far', {}, name, h('b', {}, `${have}/${goal}`)))),
    board(tournament, me, fresh),
    farewellLine(tessa),
    h('div.tournament-actions', {}, actions.map((a) => h(`button.btn.big.${a.main ? 'solid' : 'soft'}`, { type: 'button', on: { click: a.go } }, a.icon && icon(a.icon), a.label))));
  if (celebrate && !matchMedia('(prefers-reduced-motion: reduce)').matches) screen.prepend(confetti(70));
  root.replaceChildren(screen);
  screen.querySelector('.btn.solid').focus({ preventScroll: true, focusVisible: false });
}

/** El cuadro sobre la mesa, sin salir del duelo. */
export function peekBracket(tournament, me, { board = bracketBoard, look = '' } = {}) {
  const dlg = h('dialog.glance', { 'aria-label': 'Cuadro del torneo', class: look }, board(tournament, me),
    h('form', { method: 'dialog' }, h('button.btn.solid', { autofocus: true }, 'Volver a la mesa')));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

// El cuadro del Gran Torneo: un estadio visto desde arriba. Los dieciséis parten en la primera grada y, con cada duelo ganado, avanzan una hacia la copa. Cada persona está una sola vez, en la grada a la que llegó.
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { avatar } from '../../../ui/card-view.js';
import { count } from '../../../ui/points.js';
import { STAGES } from '../../../engine/rules.js';
import { championOf, isOver, ME, myDuel, reachOf, SIZE, stageOf } from '../../../engine/tournament.js';
import { getCharacter } from '../../../people/characters.js';
import { cup } from './cup.js';

const SVG = 'http://www.w3.org/2000/svg';
/** Qué tan lejos de la copa está cada grada, de 0 a 1: a lo largo y a lo ancho del estadio. */
const LONG = [1, .73, .48, .27], WIDE = [1, .74, .45, 0];
const NAMES = STAGES.map((s) => s.name.split(' ')[0]);

/** Dónde se sienta el puesto i de una grada, con la copa en el 0. Las dos mitades del torneo quedan una frente a la otra, y la final se juega a lo largo. */
function seat(stage, i) {
  if (stage === STAGES.length) return [0, 0];
  const turn = Math.PI / 2 + ((i + .5) / (SIZE >> stage)) * Math.PI * 2;
  return [LONG[stage] * Math.cos(turn), stage === STAGES.length - 1 ? 0 : WIDE[stage] * Math.sin(turn)];
}
/** Acostado, el largo va de lado a lado (x, y); de pie, de arriba abajo (u, v). */
const at = ([x, y], tag = '') => `--x${tag}:${x.toFixed(3)};--y${tag}:${y.toFixed(3)};--u${tag}:${y.toFixed(3)};--v${tag}:${x.toFixed(3)}`;

/** Las gradas y los caminos: gris el de los que pasaron y dorado el de la persona. tall: de pie. */
function ground(t, tall) {
  const svg = document.createElementNS(SVG, 'svg'), put = (tag, attrs) => { const el = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); svg.append(el); };
  const now = stageOf(t), place = (f, i) => { const [x, y] = seat(f, i); return tall ? `${y} ${x}` : `${x} ${y}`; }, lines = [];
  svg.setAttribute('class', tall ? 'arena-ground tall' : 'arena-ground');
  svg.setAttribute('viewBox', '-1 -1 2 2');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  STAGES.slice(0, -1).forEach((_, f) => put('ellipse', { rx: tall ? WIDE[f] : LONG[f], ry: tall ? LONG[f] : WIDE[f], class: f === now ? 'now' : '' }));
  t.slots.slice(0, STAGES.length).forEach((list, f) => list.forEach((id, i) => {
    const passed = t.slots[f + 1]?.[i >> 1] === id, mine = id === ME;
    if (passed || (mine && f === now)) lines.push([mine, { d: `M${place(f, i)}L${place(f + 1, i >> 1)}`, class: `${mine ? 'mine' : ''} ${passed ? '' : 'ahead'}` }]);
  }));
  for (const [, attrs] of lines.sort((a, b) => a[0] - b[0])) put('path', attrs); // el camino propio, encima
  return svg;
}

/** El estadio. me: { name, character } de la persona. fresh: fase cuyos resultados se acaban de saber: quienes la ganaron avanzan a la vista. */
export function arena(t, me, fresh = null) {
  const person = (id) => (id === ME ? me : { character: id, name: getCharacter(id).name }), over = isOver(t), now = stageOf(t), duel = over ? null : myDuel(t), champion = championOf(t);
  const beaten = STAGES.map((_, f) => (t.scores[f] && t.slots[f + 1].includes(ME) ? myDuel(t, f)?.rival : null)); // a quiénes les ganó la persona
  const people = t.slots[0].map((id) => {
    const last = reachOf(t, id) - 1, i = t.slots[last].indexOf(id), p = person(id), out = !!t.scores[last] && last < STAGES.length, top = last === STAGES.length;
    const [x, y] = seat(last, i), moved = fresh !== null && last > fresh && last > 0, score = out && t.scores[last][i >> 1], next = !!duel && (id === ME || id === duel.rival);
    const said = top ? 'ganó el Gran Torneo' : out ? `quedó fuera, ${count(score[i % 2])} contra ${score[1 - i % 2]}` : 'sigue en juego';
    return h('div.stand', {
      role: 'listitem', 'aria-label': `${p.name}: ${STAGES[Math.min(last, STAGES.length - 1)].name}, ${said}`, style: `${at([x, y])}${moved ? `;${at(seat(last - 1, t.slots[last - 1].indexOf(id)), '0')}` : ''}`, 'data-stage': last,
      class: `${id === ME ? 'me' : ''} ${out ? 'out' : ''} ${top ? 'top' : ''} ${next ? 'next' : ''} ${beaten.includes(id) ? 'beaten' : ''} ${moved ? 'moved' : ''} ${fresh !== null && out && last === fresh ? 'fell' : ''} ${y < -.1 ? 'up' : ''} ${x < -.1 ? 'over' : ''}`,
    }, h('span.stand-face', {}, avatar(p), beaten.includes(id) && h('i.beat', {}, icon('check'))), h('strong', {}, p.name));
  });
  // Los puestos que esperan a alguien, y los que quedaron vacíos porque su dueño avanzó.
  const free = STAGES.flatMap((_, f) => Array.from({ length: SIZE >> f }, (_, i) => { const id = t.slots[f]?.[i]; return (!id || t.slots[f + 1]?.includes(id)) && h('i.stand-free', { style: at(seat(f, i)), class: id === ME ? 'me' : '' }); }));
  const signs = NAMES.map((name, f) => h('span.stage-sign', { style: `--at:${f === STAGES.length - 1 ? .27 : WIDE[f]}`, class: `${f === now ? 'now' : ''} ${f === STAGES.length - 1 ? 'last' : ''}`, 'aria-hidden': 'true' }, name));
  return h('div.arena', { role: 'list', 'aria-label': 'Cuadro del Gran Torneo', class: champion ? 'ended' : '' }, h('div.arena-field', {}, ground(t, false), ground(t, true), free, signs, h('div.arena-cup', {}, cup('.big')), people));
}

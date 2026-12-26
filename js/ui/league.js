// Pantallas de la liga: próximo encuentro, resultados de la fecha y clasificación.
import { h } from './dom.js';
import { icon } from './icons.js';
import { avatar } from './card-view.js';
import { count } from './points.js';
import { confetti } from './finale.js';
import { LEVELS } from '../ai/levels.js';
import { DATES, ME, dateOf, isInverted, isOver, rivalsOf, standings, tablesOf } from '../engine/league.js';
import { getCharacter, portrait } from '../app/characters.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const PAST = 3; // fechas anteriores que se muestran de cada uno
const personOf = (id, me) => (id === ME ? me : { character: id, name: getCharacter(id).name });
const PLACES = ['primer', 'segundo', 'tercer'];
/** Lugar en una mesa: 1º suma tres, 2º suma uno. */
const medal = (place) => h('i.medal-place', { class: `m${place}`, 'aria-hidden': 'true' }, `${place}º`);
const joined = (names) => new Intl.ListFormat('es').format(names);

/** La tabla con los 33. moves: también cuántos lugares subió o bajó cada uno en la última fecha. La fila de la persona queda siempre a la vista. */
export function leagueTable(l, me, { moves = false } = {}) {
  const n = dateOf(l), table = standings(l), was = moves && n > 1 ? new Map(standings(l, n - 1).map((r) => [r.id, r.place])) : null;
  const next = isOver(l) ? [] : rivalsOf(l);
  return h('div.league-table', {},
    h('div.league-head', { 'aria-hidden': 'true' }, h('span', {}, 'Lugar'), h('span', {}, 'Jugador'), h('span.recent', {}, 'Últimas'), h('span', {}, 'Ganadas'), h('span', {}, 'Puntos')),
    h('ol', { tabindex: '0', 'aria-label': 'Clasificación' }, table.map((r) => {
      const p = personOf(r.id, me), up = was ? was.get(r.id) - r.place : 0;
      return h('li', { class: `${r.id === ME ? 'is-me' : ''} ${n && r.place <= 3 ? 'high' : ''}`, 'aria-label': `${r.place}º ${p.name}, ${count(r.points)}, ${r.wins} ganadas` },
        h('b.at', {}, String(r.place), up !== 0 && h('small', { class: up > 0 ? 'up' : 'down' }, `${up > 0 ? '▲' : '▼'}${Math.abs(up)}`)),
        h('span.named', {}, avatar(p), h('strong', {}, p.name), next.includes(r.id) && h('em', {}, 'Próximo rival')),
        h('span.recent', {}, r.form.slice(-PAST).map(medal)), h('span.wins', {}, String(r.wins)), h('b.pts', {}, String(r.points)));
    })));
}
/** Deja la fila de la persona al centro de la lista. */
function centerMe(root) {
  const list = root.querySelector('.league-table ol'), mine = list.querySelector('.is-me');
  list.scrollTop = mine.offsetTop - list.clientHeight / 2 + mine.offsetHeight / 2;
}

/** Quince puntos, uno por fecha: cómo salió la persona en las jugadas. */
const track = (l) => {
  const { form } = standings(l).find((r) => r.id === ME);
  return h('ol.date-track', { 'aria-label': `${form.length} de ${DATES} fechas jugadas` }, Array.from({ length: DATES }, (_, d) => h('li', { class: `${form[d] ? `m${form[d]}` : ''} ${d === form.length ? 'now' : ''}`, 'aria-label': `Fecha ${d + 1}: ${form[d] ? `${form[d]}º` : 'por jugar'}` }, String(d + 1))));
};
const actionRow = (actions) => h('div.tournament-actions', {}, actions.map((a) => h(`button.btn.big.${a.main ? 'solid' : 'soft'}`, { type: 'button', on: { click: a.go } }, a.icon && icon(a.icon), a.label)));
function show(root, screen) {
  root.replaceChildren(screen);
  screen.querySelector('.btn.solid').focus({ preventScroll: true, focusVisible: false });
}

const stars = (done) => done.length > 0 && h('p.won-stars', {}, h('b', {}, done.length > 1 ? 'Logros completos' : 'Logro completo'), done.map(({ name }) => h('span', {}, icon('star'), name)));
/** Cómo quedó la persona en la tabla, y a cuánto del primer lugar o de quien viene detrás. */
function standing(l, me) {
  const n = dateOf(l), table = standings(l), mine = table.find((r) => r.id === ME), before = n > 1 ? standings(l, n - 1).find((r) => r.id === ME).place : null, name = (r) => personOf(r.id, me).name;
  const [first, second] = table, moved = before === null ? 0 : before - mine.place;
  const step = moved ? `. ${moved > 0 ? 'Subiste' : 'Bajaste'} ${Math.abs(moved)} ${Math.abs(moved) === 1 ? 'lugar' : 'lugares'}` : '';
  if (mine.place > 1) return `Vas ${mine.place}º con ${count(mine.points)}${step}. ${first.points > mine.points ? `A ${count(first.points - mine.points)} de ${name(first)}, que va primero` : `Con los mismos puntos que ${name(first)}, que va primero`}`;
  return `Vas primero con ${count(mine.points)}. ${mine.points > second.points ? `${name(second)} te sigue a ${count(mine.points - second.points)}` : `${name(second)} tiene los mismos puntos`}`;
}

/** Al terminar una fecha: cómo salieron los demás encuentros y cómo queda la tabla. done: logros recién completados. */
export function showResults(root, { league: l, me, done = [], actions }) {
  const date = dateOf(l) - 1, [mine, ...others] = tablesOf(l, date), { place, points } = mine.find((x) => x.id === ME);
  const box = (t, own = false) => h('li', { class: own ? 'own' : '', 'aria-label': t.map((x) => `${x.place}º ${personOf(x.id, me).name}`).join(', ') }, t.map((x) => {
    const p = personOf(x.id, me);
    return h('div', { class: x.place === 1 ? 'winner' : '' }, h('span.pic', {}, avatar(p), medal(x.place)), h('strong', {}, p.name));
  }));
  const screen = h('section.tournament.league', {},
    h('header', {}, h('h1', { role: 'status' }, `Resultados de la fecha ${date + 1}`), h('p', {}, isOver(l) ? 'Se jugó la última fecha: la tabla ya no cambia' : standing(l, me)), stars(done)),
    h('div.league-body', {},
      h('section.encounters', {}, h('h2', {}, 'Los encuentros', h('small', {}, `Tu ${PLACES[place - 1]} lugar suma ${points}`)), h('ul', {}, box(mine, true), others.map((t) => box(t)))),
      h('section', {}, h('h2', {}, isOver(l) ? 'Clasificación final' : 'Clasificación', !isOver(l) && h('small', {}, date === DATES - 2 ? 'Queda 1 fecha' : `Quedan ${DATES - date - 1} fechas`)), leagueTable(l, me, { moves: true }))),
    actionRow(actions));
  show(root, screen);
  centerMe(screen);
}

/** El final de la liga: el podio de los tres primeros, los logros y la tabla. */
export function showEnding(root, { league: l, me, done = [], actions }) {
  const table = standings(l), mine = table.find((r) => r.id === ME), [first, second, third] = table, won = mine.place === 1, level = LEVELS[l.level].name;
  const fact = `${mine.wins} ${mine.wins === 1 ? 'fecha ganada' : 'fechas ganadas'}`, name = (r) => personOf(r.id, me).name;
  const line = won ? `${count(mine.points)} y ${fact}. ${name(second)} terminó segundo lugar, con ${second.points}` : `${name(first)} se lleva la liga con ${count(first.points)}. Tú sumaste ${mine.points}, con ${fact}`;
  const step = (r, at) => {
    const p = personOf(r.id, me), c = getCharacter(p.character);
    return h('li', { class: `p${at}`, style: `--c:${c.color}`, 'aria-label': `${r.place}º lugar: ${p.name}, ${count(r.points)}` },
      h('div.bust', {}, at === 1 && icon('crown'), h('img', { src: portrait(c.id), alt: '' })),
      h('div.plinth', {}, h('b', {}, `${r.place}º`), h('strong', {}, p.name), h('span', {}, count(r.points)), h('small', {}, `${r.wins} ganadas`)));
  };
  const screen = h('section.tournament.league.ending', {},
    h('header', {}, h('h1', { role: 'status' }, won ? `¡Ganaste la Liga ${level}!` : `Terminaste ${mine.place}º en la Liga ${level}`), h('p', {}, line), stars(done)),
    h('div.league-body', {}, h('ol.podium', {}, step(second, 2), step(first, 1), step(third, 3)), h('section', {}, h('h2', {}, 'Clasificación final'), leagueTable(l, me))),
    actionRow(actions));
  if (mine.place <= 3 && !calm.matches) screen.prepend(confetti(won ? 90 : 36));
  show(root, screen);
  centerMe(screen);
}

/** Antes de cada partida: los tres que se sientan, cómo van, sus fechas anteriores y qué dicen los rivales. */
export function showNext(root, { league: l, me, remarks, go, exit }) {
  const date = dateOf(l), table = standings(l), [left, right] = rivalsOf(l), inverted = isInverted(date);
  const card = (id) => {
    const p = personOf(id, me), r = table.find((x) => x.id === id), c = getCharacter(p.character), said = remarks.find((x) => x.id === id)?.text;
    const past = Array.from({ length: Math.min(PAST, date) }, (_, i) => date - 1 - i).map((d) => {
      const t = tablesOf(l, d).find((x) => x.some((y) => y.id === id)), { place } = t.find((x) => x.id === id);
      return h('li', { 'aria-label': `Fecha ${d + 1}: ${place}º` }, h('small', {}, `Fecha ${d + 1}`), medal(place), h('span', {}, `con ${joined(t.filter((x) => x.id !== id).map((x) => (x.id === ME ? 'contigo' : personOf(x.id, me).name)))}`.replace('con contigo', 'contigo').replace('y contigo', 'y tú')));
    });
    return h('article', { class: id === ME ? 'is-me' : '', style: `--c:${c.color}` },
      h('div.bust', {}, h('img', { src: portrait(c.id), alt: '' }), said && h('p.said', {}, said)),
      h('div.facts', {}, h('h2', {}, p.name), h('p', {}, date ? [h('b', {}, `${r.place}º`), ` · ${count(r.points)}`] : id === ME ? 'Tu primera fecha' : 'Su primera fecha'),
        past.length > 0 && h('ul', {}, past)));
  };
  show(root, h('section.tournament.league.next-match', {},
    h('header', {}, h('h1', {}, 'Próximo encuentro'), h('p', {}, `Fecha ${date + 1} de ${DATES} · Liga ${LEVELS[l.level].name}`), track(l)),
    h('div.trio', { style: `--past:${Math.min(PAST, date)}` }, card(left), card(ME), card(right)),
    h('p.about-date', {}, inverted ? [icon('steps'), 'Fecha invertida: las 8 rondas van de la más difícil a la más fácil'] : '8 rondas. El primer lugar suma 3 puntos y el segundo, 1'),
    actionRow([{ label: 'Continuar', main: true, go }, { label: 'Salir', icon: 'exit', go: exit }])));
}

/** La clasificación sobre el inicio. */
export function peekLeague(l, me) {
  const title = isOver(l) ? 'Clasificación final' : 'Clasificación';
  const dlg = h('dialog.peek.league', { 'aria-label': title },
    h('header', {}, h('h2', {}, title), h('p', {}, `Liga ${LEVELS[l.level].name} · ${dateOf(l)} de ${DATES} fechas jugadas`), track(l)),
    leagueTable(l, me, { moves: true }),
    h('p.about-date', {}, 'Primero suma 3 puntos y segundo, 1. Si empatan, va antes quien ganó más fechas.'),
    h('form', { method: 'dialog' }, h('button.btn.solid.big', { autofocus: true }, 'Volver')));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
  centerMe(dlg);
}

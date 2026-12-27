// Pantallas del tour: próximo encuentro, resultados de la fecha y clasificación.
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { avatar } from '../../../ui/card-view.js';
import { count } from '../../../ui/points.js';
import { confetti } from '../../../ui/finale.js';
import { LEVELS } from '../../../ai/levels.js';
import { TALLIES, tourTally } from '../../../engine/scoring.js';
import { DATES, ME, dateOf, isOver, rivalsOf, standings, tablesOf } from '../../../engine/league.js';
import { CITIES } from '../../../talk/cities.js';
import { getCharacter, portrait } from '../../../app/characters.js';
import { look } from '../../../tessa/poses.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** Nivel y puntaje del tour, como se nombran. */
const kind = (l) => `Nivel ${LEVELS[l.level].name} · Puntaje ${TALLIES[tourTally(l)].name}`;
const PAST = 3; // fechas anteriores que se muestran de cada uno
const personOf = (id, me) => (id === ME ? me : { character: id, name: getCharacter(id).name });
/** El fondo es la ciudad de esa fecha. */
const view = (date) => ({ style: `--city:url(../img/tour/${CITIES[date].id}.webp)` });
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
const actionRow = (actions) => h('div.tournament-actions', {}, actions.map((a) => h(`button.btn.big.${a.main ? 'solid' : 'soft'}`, { type: 'button', on: { click: a.go } }, a.icon && icon(a.icon), a.face && h('img', { src: a.face, alt: '' }), a.label)));
function show(root, screen) {
  root.replaceChildren(screen);
  screen.querySelector('.btn.solid').focus({ preventScroll: true, focusVisible: false });
}

const stars = (done) => done.length > 0 && h('p.won-stars', {}, h('b', {}, done.length > 1 ? 'Logros completos' : 'Logro completo'), done.map(({ name }) => h('span', {}, icon('star'), name)));
/** Al terminar una fecha: cómo salieron los demás encuentros y cómo queda la tabla. done: logros recién completados. */
export function showResults(root, { league: l, me, done = [], actions }) {
  const date = dateOf(l) - 1, [mine, ...others] = tablesOf(l, date), { place, points } = mine.find((x) => x.id === ME);
  const box = (t, own = false) => h('li', { class: own ? 'own' : '', 'aria-label': t.map((x) => `${x.place}º ${personOf(x.id, me).name}`).join(', ') }, t.map((x) => {
    const p = personOf(x.id, me);
    return h('div', { class: x.place === 1 ? 'winner' : '' }, h('span.pic', {}, avatar(p), medal(x.place)), h('strong', {}, p.name));
  }));
  const screen = h('section.tournament.league.in-city', view(date),
    h('header', {}, h('h1', { role: 'status' }, `Fecha ${date + 1} · ${CITIES[date].name}`), h('p', {}, 'Resultados'), stars(done)),
    h('div.league-body', {},
      h('section.encounters', {}, h('h2', {}, 'Los encuentros', h('small', {}, `Tu ${PLACES[place - 1]} lugar suma ${points}`)), h('ul', {}, box(mine, true), others.map((t) => box(t)))),
      h('section', {}, h('h2', {}, isOver(l) ? 'Clasificación final' : 'Clasificación', !isOver(l) && h('small', {}, date === DATES - 2 ? 'Queda 1 fecha' : `Quedan ${DATES - date - 1} fechas`)), leagueTable(l, me, { moves: true }))),
    actionRow(actions));
  show(root, screen);
  centerMe(screen);
}

/** El final del tour: el podio de los tres primeros, los logros y la tabla. */
export function showEnding(root, { league: l, me, done = [], actions }) {
  const table = standings(l), mine = table.find((r) => r.id === ME), [first, second, third] = table, won = mine.place === 1;
  const step = (r, at) => {
    const p = personOf(r.id, me), c = getCharacter(p.character);
    return h('li', { class: `p${at}`, style: `--c:${c.color}`, 'aria-label': `${r.place}º lugar: ${p.name}, ${count(r.points)}` },
      h('div.bust', {}, at === 1 && icon('crown'), h('img', { src: portrait(c.id), alt: '' })),
      h('div.plinth', {}, h('b', {}, `${r.place}º`), h('strong', {}, p.name), h('span', {}, count(r.points)), h('small', {}, `${r.wins} ganadas`)));
  };
  const screen = h('section.tournament.league.in-city.ending', view(DATES - 1),
    h('header', {}, h('h1', { role: 'status' }, won ? `¡Ganaste el Tour mundial!` : `Terminaste ${mine.place}º en el Tour mundial`), h('p', {}, `${count(mine.points)} y ${mine.wins} ${mine.wins === 1 ? 'fecha ganada' : 'fechas ganadas'}`), stars(done)),
    h('div.league-body', {}, h('ol.podium', {}, step(second, 2), step(first, 1), step(third, 3)), h('section', {}, h('h2', {}, 'Clasificación final'), leagueTable(l, me))),
    actionRow(actions));
  if (mine.place <= 3 && !calm.matches) screen.prepend(confetti(won ? 90 : 36));
  show(root, screen);
  centerMe(screen);
}

/** Antes de cada partida: tell vuelve a lo que contó Tessa. Los tres que se sientan, cómo van, sus fechas anteriores y qué dicen los rivales. */
export function showNext(root, { league: l, me, remarks, go, exit, tell }) {
  const date = dateOf(l), table = standings(l), [left, right] = rivalsOf(l);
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
  show(root, h('section.tournament.league.in-city.next-match', view(date),
    h('header', {}, h('h1', {}, `Fecha ${date + 1} · ${CITIES[date].name}`), h('p', {}, `Próximo encuentro · ${kind(l)}`), track(l)),
    h('div.trio', { style: `--past:${Math.min(PAST, date)}` }, card(left), card(ME), card(right)),
    actionRow([{ label: 'Continuar', main: true, go }, { label: 'Oír a Tessa', face: look('hola', CITIES[date].wear), go: tell }, { label: 'Salir', icon: 'exit', go: exit }])));
}

/** La clasificación sobre el inicio. */
export function peekLeague(l, me) {
  const title = isOver(l) ? 'Clasificación final' : 'Clasificación';
  const dlg = h('dialog.glance.league', { 'aria-label': title },
    h('header', {}, h('h2', {}, title), h('p', {}, `${kind(l)} · ${dateOf(l)} de ${DATES} fechas jugadas`), track(l)),
    leagueTable(l, me, { moves: true }),
    h('p.about-date', {}, 'Primero suma 3 puntos y segundo, 1. Si empatan, va antes quien ganó más fechas.'),
    h('form', { method: 'dialog' }, h('button.btn.solid.big', { autofocus: true }, 'Volver')));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
  centerMe(dlg);
}

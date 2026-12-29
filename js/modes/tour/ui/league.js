// Pantallas del tour: próximo encuentro, resultados de la fecha y clasificación.
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { avatar } from '../../../ui/card-view.js';
import { count } from '../../../ui/points.js';
import { ownMark } from '../../../ui/own-mark.js';
import { confetti } from '../../../ui/finale.js';
import { LEVELS } from '../../../ai/levels.js';
import { TALLIES, tourTally } from '../../../engine/scoring.js';
import { DATES, ME, dateOf, isOver, rivalsOf, standings, tablesOf } from '../../../engine/league.js';
import { stopsOf } from '../../../tessa/routes.js';
import { getCharacter, portrait } from '../../../people/characters.js';
import { look } from '../../../tessa/poses.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** Nivel y puntaje del tour, como se nombran. */
const kind = (l) => `Nivel ${LEVELS[l.level].name} · Puntaje ${TALLIES[tourTally(l)].name}`;
const PAST = 3; // fechas anteriores que se muestran de cada uno
const personOf = (id, me) => (id === ME ? me : { character: id, name: getCharacter(id).name });
/** El fondo es la ciudad de esa fecha. */
const view = (l, date) => ({ style: `--city:url(../img/tour/${stopsOf(l)[date].id}.webp)` });
const PLACES = ['Primer', 'Segundo', 'Tercer'];
const AROUND = 7; // quienes se ven de la tabla junto a la persona; los demás, en su ventana
/** Lugar en una mesa: 1º suma tres, 2º suma uno. */
const medal = (place) => h('i.medal-place', { class: `m${place}`, 'aria-hidden': 'true' }, `${place}º`);
const joined = (names) => new Intl.ListFormat('es').format(names);

/** La tabla con los 33. moves: también cuántos lugares subió o bajó cada uno en la última fecha. near: sólo quienes van cerca de la persona, y sin sus fechas anteriores. */
function leagueTable(l, me, { moves = false, near = false } = {}) {
  const n = dateOf(l), all = standings(l), from = Math.max(0, Math.min(all.length - AROUND, all.findIndex((r) => r.id === ME) - (AROUND >> 1))), table = near ? all.slice(from, from + AROUND) : all, was = moves && n > 1 ? new Map(standings(l, n - 1).map((r) => [r.id, r.place])) : null;
  const next = isOver(l) ? [] : rivalsOf(l);
  return h('div.league-table', { class: near ? 'near' : '' },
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
/** Una mesa de la fecha: los tres, del primero al último. */
const encounter = (t, me, own = false) => h('li', { class: own ? 'own' : '', 'aria-label': t.map((x) => `${x.place}º ${personOf(x.id, me).name}`).join(', ') }, t.map((x) => {
  const p = personOf(x.id, me);
  return h('div', { class: x.place === 1 ? 'winner' : '' }, h('span.pic', {}, avatar(p), medal(x.place)), h('strong', {}, p.name));
}));
/** Cuánto subió o bajó, dicho. */
function climb(l, place) {
  const n = dateOf(l), up = n > 1 ? standings(l, n - 1).find((r) => r.id === ME).place - place : null, by = Math.abs(up) === 1 ? 'un lugar' : `${Math.abs(up)} lugares`;
  return up === null ? '' : up > 0 ? `, subiste ${by}` : up < 0 ? `, bajaste ${by}` : ', el mismo lugar de antes';
}
/** Quién va primero y a cuánto está. */
function leaders(table, me) {
  const mine = table.find((r) => r.id === ME), tops = table.filter((r) => r.place === 1 && r !== mine), names = joined(tops.map((r) => personOf(r.id, me).name)), gap = table[0].points - mine.points;
  if (mine.place === 1) { const next = table.find((r) => r.id !== ME), more = mine.points - next.points; return tops.length ? 'Compartes el primer lugar' : more ? `Vas en primer lugar, con ${count(more)} más que ${personOf(next.id, me).name}` : 'Vas en primer lugar por tus fechas ganadas'; }
  const who = tops.length > 2 ? `Hay ${tops.length} en primer lugar` : `${names} ${tops.length > 1 ? 'van en primer lugar' : 'va en primer lugar'}`;
  return gap ? `${who}, a ${count(gap)} de ti` : `${who}, con tus mismos puntos`;
}

/** Al terminar una fecha: cómo le fue a la persona y cómo queda. Las otras mesas y la tabla entera se abren aparte. done: logros recién completados. */
export function showResults(root, { league: l, me, done = [], actions }) {
  const date = dateOf(l) - 1, [mine, ...others] = tablesOf(l, date), { place, points } = mine.find((x) => x.id === ME), table = standings(l), at = table.find((r) => r.id === ME).place;
  const more = (label, go) => h('button.btn.soft.more', { type: 'button', on: { click: go } }, label);
  const screen = h('section.tournament.league.in-city', view(l, date),
    h('header', {}, h('h1', { role: 'status' }, `Fecha ${date + 1} · ${stopsOf(l)[date].name}`), h('p', {}, 'Resultados'), stars(done)),
    h('div.league-body', {},
      h('section.encounters.my-table', {}, h('h2', {}, 'Tu mesa'), h('ul', {}, encounter(mine, me, true)),
        h('div.how-it-went', {}, h('p', {}, h('b', {}, `${PLACES[place - 1]} lugar`), points ? ` suma ${count(points)}` : ' no suma puntos'),
          h('p.climb', {}, h('b', {}, `${at}º`), h('span', {}, `de ${table.length}${climb(l, at)}`)), !isOver(l) && h('p', {}, leaders(table, me)), more(`Ver las otras ${others.length} mesas`, () => peekTables(l, me, others)))),
      h('section', {}, h('h2', {}, isOver(l) ? 'Clasificación final' : 'Clasificación', !isOver(l) && h('small', {}, date === DATES - 2 ? 'Queda 1 fecha' : `Quedan ${DATES - date - 1} fechas`)), leagueTable(l, me, { moves: true, near: true }), more(`Ver los ${table.length}`, () => peekLeague(l, me)))),
    actionRow(actions));
  show(root, screen);
  centerMe(screen);
}

/** Cómo salieron las demás mesas de la última fecha. */
function peekTables(l, me, tables) {
  const date = dateOf(l) - 1, title = 'Las otras mesas';
  glance(title, h('header', {}, h('h2', {}, title), h('p', {}, `Fecha ${date + 1} · ${stopsOf(l)[date].name}`)), h('section.encounters', {}, h('ul', {}, tables.map((t) => encounter(t, me)))));
}
function glance(title, ...parts) {
  const dlg = h('dialog.glance.league', { 'aria-label': title }, parts, h('form', { method: 'dialog' }, h('button.btn.solid.big', { autofocus: true }, 'Volver')));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
}

/** El final del tour: el podio de los tres primeros, si fue el mejor de la persona en ese nivel (was: el lugar que tenía), los logros y la tabla. */
export function showEnding(root, { league: l, me, done = [], actions }) {
  const table = standings(l), mine = table.find((r) => r.id === ME), [first, second, third] = table, won = mine.place === 1;
  const step = (r, at) => {
    const p = personOf(r.id, me), c = getCharacter(p.character);
    return h('li', { class: `p${at}`, style: `--c:${c.color}`, 'aria-label': `${r.place}º lugar: ${p.name}, ${count(r.points)}` },
      h('div.bust', {}, at === 1 && icon('crown'), h('img', { src: portrait(c.id), alt: '' })),
      h('div.plinth', {}, h('b', {}, `${r.place}º`), h('strong', {}, p.name), h('span', {}, count(r.points)), h('small', {}, `${r.wins} ganadas`)));
  };
  const screen = h('section.tournament.league.in-city.ending', view(l, DATES - 1),
    h('header', {}, h('h1', { role: 'status' }, won ? `¡Ganaste el Tour mundial!` : `Terminaste ${mine.place}º en el Tour mundial`), h('p', {}, `${count(mine.points)} y ${mine.wins} ${mine.wins === 1 ? 'fecha ganada' : 'fechas ganadas'}`),
      ownMark(mine.place < l.was && { big: `Tu mejor tour en ${LEVELS[l.level].name}`, rest: `. Antes, ${l.was}º` }), stars(done)),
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
  show(root, h('section.tournament.league.in-city.next-match', view(l, date),
    h('header', {}, h('h1', {}, `Fecha ${date + 1} · ${stopsOf(l)[date].name}`), h('p', {}, `Próximo encuentro · ${kind(l)}`), track(l)),
    h('div.trio', { style: `--past:${Math.min(PAST, date)}` }, card(left), card(ME), card(right)),
    actionRow([{ label: `Jugar en ${stopsOf(l)[date].name}`, main: true, go }, { label: 'Oír a Tessa', face: look('hola', stopsOf(l)[date].wear), go: tell }, { label: 'Salir', icon: 'exit', go: exit }])));
}

/** La clasificación sobre el inicio. */
export function peekLeague(l, me) {
  const title = isOver(l) ? 'Clasificación final' : 'Clasificación';
  centerMe(glance(title, h('header', {}, h('h2', {}, title), h('p', {}, `${kind(l)} · ${dateOf(l)} de ${DATES} fechas jugadas`), track(l)),
    leagueTable(l, me, { moves: true }),
    h('p.about-date', {}, 'Primero suma 3 puntos y segundo, 1. Si empatan, va antes quien ganó más fechas.')));
}

// En el inicio, la sección de quién juega en el modo elegido: los rivales y sus puestos; en Parejas, los dos equipos; en el torneo y el tour, donde nadie se elige, sus logros.
import { h } from './dom.js';
import { icon } from './icons.js';
import { count } from './points.js';
import { featRow } from './feats.js';
import { crown, rivalPicker, starRow } from './rival-picker.js';
import { byDuel, byLeague, SCORING } from '../engine/scoring.js';
import { LEVELS } from '../ai/levels.js';
import { STAGES } from '../engine/rules.js';
import { getAvatar, getCharacter, portrait } from '../people/characters.js';
import { guestHint } from '../rewards/guests.js';
import { countFeats, countLeague, listFeats, listLeague, TOTAL_FEATS, WON } from '../rewards/feats.js';
import { inPairs, MATE_AT } from '../save/setups.js';
import { countStars, isMastered, TOTAL_STARS } from '../rewards/stars.js';
import { nextIn } from '../rewards/unlocks.js';
import { TESSA_ID } from '../tessa/index.js';

/**
 * s: los ajustes, que aquí sólo se leen. won: { stars, reach, feats, kept, guests }, lo ganado (app/trophies.js); fresh: lo recién ganado. league: en qué va el tour, y onTable abre su tabla. visit: la visita de Tessa (js/tessa): si está hoy, puede ser la pareja.
 * onCast(cast): se cambió a alguien. onMe(): tocaron a la persona. Devuelve { element, picker: la pantalla para elegir, paint() al cambiar de modo, me() si cambió la persona }.
 */
export function rosterSection(s, { stars, reach, feats, kept, guests, fresh, league, visit, onTable, onCast, onMe }) {
  const picker = rivalPicker(), title = h('h2'), about = h('p'), tally = h('p.star-count'), chairs = h('div.chairs');
  const won = () => stars[s.scoring], here = (w) => w.scoring === s.scoring;
  /** Quiénes se ven sentados: si hoy se eligió a Tessa, ocupa el puesto de la pareja sin borrar a la de siempre. */
  const cast = () => (inPairs(s.scoring) && visit.seated ? s.cast.with(MATE_AT, TESSA_ID) : s.cast);

  // ── Puestos: tocar uno abre la pantalla con todos; nadie se repite ──────

  const isFresh = (star) => fresh.some((w) => here(w) && Object.entries(star).every(([k, v]) => w[k] === v));
  /** just: puesto recién cambiado, que entra con una animación. what: cómo se nombra lo que ocupa; sólo a un rival se le gana la estrella del nivel elegido, así que a la pareja no se le marca. */
  const chair = (i, just, what = 'rival') => {
    const id = cast()[i], c = id && getCharacter(id), open = { type: 'button', 'data-at': i, 'aria-label': c ? `${c.name}. Cambiar ${what}` : `Nadie. Elegir ${what}`, on: { click: () => change(i, what) } };
    if (!c) return h('button.chair.free', open, icon('plus'), h('strong', {}, 'Nadie'));
    if (id === TESSA_ID) return h('button.chair.visitor', { ...open, style: `--c:${c.color}`, class: i === just ? 'just' : '' }, h('img', { src: portrait(id), alt: '' }), h('span.change', { 'aria-hidden': 'true' }, icon('swap')), h('strong', {}, c.name), h('span.today', {}, 'Sólo hoy'));
    return h('button.chair', { ...open, style: `--c:${c.color}`, class: i === just ? 'just' : '' }, h('img', { src: portrait(id), alt: '' }), h('span.change', { 'aria-hidden': 'true' }, icon('swap')), h('strong', {}, c.name),
      isMastered(won(), id) && crown(), starRow(won()[id], (level) => `${level === s.level && what === 'rival' ? 'now' : ''} ${isFresh({ id, level }) ? 'fresh' : ''}`));
  };
  const you = () => {
    const c = getAvatar(s.avatar);
    return h('button.chair.you', { type: 'button', style: `--c:${c.color}`, 'aria-label': 'Tú. Cambiar nombre o avatar', on: { click: onMe } }, h('img', { src: portrait(c.id), alt: '' }), h('strong', {}, s.name.trim() || 'Tú'));
  };
  const change = async (i, what) => {
    const id = await picker.ask(cast(), i, { what, visitor: what === 'pareja' && visit.here ? TESSA_ID : null, free: !inPairs(s.scoring), swap: inPairs(s.scoring) ? (at) => (at === MATE_AT ? 'Tu pareja' : 'Tu rival') : null });
    if (id === undefined) return;
    fresh = [];
    if (what === 'pareja' && (visit.seated || id === TESSA_ID)) visit.seat(id === TESSA_ID);
    if (id !== TESSA_ID) onCast(s.cast.map((x, at, all) => (at === i ? id : id && x === id ? all[i] : x))); // si ya estaba en la mesa, cambian de puesto
    paintSeats(i);
    chairs.querySelector(`[data-at="${i}"]`).focus({ preventScroll: true, focusVisible: false });
  };
  function paintSeats(just = null) {
    const n = countStars(won()), next = nextIn(s.scoring, won(), kept), pairs = inPairs(s.scoring), who = pairs ? 'personaje' : 'rival';
    title.textContent = pairs ? 'Dos contra dos' : 'Tus rivales';
    tally.setAttribute('aria-label', `${n} de ${TOTAL_STARS} estrellas ganadas`);
    about.textContent = next ? `${next > 1 ? `Faltan ${next} estrellas` : 'Falta 1 estrella'} para otro ${who}` : 'Ya están todos abiertos';
    tally.replaceChildren(icon('star'), h('b', {}, String(n)), ` de ${TOTAL_STARS}`);
    chairs.classList.toggle('halves', pairs);
    if (!pairs) return chairs.replaceChildren(...s.cast.map((_, i) => chair(i, just)));
    const side = (name, ...two) => h('div.pair-up', {}, h('h3', {}, name), h('div.chairs.two', {}, two));
    chairs.replaceChildren(side('Tu pareja', you(), chair(MATE_AT, just, 'pareja')), side('Rivales', ...s.cast.flatMap((_, i) => (i === MATE_AT ? [] : [chair(i, just)]))));
  }

  // ── Logros ──────────────────────────────────────────────────────────────

  const tableButton = () => h('button.opener.to-table', { type: 'button', disabled: !league, on: { click: onTable } }, icon('league'),
    h('span', {}, h('strong', {}, 'Ver clasificación'), h('small', {}, !league ? 'Empieza un tour para entrar a la tabla' : league.over ? `Terminaste ${league.place}º, nivel ${league.level}` : league.played ? `Vas ${league.place}º con ${count(league.points)}` : `${league.where}: aún sin puntos`)));
  /** Arriba, cuántos hay y cuánto falta jugar para otro rival; si ya están todos, en el torneo, hasta dónde se ha llegado en el nivel elegido. En el tour, abajo, su tabla. */
  function paintFeats() {
    const inLeague = byLeague(s.scoring), n = inLeague ? 0 : reach[s.level], done = inLeague ? countLeague(feats) : countFeats(feats);
    title.textContent = `Logros del ${SCORING[s.scoring].short ?? SCORING[s.scoring].name}`;
    chairs.classList.remove('halves');
    chairs.replaceChildren(h('ul', {}, (inLeague ? listLeague(feats) : listFeats(feats)).map((x) => featRow(x, fresh.flatMap((w) => (w.feat === x.id ? w.lit : []))))), inLeague ? tableButton() : '');
    tally.setAttribute('aria-label', `${done} de ${TOTAL_FEATS} logros, cada uno da una estrella`);
    about.textContent = guestHint(guests, s.scoring) ?? (n && n !== WON ? `Tu mejor torneo en ${LEVELS[s.level].name}: ${STAGES[n - 1].name.toLowerCase()}` : 'Cada uno da una estrella');
    tally.replaceChildren(icon('star'), h('b', {}, String(done)), ` de ${TOTAL_FEATS}`);
  }

  const byFeats = () => byDuel(s.scoring) || byLeague(s.scoring);
  const paint = () => {
    chairs.classList.toggle('feats', byFeats());
    if (byFeats()) return paintFeats();
    picker.paint(s.scoring, won(), kept, fresh.filter((w) => here(w) && w.opened).map((w) => w.opened));
    paintSeats();
  };
  paint();

  return {
    element: h('section', {}, h('div.roster-head', {}, h('div', {}, title, about), tally), chairs), picker: picker.element,
    paint: () => { fresh = []; paint(); },
    me: () => { if (inPairs(s.scoring)) paintSeats(); },
  };
}

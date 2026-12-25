// Pantalla de inicio: el modo (con sus rondas y su nivel), los rivales, quien juega y la música.
import { h } from './dom.js';
import { icon } from './icons.js';
import { RELEASE } from '../app/release.js';
import { showOffline } from '../app/offline.js';
import { LEVELS } from '../ai/levels.js';
import { byDuel, SCORING } from '../engine/scoring.js';
import { SIZE } from '../engine/tournament.js';
import { STAGES } from '../engine/rules.js';
import { avatar, picture } from './card-view.js';
import { keyToCard } from '../engine/cards.js';
import { nextIn } from '../app/unlocks.js';
import { countStars, isMastered, reachStars, totalStars, TOTAL_STARS, WON } from '../app/stars.js';
import { firstRival, setupOf } from '../app/setups.js';
import { modeButton } from './game-mode.js';
import { profileButton } from './profile.js';
import { deckButton } from './deck-picker.js';
import { musicButton } from './music-player.js';
import { rivalPicker, starRow, crown } from './rival-picker.js';
import { CHARACTERS, getAvatar, getCharacter, portrait } from '../app/characters.js';

/** stars: estrellas de cada modo por rival. reach: hasta dónde se llegó en el torneo, por nivel. kept: rivales y mazos que ya se abrieron. saves: lo guardado de cada modo, { label, faces } o null. */
export function renderMenu(root, { settings: s, stars, reach, kept, fresh, saves, onChange, onStart, onResume }) {
  const update = (patch) => { Object.assign(s, patch); onChange(s); };

  // Cada modo guarda su propia partida: al cambiar de modo cambian los botones.
  const go = h('div.go');
  const paintGo = () => {
    const save = saves[s.scoring];
    if (!save) return go.replaceChildren(h('button.btn.solid.big', { type: 'submit' }, 'Jugar'));
    go.replaceChildren(
      h('button.btn.solid.big.resume', { type: 'button', on: { click: onResume } },
        h('span', {}, h('strong', {}, 'Continuar'), h('small', {}, save.label)),
        h('span.faces', { 'aria-hidden': 'true' }, save.faces.map((p) => avatar(p) ?? ''))),
      h('button.btn.soft.big', { type: 'submit' }, byDuel(s.scoring) ? 'Nuevo torneo' : 'Nueva partida'));
  };
  paintGo();

  // Rivales: tres puestos. Tocar uno abre la pantalla con todos; nunca se repiten. Todo sale del modo elegido: los rivales, su color y sus estrellas.
  const won = () => stars[s.scoring] ?? null;
  const isFresh = (star) => fresh.some((w) => w.scoring === s.scoring && Object.entries(star).every(([k, v]) => w[k] === v));
  const picker = rivalPicker();
  const paintPicker = () => picker.paint(s.scoring, won(), kept, fresh.filter((w) => w.scoring === s.scoring && w.opened).map((w) => w.opened));
  paintPicker();
  const title = h('h2'), tally = h('p.star-count'), chairs = h('div.chairs');
  const chair = (id, i, just, ...extra) => {
    const c = id && getCharacter(id), open = { type: 'button', 'aria-label': c ? `${c.name}. Cambiar rival` : 'Nadie. Elegir rival', on: { click: () => change(i) } };
    if (!c) return h('button.chair.free', open, icon('plus'), h('strong', {}, 'Nadie'));
    return h('button.chair', { ...open, style: `--c:${c.color}`, class: just ? 'just' : '' }, h('img', { src: portrait(id), alt: '' }), h('span.change', { 'aria-hidden': 'true' }, icon('swap')), h('strong', {}, c.name), extra);
  };
  /** Torneo: se elige con quién se parte; los demás salen al azar. Arriba, sus cuatro estrellas y hasta dónde se ha llegado en el nivel elegido. */
  const paintDuel = (just) => {
    const first = firstRival(s);
    chairs.replaceChildren(chair(first, s.cast.indexOf(first), just !== null),
      h('div.draw', {},
        h('div.crowd', { 'aria-hidden': 'true' }, CHARACTERS.filter((c) => c.id !== first).slice(0, SIZE - 2).map(({ id }) => avatar({ character: id }))),
        h('p', {}, icon('lock'), h('strong', {}, `Y otros ${SIZE - 2} al azar`))));
    const n = reach[s.level], levels = Object.keys(LEVELS);
    tally.setAttribute('aria-label', `${reachStars(reach)} de ${levels.length} torneos ganados, uno por nivel`);
    tally.replaceChildren(h('small', {}, n && n !== WON ? `Mejor: ${STAGES[n - 1].name.toLowerCase()}` : ''),
      starRow(levels.filter((l) => reach[l] === WON), (level) => `${level === s.level ? 'now' : ''} ${isFresh({ level }) ? 'fresh' : ''}`));
  };
  /** just: puesto recién cambiado, que entra con una animación. */
  const paint = (just = null) => {
    const duel = byDuel(s.scoring);
    chairs.classList.toggle('one', duel);
    title.textContent = duel ? 'Tu primer rival' : 'Tus rivales';
    if (duel) return paintDuel(just);
    const n = countStars(won()), next = nextIn(s.scoring, won(), kept);
    tally.setAttribute('aria-label', `${n} de ${TOTAL_STARS} estrellas ganadas${next ? `. Con ${next} más se abre otro rival` : ''}`);
    tally.replaceChildren(next ? h('small', {}, `${next > 1 ? `Faltan ${next}` : 'Falta 1'} para otro rival`) : '', icon('star'), h('b', {}, String(n)), ` de ${TOTAL_STARS}`);
    chairs.replaceChildren(...s.cast.map((id, i) => chair(id, i, i === just, id && [isMastered(won(), id) && crown(),
      starRow(won()[id], (level) => `${level === s.level ? 'now' : ''} ${isFresh({ id, level }) ? 'fresh' : ''}`)])));
  };
  const change = async (i) => {
    const duel = byDuel(s.scoring), id = await picker.ask(duel ? s.cast.map((x, at) => (at === i ? x : null)) : s.cast, i);
    if (id === undefined) return;
    fresh = [];
    update({ cast: duel ? [id, null, null] : s.cast.map((x, at) => (at === i ? id : x)) });
    paint(i);
    chairs.children[duel ? 0 : i].focus({ preventScroll: true, focusVisible: false });
  };
  paint();

  // Modo: puntuación, largo de la partida y nivel de toda la mesa. Cada uno tiene sus estrellas y recuerda lo que se eligió en él.
  const mode = modeButton(s, (patch) => {
    update(patch.scoring ? setupOf(s, patch.scoring) : patch);
    if (patch.length) return;
    fresh = [];
    paint();
    if (patch.scoring) { paintPicker(); paintGo(); }
  }, (id) => (byDuel(id) ? reachStars(reach) : countStars(stars[id])));

  s.avatar = getAvatar(s.avatar).id;

  // El abanico de la portada muestra el mazo elegido.
  const fan = h('div.fan', { 'aria-hidden': 'true' });
  const paintFan = () => fan.replaceChildren(...[9, 10, 11, 12, 52].map((k) => picture(keyToCard(k < 52 ? k + 13 : k))));
  paintFan();
  const deck = deckButton(s, totalStars(stars, reach), kept.mazos, (patch) => { update(patch); paintFan(); });

  const offline = h('span');
  root.replaceChildren(h('form.menu', { on: { submit: (e) => { e.preventDefault(); onStart(); } } },
    h('div.cover', {},
      fan,
      h('h1', {}, 'Carioca'),
      mode,
      go,
      h('p.version', {}, `Versión ${RELEASE}`, offline)),
    h('div.setup', {},
      h('section', {}, h('div.roster-head', {}, title, tally), chairs),
      h('div.duo', {}, profileButton(s, update), deck, musicButton(s, update)))), picker.element);
  showOffline(offline);
}

// Pantalla de inicio: el modo (con su nivel), los rivales, quien juega y la música.
import { h } from './dom.js';
import { icon } from './icons.js';
import { RELEASE } from '../app/release.js';
import { showOffline } from '../app/offline.js';
import { byDuel, byLeague, SCORING } from '../engine/scoring.js';
import { STAGES } from '../engine/rules.js';
import { avatar, picture } from './card-view.js';
import { keyToCard } from '../engine/cards.js';
import { nextIn } from '../app/unlocks.js';
import { countStars, isMastered, totalStars, TOTAL_STARS } from '../app/stars.js';
import { countFeats, countLeague, listFeats, listLeague, TOTAL_FEATS, WON } from '../app/feats.js';
import { setupOf } from '../app/setups.js';
import { count } from './points.js';
import { modeButton } from './game-mode.js';
import { profileButton } from './profile.js';
import { deckButton } from './deck-picker.js';
import { musicButton } from './music-player.js';
import { featRow } from './feats.js';
import { rivalPicker, starRow, crown } from './rival-picker.js';
import { CHARACTERS, getAvatar, getCharacter, portrait } from '../app/characters.js';

/** stars: estrellas de cada modo por rival. reach y feats: hasta dónde se llegó en el torneo, por nivel, y lo ganado (feats.js). kept: rivales y mazos que ya se abrieron. saves: lo guardado de cada modo, { label, faces } o null. league: en qué va la liga (describe, league-run.js) o null; onTable abre su tabla. */
export function renderMenu(root, { settings: s, stars, reach, feats, kept, fresh, saves, league, onChange, onStart, onResume, onTable }) {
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
      h('button.btn.soft.big', { type: 'submit' }, byDuel(s.scoring) ? 'Nuevo torneo' : byLeague(s.scoring) ? 'Nueva liga' : 'Nueva partida'));
  };
  paintGo();

  // Rivales: tres puestos. Tocar uno abre la pantalla con todos; nunca se repiten. Todo sale del modo elegido: los rivales, su color y sus estrellas.
  const won = () => stars[s.scoring];
  const isFresh = (star) => fresh.some((w) => w.scoring === s.scoring && Object.entries(star).every(([k, v]) => w[k] === v));
  const picker = rivalPicker();
  const byFeats = () => byDuel(s.scoring) || byLeague(s.scoring); // modos en que los rivales no se eligen
  const paintPicker = () => byFeats() || picker.paint(s.scoring, won(), kept, fresh.filter((w) => w.scoring === s.scoring && w.opened).map((w) => w.opened));
  paintPicker();
  const title = h('h2'), tally = h('p.star-count'), chairs = h('div.chairs');
  const chair = (id, i, just, ...extra) => {
    const c = id && getCharacter(id), open = { type: 'button', 'aria-label': c ? `${c.name}. Cambiar rival` : 'Nadie. Elegir rival', on: { click: () => change(i) } };
    if (!c) return h('button.chair.free', open, icon('plus'), h('strong', {}, 'Nadie'));
    return h('button.chair', { ...open, style: `--c:${c.color}`, class: just ? 'just' : '' }, h('img', { src: portrait(id), alt: '' }), h('span.change', { 'aria-hidden': 'true' }, icon('swap')), h('strong', {}, c.name), extra);
  };
  /** Torneo y liga: los rivales no se eligen, así que en vez de los puestos van sus logros. Arriba, cuántos hay y, en el torneo, hasta dónde se ha llegado en el nivel elegido. En la liga, abajo, su tabla. */
  const paintFeats = () => {
    const inLeague = byLeague(s.scoring), n = inLeague ? 0 : reach[s.level], done = inLeague ? countLeague(feats) : countFeats(feats);
    chairs.replaceChildren(h('ul', {}, (inLeague ? listLeague(feats) : listFeats(feats)).map((x) => featRow(x, fresh.flatMap((w) => (w.feat === x.id ? w.lit : []))))), inLeague ? tableButton() : '');
    tally.setAttribute('aria-label', `${done} de ${TOTAL_FEATS} logros, cada uno da una estrella`);
    tally.replaceChildren(n && n !== WON ? h('small', {}, `Mejor: ${STAGES[n - 1].name.toLowerCase()}`) : '', icon('star'), h('b', {}, String(done)), ` de ${TOTAL_FEATS}`);
  };
  const tableButton = () => h('button.opener.to-table', { type: 'button', disabled: !league, on: { click: onTable } }, icon('league'),
    h('span', {}, h('strong', {}, 'Ver clasificación'), h('small', {}, !league ? 'Empieza una liga para entrar a la tabla' : league.over ? `Terminaste ${league.place}º en la liga ${league.level}` : league.played ? `Vas ${league.place}º con ${count(league.points)}` : `${league.where}: aún sin puntos`)));
  /** just: puesto recién cambiado, que entra con una animación. */
  const paint = (just = null) => {
    chairs.classList.toggle('feats', byFeats());
    title.textContent = byFeats() ? 'Logros' : 'Tus rivales';
    if (byFeats()) return paintFeats();
    const n = countStars(won()), next = nextIn(s.scoring, won(), kept);
    tally.setAttribute('aria-label', `${n} de ${TOTAL_STARS} estrellas ganadas${next ? `. Con ${next} más se abre otro rival` : ''}`);
    tally.replaceChildren(next ? h('small', {}, `${next > 1 ? `Faltan ${next}` : 'Falta 1'} para otro rival`) : '', icon('star'), h('b', {}, String(n)), ` de ${TOTAL_STARS}`);
    chairs.replaceChildren(...s.cast.map((id, i) => chair(id, i, i === just, id && [isMastered(won(), id) && crown(),
      starRow(won()[id], (level) => `${level === s.level ? 'now' : ''} ${isFresh({ id, level }) ? 'fresh' : ''}`)])));
  };
  const change = async (i) => {
    const id = await picker.ask(s.cast, i);
    if (id === undefined) return;
    fresh = [];
    update({ cast: s.cast.map((x, at) => (at === i ? id : x)) });
    paint(i);
    chairs.children[i].focus({ preventScroll: true, focusVisible: false });
  };
  paint();

  // Modo: puntuación y nivel de toda la mesa. Cada uno tiene sus estrellas y recuerda lo que se eligió en él.
  const mode = modeButton(s, (patch) => {
    update(patch.scoring ? setupOf(s, patch.scoring) : patch);
    fresh = [];
    paint();
    if (patch.scoring) { paintPicker(); paintGo(); }
  }, (id) => (byDuel(id) ? countFeats(feats) : byLeague(id) ? countLeague(feats) : countStars(stars[id])));

  s.avatar = getAvatar(s.avatar).id;

  // El abanico de la portada muestra el mazo elegido.
  const fan = h('div.fan', { 'aria-hidden': 'true' });
  const paintFan = () => fan.replaceChildren(...[9, 10, 11, 12, 52].map((k) => picture(keyToCard(k < 52 ? k + 13 : k))));
  paintFan();
  const deck = deckButton(s, totalStars(stars, feats), kept.mazos, (patch) => { update(patch); paintFan(); });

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

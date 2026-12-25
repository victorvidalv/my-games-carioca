// Pantalla de inicio: los tres puestos de rivales, el nivel de la mesa, el modo, quien juega y la música.
import { h } from './dom.js';
import { icon } from './icons.js';
import { RELEASE } from '../app/release.js';
import { LEVELS } from '../ai/levels.js';
import { SCORING } from '../engine/scoring.js';
import { avatar, picture } from './card-view.js';
import { keyToCard } from '../engine/cards.js';
import { countStars, isMastered, TOTAL_STARS } from '../app/stars.js';
import { modeButton } from './game-mode.js';
import { profileButton } from './profile.js';
import { musicButton } from './music-player.js';
import { segmented } from './segmented.js';
import { rivalPicker, starRow, crown } from './rival-picker.js';
import { getAvatar, getCharacter, portrait } from '../app/characters.js';

export function renderMenu(root, { settings: s, stars, fresh, saves, onChange, onStart, onResume }) {
  const update = (patch) => { Object.assign(s, patch); onChange(s); };

  // Cada modo guarda su propia partida: al cambiar de modo cambian los botones.
  const go = h('div.go');
  const paintGo = () => {
    const state = saves[s.scoring]?.game.state;
    if (!state) return go.replaceChildren(h('button.btn.solid.big', { type: 'submit' }, 'Jugar'));
    go.replaceChildren(
      h('button.btn.solid.big.resume', { type: 'button', on: { click: onResume } },
        h('span', {}, h('strong', {}, 'Continuar'), h('small', {}, `Ronda ${state.roundIndex + 1} de ${state.rounds.length}`)),
        h('span.faces', { 'aria-hidden': 'true' }, state.players.filter((p) => p.cpu).map((p) => avatar(p) ?? ''))),
      h('button.btn.soft.big', { type: 'submit' }, 'Nueva partida'));
  };
  paintGo();

  // Rivales: tres puestos. Tocar uno abre la pantalla con todos; nunca se repiten.
  const won = () => stars[s.scoring];
  const picker = rivalPicker();
  const chairs = h('div.chairs');
  const paint = (just = null) => {
    chairs.replaceChildren(...s.cast.map((id, i) => {
      const c = id && getCharacter(id), open = { type: 'button', 'aria-label': c ? `${c.name}. Cambiar rival` : 'Nadie. Elegir rival', on: { click: () => change(i) } };
      if (!c) return h('button.chair.free', open, icon('plus'), h('strong', {}, 'Nadie'));
      return h('button.chair', { ...open, style: `--c:${c.color}`, class: i === just ? 'just' : '' }, h('img', { src: portrait(id), alt: '' }),
        isMastered(won(), id) && crown(), h('strong', {}, c.name),
        starRow(won()[id], (level) => `${level === s.level ? 'now' : ''} ${fresh.some((w) => w.id === id && w.level === level && w.scoring === s.scoring) ? 'fresh' : ''}`));
    }));
  };
  const change = async (i) => {
    const id = await picker.ask(s.cast, i, won());
    if (id === undefined) return;
    fresh = [];
    update({ cast: s.cast.map((x, at) => (at === i ? id : x)) });
    paint(i);
    chairs.children[i].focus({ preventScroll: true, focusVisible: false });
  };
  paint();

  // Nivel de toda la mesa, y modo: largo de la partida y puntuación. Cada puntuación tiene sus estrellas.
  const ids = Object.keys(LEVELS);
  const levels = segmented('level', 'Nivel de los rivales', s.level, ids.map((id, n) => ({ id, body: [h('i.bars', { 'aria-hidden': 'true' }, ids.map((_, k) => h('b', { class: k <= n ? 'on' : '' }))), h('strong', {}, LEVELS[id].name)] })),
    (id) => { fresh = []; update({ level: id }); paint(); });
  const counters = h('div.star-counts');
  const count = () => counters.replaceChildren(...Object.keys(SCORING).map((id) => {
    const n = countStars(stars[id]);
    return h(`p.star-count.${id}`, { class: id === s.scoring ? 'on' : '', 'aria-label': `${SCORING[id].name}: ${n} de ${TOTAL_STARS} estrellas ganadas` }, icon('star'), h('b', {}, String(n)), ` de ${TOTAL_STARS}`);
  }));
  count();
  const mode = modeButton(s, (patch) => { update(patch); if (patch.scoring) { fresh = []; paint(); picker.paint(); count(); paintGo(); } });

  s.avatar = getAvatar(s.avatar).id;

  root.replaceChildren(h('form.menu', { on: { submit: (e) => { e.preventDefault(); onStart(); } } },
    h('div.cover', {},
      h('div.fan', { 'aria-hidden': 'true' }, [9, 10, 11, 12, 52].map((k) => picture(keyToCard(k < 52 ? k + 13 : k)))),
      h('h1', {}, 'Carioca'),
      mode,
      go,
      h('p.version', {}, `Versión ${RELEASE}`)),
    h('div.setup', {},
      h('section', {}, h('div.roster-head', {}, h('h2', {}, 'Tus rivales'),
        counters), chairs),
      levels,
      h('div.duo', {}, profileButton(s, update), musicButton(s, update)))), picker.element);
}

// Pantalla de inicio: los tres puestos de rivales, el nivel de la mesa, el modo, quien juega y la música.
import { h } from './dom.js';
import { icon } from './icons.js';
import { RELEASE } from '../app/release.js';
import { LEVELS } from '../ai/levels.js';
import { byDuel, SCORING } from '../engine/scoring.js';
import { SIZE } from '../engine/tournament.js';
import { STAGES } from '../engine/rules.js';
import { avatar, picture } from './card-view.js';
import { keyToCard } from '../engine/cards.js';
import { countStars, isMastered, reachStars, TOTAL_STARS, WON } from '../app/stars.js';
import { modeButton } from './game-mode.js';
import { profileButton } from './profile.js';
import { musicButton } from './music-player.js';
import { segmented } from './segmented.js';
import { rivalPicker, starRow, crown } from './rival-picker.js';
import { CHARACTERS, getAvatar, getCharacter, headshot, portrait } from '../app/characters.js';

/** stars: estrellas de cada modo por rival. reach: hasta dónde se llegó en el torneo, por nivel. saves: lo guardado de cada modo, { label, faces } o null. */
export function renderMenu(root, { settings: s, stars, reach, fresh, saves, onChange, onStart, onResume }) {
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

  // Rivales: tres puestos. Tocar uno abre la pantalla con todos; nunca se repiten.
  const won = () => stars[s.scoring];
  const picker = rivalPicker();
  const chairs = h('div.chairs');
  // En el torneo no se eligen: se ve que son al azar y hasta dónde se ha llegado en cada nivel.
  const title = h('h2');
  const paintDraw = () => {
    title.textContent = 'El torneo';
    chairs.replaceChildren(h('div.draw', {},
      h('div.crowd', { 'aria-hidden': 'true' }, CHARACTERS.map((c) => h('span.avatar', { style: `--c:${c.color}` }, h('img', { src: headshot(c.id), alt: '' })))),
      h('p.locked', {}, icon('lock'), h('strong', {}, `${SIZE - 1} rivales al azar`)),
      h('ol.reached', {}, Object.keys(LEVELS).map((id) => {
        const n = reach[id], won = n === WON;
        return h('li', { class: `${id === s.level ? 'now' : ''} ${won ? 'won' : ''} ${fresh.some((w) => w.level === id && w.scoring === s.scoring) ? 'fresh' : ''}`, 'aria-label': `${LEVELS[id].name}: ${won ? 'torneo ganado' : n ? `llegaste a ${STAGES[n - 1].at}` : 'sin jugar'}` },
          icon('star'), h('strong', {}, LEVELS[id].name), h('small', {}, won ? '¡Ganado!' : n ? STAGES[n - 1].name : 'Sin jugar'));
      }))));
  };
  const paint = (just = null) => {
    chairs.classList.toggle('one', byDuel(s.scoring));
    if (byDuel(s.scoring)) return paintDraw();
    title.textContent = 'Tus rivales';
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
    const [n, all] = byDuel(id) ? [reachStars(reach), Object.keys(LEVELS).length] : [countStars(stars[id]), TOTAL_STARS];
    return h(`p.star-count.${id}`, { class: id === s.scoring ? 'on' : '', 'aria-label': `${SCORING[id].name}: ${n} de ${all} estrellas ganadas` }, icon('star'), h('b', {}, String(n)), h('span', {}, ` de ${all}`));
  }));
  count();
  const mode = modeButton(s, (patch) => { update(patch); if (patch.scoring) { fresh = []; paint(); count(); paintGo(); } });

  s.avatar = getAvatar(s.avatar).id;

  root.replaceChildren(h('form.menu', { on: { submit: (e) => { e.preventDefault(); onStart(); } } },
    h('div.cover', {},
      h('div.fan', { 'aria-hidden': 'true' }, [9, 10, 11, 12, 52].map((k) => picture(keyToCard(k < 52 ? k + 13 : k)))),
      h('h1', {}, 'Carioca'),
      mode,
      go,
      h('p.version', {}, `Versión ${RELEASE}`)),
    h('div.setup', {},
      h('section', {}, h('div.roster-head', {}, title,
        counters), chairs),
      levels,
      h('div.duo', {}, profileButton(s, update), musicButton(s, update)))), picker.element);
}

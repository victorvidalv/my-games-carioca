// Premios: el nivel de quien juega, lo que está más cerca de abrirse (sin barras: la única es la del nivel) y, en pestañas, las medallas, los mazos y los personajes. Lo recién ganado espera aquí a que se abra.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { segmented } from '../segmented.js';
import { headshot } from '../../people/characters.js';
import { NEEDS } from '../../rewards/guests.js';
import { DECKS } from '../../rewards/decks.js';
import { TOTAL_MEDALS } from '../../rewards/medals.js';
import { nextUp } from '../../rewards/next-up.js';
import { deckShelf } from '../deck-shelf.js';
import { guestCollection } from '../guests.js';
import { deckArt, medalArt, nextMedal } from './art.js';
import { collection } from './collection.js';
import { crest } from './crest.js';
import { medalGrid } from './medals.js';
import { openAll, openPrize } from './open.js';

const SHOWN = 3; // cuántas metas se proponen a la vez
const TABS = [['medallas', 'Medallas'], ['mazos', 'Mazos'], ['personajes', 'Personajes']];

const goalArt = { song: () => h('i.disc'), rival: () => h('span.shade', {}, icon('person')), deck: (g) => deckArt(g.deck), medal: (g) => nextMedal(g.challenge) };
const goal = (g) => h('li', {}, goalArt[g.kind](g), h('div', {}, h('strong', {}, g.title), h('small', {}, g.note)));

/** rewards: app/rewards.js. settings: los ajustes, que aquí sólo se leen. me: { name, character }. onDeck(id): se eligió un mazo. onChange(): se abrió un premio. opener: el botón que la abrió. */
export function showRewards(rewards, { settings, me, opener, onDeck, onChange }) {
  const { trophies } = rewards, body = h('div.rewards-body'), head = h('header'), next = h('ul.next-up', { 'aria-label': 'Lo que está más cerca' }), closest = h('h3.closest'), all = h('button.btn.solid.open-all', { type: 'button', on: { click: () => everything() } });
  let tab = !rewards.waiting.medallas.length && rewards.waiting.mazos.length ? 'mazos' : 'medallas';

  function paintHead() {
    const { level, nextStar } = rewards, stars = trophies.total;
    head.replaceChildren(
      h('span.my-face', { 'aria-hidden': 'true' }, h('img', { src: headshot(me.character), alt: '' }), crest(level).el),
      h('div.level-line', {}, h('h2', {}, `Nivel ${level.level}`, h('small', {}, level.title)),
        h('span.reward-bar', { role: 'img', 'aria-label': `${stars} estrellas`, style: `--to:${level.part}` }),
        h('p', {}, h('span', {}, icon('star'), h('b', {}, String(stars)), stars === 1 ? ' estrella' : ' estrellas'), h('span', {}, `Otra al terminar ${nextStar === 1 ? '1 partida' : `${nextStar} partidas`}`), level.to ? `${level.left === 1 ? 'Falta 1' : `Faltan ${level.left}`} para el nivel ${level.level + 1}` : 'Llegaste al nivel más alto')),
      h('button.btn.round-btn', { type: 'button', 'aria-label': 'Cerrar', autofocus: true, on: { click: () => dlg.close() } }, icon('close')));
    const near = nextUp(rewards).slice(0, SHOWN), { count } = rewards.waiting;
    next.replaceChildren(...near.map(goal));
    next.hidden = !near.length;
    closest.textContent = near.length ? 'Lo que está más cerca' : '¡Descubriste todo!';
    all.hidden = count < 2;
    all.replaceChildren(icon('gift'), `Abrir los ${count} premios`);
  }

  const panels = {
    medallas: () => { const { challenges, waiting } = rewards; return [medalGrid(challenges, waiting.medallas, (id) => open('medallas', id))]; },
    mazos: () => [deckShelf({ total: trophies.total, kept: trophies.kept.mazos, waiting: rewards.waiting.mazos, inUse: () => settings.deck, onPick: onDeck, onOpen: (id) => open('mazos', id) })],
    personajes: () => { const [...modes] = collection(trophies), online = modes.pop(); return [...modes, ...Object.keys(NEEDS).map((mode) => guestCollection(mode, trophies.guests)), online]; },
  };
  const paintBody = () => { body.replaceChildren(...panels[tab]()); body.dataset.tab = tab; };
  const tabs = h('div.reward-tabs');
  const paintTabs = () => {
    const { waiting, claims, trophies: { kept } } = rewards, count = { medallas: `${claims.medallas.length}/${TOTAL_MEDALS}`, mazos: `${kept.mazos.length}/${DECKS.length}` };
    tabs.replaceChildren(segmented('rewards-tab', 'Qué ver', tab, TABS.map(([id, name]) => ({ id, body: [h('strong', {}, name), count[id] && h('small', {}, count[id]), waiting[id]?.length > 0 && h('i.badge', {}, String(waiting[id].length))] })), (id) => { tab = id; paintBody(); body.scrollTop = 0; }));
  };

  const prizeOf = {
    medallas: (id) => { const c = rewards.challenges.find((x) => x.medals.some((m) => m.id === id)), m = c.medals.find((x) => x.id === id); return { tag: `Medalla de ${m.metal.name.toLowerCase()}`, name: c.name, about: m.about, stars: m.metal.stars, art: medalArt(m.metal.id, c.icon) }; },
    mazos: (id) => { const d = DECKS.find((x) => x.id === id); return { tag: 'Mazo nuevo', name: d.name, about: d.about, art: deckArt(id) }; },
  };
  /** Abre un premio y, si se quiere, los que siguen. */
  async function open(kind, id) {
    const prize = prizeOf[kind](id);
    rewards.claim(kind, id); // queda abierto aunque se cierre el juego a la mitad
    onChange();
    const { waiting } = rewards;
    const choice = await openPrize(prize, { left: waiting.count, use: kind === 'mazos' ? { label: 'Usar este mazo', go: () => onDeck(id) } : null });
    const [more] = [...waiting.medallas.map((x) => ['medallas', x]), ...waiting.mazos.map((x) => ['mazos', x])].sort(([a]) => (a === kind ? -1 : 1));
    if (choice === 'next' && more) { tab = more[0]; paint(); return open(...more); }
    paint();
  }
  /** Todos de una vez, en una sola celebración. */
  async function everything() {
    const { medallas, mazos } = rewards.waiting, prizes = [...mazos.map((id) => prizeOf.mazos(id)), ...medallas.map((id) => prizeOf.medallas(id))];
    rewards.claim('mazos', ...mazos);
    rewards.claim('medallas', ...medallas);
    onChange();
    await openAll(prizes);
    paint();
  }
  const paint = () => { paintHead(); paintTabs(); paintBody(); };

  const dlg = h('dialog.rewards', { 'aria-label': 'Premios' }, head, closest, next, all, tabs, body);
  paint();
  dlg.addEventListener('close', () => { dlg.remove(); opener.focus({ preventScroll: true, focusVisible: false }); });
  document.body.append(dlg);
  dlg.showModal();
}

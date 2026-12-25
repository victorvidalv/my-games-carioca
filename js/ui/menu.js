// Pantalla de inicio: los tres puestos de rivales, el nivel de la mesa, y el nombre y avatar de quien juega.
import { h } from './dom.js';
import { icon } from './icons.js';
import { RELEASE } from '../app/release.js';
import { showMusic } from './dialogs.js';
import { gameRounds, LENGTHS } from '../engine/rules.js';
import { LEVELS } from '../ai/levels.js';
import { picture } from './card-view.js';
import { keyToCard } from '../engine/cards.js';
import { countStars, isMastered, TOTAL_STARS } from '../app/stars.js';
import { rivalPicker, starRow, crown } from './rival-picker.js';
import { AVATARS, getAvatar, getCharacter, portrait, headshot } from '../app/characters.js';

export function renderMenu(root, { settings: s, stars, fresh, canResume, onChange, onStart, onResume }) {
  const update = (patch) => { Object.assign(s, patch); onChange(s); };
  const start = h(`button.btn.big.${canResume ? 'soft' : 'solid'}`, { type: 'submit' }, canResume ? 'Partida nueva' : 'Jugar');

  // Rivales: tres puestos. Tocar uno abre la pantalla con todos; nunca se repiten.
  const picker = rivalPicker({ stars });
  const chairs = h('div.chairs');
  const paint = (just = null) => {
    chairs.replaceChildren(...s.cast.map((id, i) => {
      const c = id && getCharacter(id), open = { type: 'button', 'aria-label': c ? `${c.name}. Cambiar rival` : 'Nadie. Elegir rival', on: { click: () => change(i) } };
      if (!c) return h('button.chair.free', open, icon('plus'), h('strong', {}, 'Nadie'));
      return h('button.chair', { ...open, style: `--c:${c.color}`, class: i === just ? 'just' : '' }, h('img', { src: portrait(id), alt: '' }),
        isMastered(stars, id) && crown(), h('strong', {}, c.name),
        starRow(stars[id], (level) => `${level === s.level ? 'now' : ''} ${fresh.some((w) => w.id === id && w.level === level) ? 'fresh' : ''}`));
    }));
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

  // Dos selectores iguales, con una pastilla que se desliza: nivel de toda la mesa y largo de la partida.
  const segmented = (name, label, value, options, pick) => h(`div.segmented.${name}`, { role: 'radiogroup', 'aria-label': label, style: `--n:${options.length}` },
    options.map(({ id, body }) => h('label', {}, h('input', { type: 'radio', name, checked: value === id, on: { change: () => pick(id) } }), h('span', {}, body))));
  const ids = Object.keys(LEVELS);
  const levels = segmented('level', 'Nivel de los rivales', s.level, ids.map((id, n) => ({ id, body: [h('i.bars', { 'aria-hidden': 'true' }, ids.map((_, k) => h('b', { class: k <= n ? 'on' : '' }))), h('strong', {}, LEVELS[id].name)] })),
    (id) => { fresh = []; update({ level: id }); paint(); });
  const lengths = segmented('length', 'Largo de la partida', s.length, Object.entries(LENGTHS).map(([id, l]) => ({ id, body: [h('strong', {}, l.name), h('small', {}, `${gameRounds(id).length} rondas`)] })),
    (id) => update({ length: id }));

  // La persona: su nombre y su avatar, los mismos que se ven en la mesa y en los resultados.
  s.avatar = getAvatar(s.avatar).id;
  const bust = h('img', { alt: '' }), face = h('img', { alt: '' }), called = h('strong');
  const sign = () => { called.textContent = s.name.trim() === 'Tú' || !s.name.trim() ? 'Tu nombre y avatar' : s.name.trim(); };
  sign();
  const you = h('div.you', {}, h('div.you-bust', { 'aria-hidden': 'true' }, bust),
    h('div.you-form', {},
      h('input.text', { type: 'text', maxlength: 14, value: s.name.trim() === 'Tú' ? '' : s.name, placeholder: 'Escribe tu nombre', 'aria-label': 'Tu nombre', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done',
        on: { input: (e) => { update({ name: e.target.value }); sign(); }, keydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } } } }),
      h('div.avatars', { role: 'radiogroup', 'aria-label': 'Tu avatar' }, AVATARS.map((a) => h('label', { style: `--c:${a.color}`, title: a.label },
        h('input', { type: 'radio', name: 'avatar', 'aria-label': a.label, checked: a.id === s.avatar, on: { change: () => { update({ avatar: a.id }); wear(a); } } }),
        h('img', { src: headshot(a.id), alt: '', draggable: false }))))));
  const me = h('details.profile', { on: { toggle: (e) => { if (e.target.open) e.target.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } } }, h('summary', {}, h('span.avatar', {}, face), called), you);
  const wear = (a) => {
    me.style.setProperty('--c', a.color);
    face.src = headshot(a.id);
    bust.src = portrait(a.id);
    bust.animate?.([{ transform: 'translateX(-50%) translateY(14%) scale(.94)', opacity: .3 }, { transform: 'translateX(-50%)' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.25,1)' });
  };
  wear(getAvatar(s.avatar));

  root.replaceChildren(h('form.menu', { on: { submit: (e) => { e.preventDefault(); onStart(); } } },
    h('button.btn.round-btn.sound-btn', { type: 'button', 'aria-label': 'Música', on: { click: () => showMusic(s, onChange) } }, icon('music')),
    h('div.cover', {},
      h('div.fan', { 'aria-hidden': 'true' }, [9, 10, 11, 12, 52].map((k) => picture(keyToCard(k < 52 ? k + 13 : k)))),
      h('h1', {}, 'Carioca'),
      lengths,
      h('div.go', {}, canResume && h('button.btn.solid.big', { type: 'button', on: { click: onResume } }, 'Continuar'), start),
      h('p.version', {}, `Versión ${RELEASE}`)),
    h('div.setup', {},
      h('section', {}, h('div.roster-head', {}, h('h2', {}, 'Tus rivales'),
        h('p.star-count', { 'aria-label': `${countStars(stars)} de ${TOTAL_STARS} estrellas ganadas` }, icon('star'), h('b', {}, String(countStars(stars))), ` de ${TOTAL_STARS}`)), chairs),
      levels,
      me)), picker.element);
}

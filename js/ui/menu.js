// Pantalla de inicio: personajes rivales y su nivel, y el nombre y avatar de quien juega.
import { h } from './dom.js';
import { icon } from './icons.js';
import { RELEASE } from '../app/release.js';
import { showMusic } from './dialogs.js';
import { gameRounds } from '../engine/rules.js';
import { LEVELS } from '../ai/levels.js';
import { picture } from './card-view.js';
import { keyToCard } from '../engine/cards.js';
import { countStars, isMastered, TOTAL_STARS } from '../app/stars.js';
import { CHARACTERS, AVATARS, MAX_RIVALS, getAvatar, portrait, headshot } from '../app/characters.js';

export function renderMenu(root, { settings: s, stars, fresh, canResume, onChange, onStart, onResume }) {
  const update = (patch) => { Object.assign(s, patch); onChange(s); };
  const start = h(`button.btn.big.${canResume ? 'soft' : 'solid'}`, { type: 'submit' }, canResume ? 'Partida nueva' : 'Jugar');

  // Rivales: tocar un personaje lo sienta o lo levanta; nunca se repiten.
  s.cast = [...new Set(s.cast)].filter((id) => CHARACTERS.some((c) => c.id === id)).slice(0, MAX_RIVALS);
  for (const c of CHARACTERS) if (!LEVELS[s.castLevels[c.id]]) s.castLevels[c.id] = c.level;
  const count = h('small', { role: 'status' });
  // Cada nivel es una columna que se toca entera: la barra dice cuánto cuesta y la estrella, si ya le ganaste ahí.
  const levelColumn = (c, [id, l], label) => {
    const won = stars[c.id].includes(id), isNew = fresh.some((w) => w.id === c.id && w.level === id);
    return h('label', { title: l.name, class: `${won ? 'won' : ''} ${isNew ? 'fresh' : ''}` }, h('input', {
      type: 'radio', name: `level-${c.id}`, 'aria-label': `${l.name}${won ? ', ganado' : ''}`, checked: s.castLevels[c.id] === id,
      on: { change: () => { update({ castLevels: { ...s.castLevels, [c.id]: id } }); label.textContent = l.name; } },
    }), h('i'), icon('star'));
  };
  const roster = h('div.roster', {}, CHARACTERS.map((c) => {
    const label = h('span.level-name', {}, LEVELS[s.castLevels[c.id]].name);
    const pick = h('button.pick', { type: 'button', on: { click: () => choose(c.id) } }, h('img', { src: portrait(c.id), alt: '' }), h('strong', {}, c.name));
    return h('div.character', { 'data-id': c.id, class: isMastered(stars, c.id) ? 'mastered' : '', style: `--c:${c.color}` }, pick,
      isMastered(stars, c.id) && h('span.mastery', { title: 'Le ganaste en todos los niveles' }, icon('crown')),
      label, h('fieldset.level', { 'aria-label': `Nivel de ${c.name}` }, Object.entries(LEVELS).map((entry) => levelColumn(c, entry, label))));
  }));
  const paint = (message) => {
    for (const el of roster.children) {
      const on = s.cast.includes(el.dataset.id);
      el.classList.toggle('chosen', on);
      el.firstElementChild.setAttribute('aria-pressed', String(on));
      el.querySelector('.level').disabled = !on;
    }
    count.textContent = message ?? `${s.cast.length} de ${MAX_RIVALS}`;
  };
  const choose = (id) => {
    const on = s.cast.includes(id);
    const refuse = on ? s.cast.length === 1 && 'Deja al menos uno' : s.cast.length === MAX_RIVALS && 'Máximo 3: quita uno primero';
    if (refuse) {
      roster.querySelector(`[data-id="${id}"]`).animate([0, -6, 6, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 240 });
      return paint(refuse);
    }
    update({ cast: on ? s.cast.filter((x) => x !== id) : [...s.cast, id] });
    paint();
  };
  paint();

  // La persona: su nombre y su avatar, los mismos que se ven en la mesa y en los resultados.
  s.avatar = getAvatar(s.avatar).id;
  const bust = h('img', { alt: '' });
  const you = h('div.you', {}, h('div.you-bust', { 'aria-hidden': 'true' }, bust),
    h('div.you-form', {},
      h('input.text', { type: 'text', maxlength: 14, value: s.name.trim() === 'Tú' ? '' : s.name, placeholder: 'Escribe tu nombre', 'aria-label': 'Tu nombre', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done',
        on: { input: (e) => update({ name: e.target.value }), keydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } } } }),
      h('div.avatars', { role: 'radiogroup', 'aria-label': 'Tu avatar' }, AVATARS.map((a) => h('label', { style: `--c:${a.color}`, title: a.label },
        h('input', { type: 'radio', name: 'avatar', 'aria-label': a.label, checked: a.id === s.avatar, on: { change: () => { update({ avatar: a.id }); wear(a); } } }),
        h('img', { src: headshot(a.id), alt: '', draggable: false }))))));
  const wear = (a) => {
    you.style.setProperty('--c', a.color);
    bust.src = portrait(a.id);
    bust.animate?.([{ transform: 'translateX(-50%) translateY(14%) scale(.94)', opacity: .3 }, { transform: 'translateX(-50%)' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.25,1)' });
  };
  wear(getAvatar(s.avatar));

  const length = h('small', { 'aria-live': 'polite' });
  const tellLength = () => { length.textContent = `Partida ${s.real ? 'larga' : 'corta'}: ${gameRounds(s.real).length} rondas`; };
  tellLength();

  root.replaceChildren(h('form.menu', { on: { submit: (e) => { e.preventDefault(); onStart(); } } },
    h('button.btn.round-btn.sound-btn', { type: 'button', 'aria-label': 'Música', on: { click: () => showMusic(s, onChange) } }, icon('music')),
    h('div.cover', {},
      h('div.fan', { 'aria-hidden': 'true' }, [9, 10, 11, 12, 52].map((k) => picture(keyToCard(k < 52 ? k + 13 : k)))),
      h('h1', {}, 'Carioca'),
      h('label.with-real', {}, h('span', {}, h('strong', {}, 'Escala real'), length),
        h('input', { type: 'checkbox', role: 'switch', checked: s.real, on: { change: (e) => { update({ real: e.target.checked }); tellLength(); } } }), h('i')),
      h('div.go', {}, canResume && h('button.btn.solid.big', { type: 'button', on: { click: onResume } }, 'Continuar'), start),
      h('p.version', {}, `Versión ${RELEASE}`)),
    h('div.setup', {},
      h('section', {}, h('div.roster-head', {}, h('h2', {}, 'Elige a tus rivales ', count),
        h('p.star-count', { 'aria-label': `${countStars(stars)} de ${TOTAL_STARS} estrellas ganadas` }, icon('star'), h('b', {}, String(countStars(stars))), ` de ${TOTAL_STARS}`)), roster),
      h('details', { on: { toggle: (e) => { if (e.target.open) e.target.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } } },
        h('summary', {}, 'Personalizar'), you))));
}

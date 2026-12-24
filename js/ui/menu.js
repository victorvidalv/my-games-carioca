// Pantalla de inicio: personajes rivales y su nivel, y reglas de la casa.
import { h } from './dom.js';
import { icon } from './icons.js';
import { RELEASE } from '../app/release.js';
import { showSound } from './dialogs.js';
import { FULL_GAME } from '../engine/rules.js';
import { LEVELS } from '../ai/levels.js';
import { picture } from './card-view.js';
import { keyToCard } from '../engine/cards.js';
import { CHARACTERS, AVATARS, MAX_RIVALS, getAvatar, portrait, headshot } from '../app/characters.js';

export function renderMenu(root, { settings: s, canResume, onChange, onStart, onResume }) {
  const update = (patch) => { Object.assign(s, patch); onChange(s); };
  const start = h(`button.btn.big.${canResume ? 'soft' : 'solid'}`, { type: 'submit' }, canResume ? 'Partida nueva' : 'Jugar');

  // Rivales: tocar un personaje lo sienta o lo levanta; nunca se repiten.
  s.cast = [...new Set(s.cast)].filter((id) => CHARACTERS.some((c) => c.id === id)).slice(0, MAX_RIVALS);
  for (const c of CHARACTERS) if (!LEVELS[s.castLevels[c.id]]) s.castLevels[c.id] = c.level;
  const count = h('small', { role: 'status' });
  const roster = h('div.roster', {}, CHARACTERS.map((c) => {
    const label = h('span.level-name', {}, LEVELS[s.castLevels[c.id]].name);
    const pick = h('button.pick', { type: 'button', on: { click: () => choose(c.id) } }, h('img', { src: portrait(c.id), alt: '' }), h('strong', {}, c.name));
    return h('div.character', { 'data-id': c.id, style: `--c:${c.color}` }, pick,
      h('div.level-box', {}, label, h('div.level', { role: 'group', 'aria-label': `Nivel de ${c.name}` }, Object.entries(LEVELS).map(([id, l]) => h('label', { title: l.name }, h('input', {
        type: 'radio', name: `level-${c.id}`, 'aria-label': l.name, checked: s.castLevels[c.id] === id,
        on: { change: () => { update({ castLevels: { ...s.castLevels, [c.id]: id } }); label.textContent = l.name; } },
      }), h('i'))))));
  }));
  const paint = (message) => {
    for (const el of roster.children) {
      const on = s.cast.includes(el.dataset.id);
      el.classList.toggle('chosen', on);
      el.firstElementChild.setAttribute('aria-pressed', String(on));
      el.lastElementChild.hidden = !on;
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

  const toggle = (key, label, hint) => h('label.row', {}, h('span', {}, label, h('small', {}, hint)),
    h('input.switch', { type: 'checkbox', role: 'switch', checked: s[key], on: { change: (e) => update({ [key]: e.target.checked }) } }));

  root.replaceChildren(h('form.menu', { on: { submit: (e) => { e.preventDefault(); onStart(); } } },
    h('button.btn.round-btn.sound-btn', { type: 'button', 'aria-label': 'Música y sonido', on: { click: () => showSound(s, onChange) } }, icon('music')),
    h('div.cover', {},
      h('div.fan', { 'aria-hidden': 'true' }, [9, 10, 11, 12, 52].map((k) => picture(keyToCard(k < 52 ? k + 13 : k)))),
      h('h1', {}, 'Carioca'),
      h('div.go', {}, canResume && h('button.btn.solid.big', { type: 'button', on: { click: onResume } }, 'Continuar'), start),
      h('div.qr', {}, h('img', { src: 'img/qr.svg', width: 112, height: 112, alt: 'Código QR: victorvidalv.github.io/my-games-carioca' }),
        h('p', {}, 'Escanéalo para jugar en tu teléfono o iPad')),
      h('p.version', {}, `Versión ${RELEASE}`)),
    h('div.setup', {},
      h('section', {}, h('h2', {}, 'Elige a tus rivales ', count), roster),
      h('p.note', {}, `Partida completa: ${FULL_GAME.length} rondas, de 2 tríos hasta la escala real`),
      h('details', { on: { toggle: (e) => { if (e.target.open) e.target.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } } },
        h('summary', {}, 'Tu jugador y reglas de la casa'), you,
        toggle('wrapRuns', 'La escala sigue después del rey', 'Q‑K‑A‑2 de la misma pinta vale. Apagado: el as va solo al principio (A‑2‑3‑4) o al final (J‑Q‑K‑A)'),
        toggle('realJokers', 'Jokers en la escala real', 'Un joker puede reemplazar cartas que faltan en la última ronda. Normalmente va sin jokers')))));
}

// Pantalla de inicio: personajes rivales y su nivel, duración y reglas de la casa.
import { h } from './dom.js';
import { icon } from './icons.js';
import { showSound } from './dialogs.js';
import { ROUNDS } from '../engine/rules.js';
import { LEVELS } from '../ai/levels.js';
import { picture } from './card-view.js';
import { keyToCard } from '../engine/cards.js';
import { CHARACTERS, MAX_RIVALS, getCharacter, portrait } from '../app/characters.js';

const SETS = {
  completa: { name: 'Completa', rounds: ROUNDS.filter((r) => !r.optional).map((r) => r.id) },
  corta: { name: 'Corta', rounds: ['2t', '1t1e', '2e', 'sucia'] },
  elegir: { name: 'A tu gusto' },
};
export const roundsOf = (s) => {
  const chosen = SETS[s.roundSet]?.rounds ?? s.rounds;
  return ROUNDS.filter((r) => chosen.includes(r.id)).map((r) => r.id);
};

export function renderMenu(root, { settings: s, canResume, onChange, onStart, onResume }) {
  const update = (patch) => { Object.assign(s, patch); onChange(s); };
  const start = h(`button.btn.big.${canResume ? 'soft' : 'solid'}`, { type: 'submit' }, canResume ? 'Partida nueva' : 'Jugar');

  // Rivales: tocar un personaje lo sienta o lo levanta; nunca se repiten.
  s.cast = [...new Set(s.cast)].filter(getCharacter).slice(0, MAX_RIVALS);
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

  // Rondas
  const note = h('p.note');
  const chips = h('div.chips', {}, ROUNDS.map((r) => h('label', {}, h('input', {
    type: 'checkbox', checked: s.rounds.includes(r.id),
    on: { change: (e) => { update({ rounds: e.target.checked ? [...s.rounds, r.id] : s.rounds.filter((x) => x !== r.id) }); sync(); } },
  }), h('span', {}, r.name))));
  const sync = () => {
    const n = roundsOf(s).length;
    chips.hidden = s.roundSet !== 'elegir';
    start.disabled = !n;
    note.textContent = !n ? 'Elige al menos una ronda' : s.roundSet === 'corta' ? '4 rondas: 2 tríos, trío y escala, 2 escalas y escala sucia' : s.roundSet === 'completa' ? '10 rondas, de 2 tríos hasta la escala real' : `${n} ${n === 1 ? 'ronda' : 'rondas'}`;
  };
  const sets = h('div.segmented', { role: 'group', 'aria-label': 'Duración' }, Object.entries(SETS).map(([id, set]) => h('label', {}, h('input', {
    type: 'radio', name: 'set', checked: s.roundSet === id, on: { change: () => { update({ roundSet: id }); sync(); } },
  }), h('span', {}, set.name))));
  sync();

  const toggle = (key, label, hint) => h('label.row', {}, h('span', {}, label, h('small', {}, hint)),
    h('input.switch', { type: 'checkbox', role: 'switch', checked: s[key], on: { change: (e) => update({ [key]: e.target.checked }) } }));

  root.replaceChildren(h('form.menu', { on: { submit: (e) => { e.preventDefault(); onStart(); } } },
    h('button.btn.round-btn.sound-btn', { type: 'button', 'aria-label': 'Música y sonido', on: { click: () => showSound(s, onChange) } }, icon('music')),
    h('div.cover', {},
      h('div.fan', { 'aria-hidden': 'true' }, [9, 10, 11, 12, 52].map((k) => picture(keyToCard(k < 52 ? k + 13 : k)))),
      h('h1', {}, 'Carioca'),
      h('div.go', {}, canResume && h('button.btn.solid.big', { type: 'button', on: { click: onResume } }, 'Continuar'), start),
      h('div.qr', {}, h('img', { src: 'img/qr.svg', width: 112, height: 112, alt: 'Código QR: victorvidalv.github.io/my-games-carioca' }),
        h('p', {}, 'Escanéalo para jugar en tu teléfono o iPad'))),
    h('div.setup', {},
      h('section', {}, h('h2', {}, 'Elige a tus rivales ', count), roster),
      h('section', {}, h('h2', {}, 'Partida'), sets, note, chips),
      h('details', {}, h('summary', {}, 'Reglas de la casa'),
        toggle('wrapRuns', 'La escala da la vuelta', 'Q‑K‑A‑2 es válida'),
        toggle('layOffSameTurn', 'Agregar al bajarse', 'Sin esperar al turno siguiente'),
        toggle('realJokers', 'Comodines en escala real', 'Esa ronda se hace mucho más corta'),
        h('label.row', {}, h('span', {}, 'Tu nombre'), h('input.text', { type: 'text', maxlength: 14, value: s.name, autocomplete: 'off', on: { input: (e) => update({ name: e.target.value }) } }))))));
}

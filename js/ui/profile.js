// Quien juega: su nombre y su avatar, los mismos que se ven en la mesa y en los resultados. Un botón con lo elegido; las opciones se abren al centro.
import { h } from './dom.js';
import { optionDialog } from './option-dialog.js';
import { AVATARS, getAvatar, headshot, portrait } from '../people/characters.js';

/** onPick recibe { name } o { avatar }. */
export function profileButton(settings, onPick) {
  const face = h('img', { alt: '' }), called = h('strong');
  const button = h('button.opener.profile', { type: 'button', on: { click: () => ask() } }, h('span.avatar', {}, face), called);
  const typed = () => (settings.name.trim() === 'Tú' ? '' : settings.name.trim());
  const paint = () => {
    const a = getAvatar(settings.avatar);
    button.style.setProperty('--c', a.color);
    face.src = headshot(a.id);
    called.textContent = typed() || 'Tu jugador';
  };
  function ask() {
    const bust = h('img', { alt: '' }), frame = h('div.you-bust', { 'aria-hidden': 'true' }, bust);
    const wear = (a) => {
      frame.style.setProperty('--c', a.color);
      bust.src = portrait(a.id);
      bust.animate?.([{ transform: 'translateX(-50%) translateY(14%) scale(.94)', opacity: .3 }, { transform: 'translateX(-50%)' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.25,1)' });
    };
    const pick = (patch) => { onPick(patch); paint(); };
    wear(getAvatar(settings.avatar));
    const dlg = optionDialog('Tu jugador', button, h('div.you', {}, frame,
      h('input.text', { type: 'text', maxlength: 14, value: typed(), placeholder: 'Escribe tu nombre', 'aria-label': 'Tu nombre', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done',
        on: { input: (e) => pick({ name: e.target.value }), keydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } } } }),
      h('div.avatars', { role: 'radiogroup', 'aria-label': 'Tu avatar' }, AVATARS.map((a) => h('label', { style: `--c:${a.color}`, title: a.label },
        h('input', { type: 'radio', name: 'avatar', 'aria-label': a.label, checked: a.id === settings.avatar, on: { change: () => { pick({ avatar: a.id }); wear(a); } } }),
        h('img', { src: headshot(a.id), alt: '', draggable: false }))))));
    dlg.classList.add('chooser');
  }
  paint();
  return button;
}

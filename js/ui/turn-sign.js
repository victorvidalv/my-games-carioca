// Letrero de turno: entra, se lee y se va. No bloquea toques ni arrastres.
import { h, $ } from './dom.js';
import { avatar } from './card-view.js';
import { getCharacter } from '../app/characters.js';

export function hideTurn() { $('.turn-sign')?.remove(); }

/** mine: es el turno de la persona. */
export function showTurn(player, ms, mine = false) {
  hideTurn();
  const area = $('.middle').getBoundingClientRect();
  const color = getCharacter(player.character)?.color;
  const el = h('div.turn-sign', {
    class: mine ? 'mine' : '', 'aria-hidden': 'true',
    style: `top:${area.top + area.height / 2}px;--ms:${ms}ms;${color ? `--c:${color}` : ''}`,
  }, h('div.plate', {},
    avatar(player),
    h('p', {}, mine ? null : h('small', {}, 'Turno de'), h('strong', {}, mine ? 'Tu turno' : player.name))));
  el.addEventListener('animationend', (e) => { if (e.target === el) el.remove(); });
  setTimeout(() => el.remove(), ms + 400); // por si las animaciones están desactivadas
  document.body.append(el);
}

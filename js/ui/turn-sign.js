// Letrero de turno: entra, se lee y se va. No bloquea toques ni arrastres.
// Siempre igual: al centro de la mesa, grande y con la foto. Puede tapar cartas un momento; lo que importa es saber a quién le toca.
import { h, $ } from './dom.js';
import { avatar } from './card-view.js';
import { getCharacter } from '../people/characters.js';

export function hideTurn() { $('.turn-sign')?.remove(); }

/** mine: es el turno de la persona. */
export function showTurn(player, ms, mine = false) {
  hideTurn();
  const { top, height } = $('.middle').getBoundingClientRect();
  const color = getCharacter(player.character)?.color;
  const el = h('div.turn-sign', {
    class: mine ? 'mine' : '', 'aria-hidden': 'true',
    style: `top:${top + height / 2}px;--ms:${ms}ms;${color ? `--c:${color}` : ''}`,
  }, h('div.plate', {},
    avatar(player),
    h('p', {}, mine ? null : h('small', {}, 'Turno de'), h('strong', {}, mine ? 'Tu turno' : player.name))));
  // La cinta (::before) también avisa al terminar de entrar: sólo cuenta el final del letrero completo.
  el.addEventListener('animationend', (e) => { if (e.animationName === 'sign-life') el.remove(); });
  setTimeout(() => el.remove(), ms + 400); // por si las animaciones están desactivadas
  document.body.append(el);
}

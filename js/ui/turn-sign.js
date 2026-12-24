// Letrero de turno: entra, se lee y se va. No bloquea toques ni arrastres.
import { h, $ } from './dom.js';
import { avatar } from './card-view.js';
import { getCharacter } from '../app/characters.js';

export function hideTurn() { $('.turn-sign')?.remove(); }

/** player = null anuncia el turno de la persona. */
export function showTurn(player, ms) {
  hideTurn();
  const area = $('.middle').getBoundingClientRect();
  const color = player ? getCharacter(player.character)?.color : null;
  const el = h('div.turn-sign', {
    class: player ? '' : 'mine', 'aria-hidden': 'true',
    style: `top:${area.top + area.height / 2}px;--ms:${ms}ms;${color ? `--c:${color}` : ''}`,
  }, h('div.plate', {},
    player ? avatar(player) : h('span.suits', {}, h('i', {}, '♠'), h('i', {}, '♥'), h('i', {}, '♣'), h('i', {}, '♦')),
    h('p', {}, player ? h('small', {}, 'Turno de') : null, h('strong', {}, player ? player.name : 'Tu turno'))));
  el.addEventListener('animationend', (e) => { if (e.target === el) el.remove(); });
  setTimeout(() => el.remove(), ms + 400); // por si las animaciones están desactivadas
  document.body.append(el);
}

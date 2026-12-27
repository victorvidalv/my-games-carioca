// Letrero de turno: entra, se lee y se va. No bloquea toques ni arrastres, y busca un lugar donde no tape las cartas de la mesa.
import { h, $ } from './dom.js';
import { avatar } from './card-view.js';
import { getCharacter } from '../people/characters.js';

export function hideTurn() { $('.turn-sign')?.remove(); }

const ROOM = 130; // el alto que pide el letrero grande

/** Dónde va: al centro si no hay nadie bajado; si no, bajo las bajadas, y más chico cuando ahí no queda lugar. */
function spot() {
  const { top, bottom } = $('.middle').getBoundingClientRect();
  const used = Math.max(top, ...[...document.querySelectorAll('.felt .owner')].map((o) => o.getBoundingClientRect().bottom));
  if (used === top) return { y: (top + bottom) / 2 };
  return bottom - used >= ROOM ? { y: (used + bottom) / 2 } : { y: bottom + 14, low: true };
}

/** mine: es el turno de la persona. */
export function showTurn(player, ms, mine = false) {
  hideTurn();
  const { y, low } = spot();
  const color = getCharacter(player.character)?.color;
  const el = h('div.turn-sign', {
    class: `${mine ? 'mine' : ''} ${low ? 'low' : ''}`, 'aria-hidden': 'true',
    style: `top:${y}px;--ms:${ms}ms;${color ? `--c:${color}` : ''}`,
  }, h('div.plate', {},
    avatar(player),
    h('p', {}, mine ? null : h('small', {}, 'Turno de'), h('strong', {}, mine ? 'Tu turno' : player.name))));
  // La cinta (::before) también avisa al terminar de entrar: sólo cuenta el final del letrero completo.
  el.addEventListener('animationend', (e) => { if (e.animationName === 'sign-life') el.remove(); });
  setTimeout(() => el.remove(), ms + 400); // por si las animaciones están desactivadas
  document.body.append(el);
}

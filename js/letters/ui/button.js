// El sobre del inicio: chico y apagado si no hay nada nuevo; con color y moviéndose un poco cuando llegó carta. Nunca se abre solo.
import { h } from '../../ui/dom.js';
import { envelope } from './envelope.js';

/** letters: ../index.js. onOpen(): se tocó. null si todavía no empieza la correspondencia. */
export function lettersButton(letters, onOpen) {
  if (!letters.begun) return null;
  const button = h('button.mail', { type: 'button', on: { click: onOpen } }, envelope());
  const paint = () => {
    const fresh = letters.mail.waiting !== null;
    button.classList.toggle('unread', fresh);
    button.setAttribute('aria-label', fresh ? 'Llegó una carta de Tessa' : 'Cartas de Tessa');
  };
  paint();
  // El juego puede quedar abierto en el inicio varios días.
  const again = () => { if (button.isConnected) paint(); else document.removeEventListener('visibilitychange', again); };
  document.addEventListener('visibilitychange', again);
  return button;
}

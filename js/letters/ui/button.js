// El buzón del inicio. Aparece al terminar la primera ciudad del Tour y dice si hay carta: con una, la bandera arriba y un 1 en rojo; sin ninguna, cerrado y sin número. Nunca se abre solo.
import { h } from '../../ui/dom.js';

/** letters: ../index.js. onOpen(): se tocó. null si todavía no empieza la correspondencia. */
export function lettersButton(letters, onOpen) {
  if (!letters.begun) return null;
  const box = h('img', { alt: '' }), count = h('b'), button = h('button.mail', { type: 'button', on: { click: onOpen } }, box, count);
  const paint = () => {
    const { waiting } = letters.mail;
    button.classList.toggle('unread', waiting > 0);
    button.setAttribute('aria-label', waiting ? 'Buzón: llegó una carta de Tessa' : 'Buzón: cartas de Tessa');
    box.src = `img/letters/buzon-${waiting ? 'con-cartas' : 'cerrado'}.webp`;
    count.textContent = waiting;
    count.hidden = !waiting;
  };
  paint();
  // El juego puede quedar abierto en el inicio varios días.
  const again = () => { if (button.isConnected) paint(); else document.removeEventListener('visibilitychange', again); };
  document.addEventListener('visibilitychange', again);
  return button;
}

// Salir de la mesa cuando el evento ya cerró: la partida en curso se puede terminar con calma, pero al volver al inicio se acaba. Se pregunta antes, para que nadie la pierda sin querer.
import { h } from '../../ui/dom.js';
import { DAY_NAMES, TO, WEEK } from '../calendar.js';
import { EVENTS } from '../events.js';

const upper = (text) => text[0].toUpperCase() + text.slice(1);
const next = (id) => `el próximo ${DAY_NAMES[WEEK[id]]}`;

/** what: qué se acaba si se sale. Resuelve true si igual se quiere salir. */
export function askLeave(what) {
  return new Promise((resolve) => {
    let out = false;
    const title = '¿Terminamos por hoy?', button = (label, cls, on) => h('button.btn.big', { type: 'button', class: cls, autofocus: cls === 'solid', on: { click: on } }, label);
    const dlg = h('dialog.dlg-options.ask-level.event-leave', { 'aria-label': title }, h('h2', {}, title), h('p', {}, `Ya pasaron las ${TO}:00. Puedes terminar con calma, pero si sales ahora, ${what}.`),
      h('div.ask-actions', {}, button('Salir', 'soft', () => { out = true; dlg.close(); }), button('Seguir jugando', 'solid', () => dlg.close())));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(out); });
    document.body.append(dlg);
    dlg.showModal();
  });
}
export const leaveEvent = (id) => askLeave(`${EVENTS[id].the} se cierra hasta ${next(id)}`);

/** Lo que se cuenta en el inicio cuando se acabó uno que había quedado a medias. more: algo bueno que contar, o ''. */
export const closedWords = (id, more = '') => `${upper(EVENTS[id].the)} ya cerró.${more && ` ${more}.`} ¡Hasta ${next(id)}!`;

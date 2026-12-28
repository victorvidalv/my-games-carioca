// El evento del día en el inicio, junto al buzón. Si hoy se puede jugar es un botón; si no, en el mismo lugar se lee, sin brillo, qué viene. Nunca se abre solo.
import { h } from '../../ui/dom.js';
import { FROM } from '../calendar.js';
import { EVENTS } from '../events.js';
import { eventIcon } from './icons.js';

const upper = (text) => text[0].toUpperCase() + text.slice(1);

/** events: ../events.js. onOpen(id, status): se tocó. */
export function eventButton(events, onOpen) {
  const { id, status, next } = events.now, open = status === 'play' || status === 'back', show = open || status === 'soon' ? id : next.id;
  const when = status === 'play' ? 'Evento del día' : status === 'back' ? 'Quedó a la mitad' : status === 'soon' ? `Hoy, a las ${FROM}` : next.days === 1 ? 'Mañana' : upper(next.name);
  const { name } = EVENTS[show], body = [eventIcon(show), h('span', {}, h('small', {}, when), h('strong', {}, name))];
  return open ? h('button.event', { type: 'button', class: id, 'aria-label': `${when}: ${name}`, on: { click: () => onOpen(id, status) } }, body) : h('p.event.coming', {}, body);
}

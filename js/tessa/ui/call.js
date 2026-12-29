// La llamada, en pantalla: la invitación, la despedida, la pregunta antes de cortar, su lugar en el inicio y su voz en la mesa. Cuándo va cada cosa lo dice ../call.js.
import { playVoice } from '../../audio/index.js';
import { $, h } from '../../ui/dom.js';
import { partnerLine } from '../partner.js';
import { look, pose } from '../poses.js';
import { DAY_NAME } from '../trips.js';
import { hideCheer, showCheer } from './cheer.js';
import { showsFor } from './talk.js';

const say = (line) => line.file && playVoice(line.file, { far: true });
/** Desde dónde habla y qué hora es allá. */
const from = (call, clock = true) => h('span.from-far', {}, h('i.signal', { 'aria-hidden': 'true' }, h('b'), h('b'), h('b')), call.trip.place, clock && call.hour && h('small', {}, call.hour));

/** Una ventana suya. go y close: los dos botones, o uno. Resuelve true con el primero. */
function open(call, { title, text, note, mood, go, close, kind = '' }) {
  return new Promise((resolve) => {
    let yes = false;
    const button = (label, cls, onClick) => h('button.btn.big', { type: 'button', class: cls, autofocus: cls === 'solid', on: { click: onClick } }, label);
    const dlg = h('dialog.visit-notice.on-call', { 'aria-label': title, class: kind },
      h('div.visit-art', {}, h('img', { src: look(mood), alt: '' }), from(call)),
      h('div.visit-words', {}, h('h2', {}, title), h('p', {}, text), note && h('p.far-note', {}, note),
        h('div.visit-actions', {}, go && button(go, 'solid', () => { yes = true; dlg.close(); }), button(close, go ? 'soft' : 'solid', () => dlg.close()))));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(yes); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

/** what: lo que toca (../call.js, notice). past: lo que han ganado así, o null. Resuelve true si se quiere jugar ahora. */
export function showCall(what, call, past = null) {
  if (what === 'ask') return open(call, { title: 'Te escribe Tessa', text: call.trip.invite, note: ['Una partida de equipo, contra dos rivales en Difícil.', past && ` ${past}.`], mood: 'hola', go: '¡Sí, juguemos!', close: 'Ahora no' });
  if (what === 'back') return open(call, { title: 'Tessa sigue en línea', text: 'Quedamos a la mitad. ¿Seguimos donde íbamos?', mood: 'animo', go: 'Seguir jugando', close: 'Más tarde' });
  const bye = call.line('bye');
  say(bye); // suena sólo si ya se había tocado la pantalla
  return open(call, { title: 'Tessa se despide', text: bye.text, mood: 'despedida', close: `¡Hasta el ${DAY_NAME}, Tessa!` });
}

/** Antes de salir de la mesa: si se sale, no hay más hasta la otra semana. Resuelve true si igual se quiere salir. */
export const askHangUp = async (call) => !(await open(call, { title: '¿Terminamos por hoy?', text: `Si sales ahora, la partida termina y Tessa se despide hasta el próximo ${DAY_NAME}.`, mood: 'pulgar', go: 'Seguir jugando', close: 'Salir y despedirme', kind: 'hang-up' }));

/** En el inicio, donde va el lema. Está ahí por si se la quiere tocar: no se abre sola. null si no toca. */
export function callBar(call, onPlay) {
  const { open: what } = call;
  if (!what) return null;
  const text = what === 'back' ? 'Quedamos a la mitad. ¿Seguimos?' : 'Sigo en línea un rato más, por si te animas.';
  return h('button.tessa-hi.far', { type: 'button', 'aria-label': `Tessa, desde ${call.trip.place}: ${text}`, on: { click: onPlay } }, h('img', { src: pose('confio'), alt: '' }), h('span', {}, from(call, false), text));
}

/** Su voz en la mesa (js/table/talker.js): lo de la llamada y lo de siempre, los dos oídos de lejos. parts(): lo de la llamada que le queda por decir. */
export const farVoice = (call) => ({
  ms: showsFor,
  play(text) {
    const [part, own] = Object.entries(call.lines).find(([, x]) => x.text === text) ?? [], line = own ?? partnerLine(text);
    if (!line) return false;
    if (part) call.say(part);
    say(line);
    if ($('dialog.round-end[open]')) return false;
    showCheer({ text, face: pose(line.pose ?? 'confio'), ms: showsFor(text), from: from(call, false) });
    return true;
  },
  hush: hideCheer,
});
/** Lo que grita al final. */
export const shoutFar = say;

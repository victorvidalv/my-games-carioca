// Globos de los rivales: uno a la vez. En la mesa va sobre el nombre de quien habla: deja a la vista su cara, lo que hizo y cuántas cartas
// le quedan. Al terminar la ronda, junto a quien la ganó, y ahí se quedan. Nunca reciben toques.
import { h, $ } from './dom.js';
import { avatar } from './card-view.js';

let timer = null;

/** ¿Hay dónde mostrar un globo? No con el letrero de la ronda ni con algo abierto encima de la mesa. */
export const canSpeak = () => !document.hidden && !$('.round-sign') && !$('dialog[open]:not(.round-end)');

/** ¿Hay un globo a la vista? */
export const bubbled = () => !!$('body > .speech');

export function hush() {
  clearTimeout(timer);
  $('body > .speech')?.remove();
}

/** player: quien habla · ms: cuánto se ve, si no es sobre el resumen de la ronda · acts: no lo dice, lo actúa: va en cursiva. */
export function speak(seat, player, text, ms, acts = false) {
  const remarks = $('dialog.round-end[open] .remarks');
  if (remarks) return remark(remarks, player, text, acts);
  const place = $(`[data-seat="${seat}"]`), face = $('.face', place ?? undefined)?.getBoundingClientRect();
  if (!face) return;
  hush();
  const el = h(acts ? 'p.speech.act' : 'p.speech', { role: 'status' }, text);
  document.body.append(el);
  const did = $('.did', place)?.getBoundingClientRect(), count = $('.count', place)?.getBoundingClientRect();
  // Ocupa el lugar del nombre: hasta el contador de cartas a lo ancho, y sin bajar de lo que hizo.
  const room = (count?.left ?? innerWidth - 8) - face.right - 12;
  if (room > 90) el.style.maxWidth = `${room}px`;
  if (el.offsetHeight > 48) el.classList.add('long'); // a lo más dos líneas
  // Con dos líneas parejas sobra ancho: el globo se ciñe al texto.
  const range = document.createRange();
  range.selectNodeContents(el);
  el.style.width = `${Math.ceil(range.getBoundingClientRect().width + parseFloat(getComputedStyle(el).paddingLeft) * 2) + 1}px`;
  const { width, height } = el.getBoundingClientRect();
  el.style.left = `${Math.max(4, Math.min(face.right + 9, innerWidth - width - 4))}px`;
  el.style.top = `${Math.max(2, (did ? did.top - 1 : face.top + face.height * .6) - height)}px`;
  el.classList.add('on');
  timer = setTimeout(() => {
    el.classList.add('off');
    timer = setTimeout(() => el.remove(), 250);
  }, ms);
}

function remark(list, player, text, acts) {
  list.append(h(acts ? 'p.remark.act' : 'p.remark', { role: 'status' }, avatar(player), h('span', {}, text)));
}

// Globo de diálogo: uno a la vez, junto al retrato. Mientras se lee tapa sólo lo de ese rival y no recibe toques.
import { h, $ } from './dom.js';

const READ_MS = 1800; // lo mínimo que se ve una frase antes de que otra la reemplace
let timer = null, next = null, since = 0;

export function hush() { clearTimeout(timer); clearTimeout(next); $('.speech')?.remove(); }

export function speak(seat, text) {
  const left = $('.speech.on') ? since + READ_MS - performance.now() : 0;
  clearTimeout(next);
  if (left > 0) next = setTimeout(() => show(seat, text), left);
  else show(seat, text);
}

function show(seat, text) {
  const place = $(`[data-seat="${seat}"]`), face = $('.face', place ?? undefined)?.getBoundingClientRect();
  if (!place || !face || $('dialog[open], .round-sign')) return;
  hush();
  const el = h('p.speech', { role: 'status' }, text);
  document.body.append(el);
  // En pantallas anchas no pasa de su propio puesto, para no tapar al rival de al lado.
  if (innerWidth > 900) el.style.maxWidth = `${Math.max(210, place.getBoundingClientRect().right - face.right - 16)}px`;
  // Con dos líneas parejas sobra ancho: el globo se ciñe al texto.
  const range = document.createRange();
  range.selectNodeContents(el);
  const pad = parseFloat(getComputedStyle(el).paddingLeft) * 2;
  el.style.width = `${Math.ceil(range.getBoundingClientRect().width + pad) + 1}px`;
  const { width, height } = el.getBoundingClientRect();
  const flip = face.right + 12 + width > innerWidth - 8; // sin espacio a la derecha, sale hacia el otro lado
  el.classList.toggle('left', flip);
  el.style.left = `${Math.max(8, flip ? face.left - 12 - width : face.right + 12)}px`;
  el.style.top = `${Math.max(6, face.top + face.height * .42 - height / 2)}px`;
  el.classList.add('on');
  since = performance.now();
  timer = setTimeout(() => {
    el.classList.add('off');
    timer = setTimeout(() => el.remove(), 250);
  }, 2000 + text.length * 75); // más texto, más tiempo para leer
}

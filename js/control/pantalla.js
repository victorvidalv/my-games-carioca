// Lo que hay en pantalla para quien juega con el control: qué está encima, qué se puede apretar ahí y cómo se aprieta. No sabe de qué juego se trata.
import { $ } from '../ui/dom.js';

const CAN = 'button, a[href], input, [role="button"]';
/** Lo que se marca: un botón redondo de una lista está dentro de su etiqueta, y es la etiqueta lo que se ve. */
const shown = (el) => (el.matches('input[type=radio], input[type=checkbox]') ? el.closest('label') ?? el : el);
export const isSlider = (el) => el.matches('input[type=range]');
export const isText = (el) => el.matches('input:not([type=range], [type=radio], [type=checkbox])');

/** Lo que está encima de todo, y es lo único que recibe el control. */
export function topLayer() {
  const windows = [...document.querySelectorAll('dialog[open]')];
  if (windows.length) return document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('dialog[open]') ?? windows.at(-1);
  return $('.round-sign:not(.leaving)') ?? $('.wheel-stage:has(button:enabled)') ?? $('.table > .ask') ?? $('#app');
}

/** Lo que se desliza y tiene a ese elemento adentro. */
function scrollerOf(el) {
  for (let x = el.parentElement; x && x !== document.body; x = x.parentElement)
    if ((x.scrollHeight > x.clientHeight + 4 || x.scrollWidth > x.clientWidth + 4) && /auto|scroll/.test(getComputedStyle(x).overflow)) return x;
  return null;
}
const inside = (x, y, r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;

/** ¿Se puede apretar? Cuenta lo que quedó más abajo en una lista; no cuenta lo que tapa otra cosa. */
function reachable(el) {
  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return false;
  const hits = [[.5, .5], [.12, .5], [.5, .12], [.12, .12]].map(([a, b]) => [r.left + r.width * a, r.top + r.height * b]);
  if (hits.some(([x, y]) => { const over = document.elementFromPoint(x, y); return over && (el.contains(over) || over.contains(el) && !over.matches('dialog, body, html')); })) return true;
  const box = scrollerOf(el)?.getBoundingClientRect();
  return !!box && !inside(...hits[0], box);
}

export const reachables = (list) => [...new Set([...list].filter((el) => !el.disabled && !el.closest('[inert], [hidden]')).map(shown))].filter(reachable);
export const pressables = (layer) => reachables(layer.querySelectorAll(CAN));

/** Aprieta como lo haría un dedo: el juego no nota la diferencia. */
export function press(el) {
  if (isText(el)) el.focus();
  el.click();
}
/** Avisa que hay alguien jugando: despierta el sonido, mantiene la pantalla encendida y, si es un toque de verdad, apura el reparto. */
export function signal(touch) {
  const app = $('#app');
  if (touch) app.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'gamepad', pointerId: -1 }));
  app.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'gamepad', pointerId: -1 }));
}
/** Donde no hay ningún botón, tocar cualquier parte sigue adelante. */
export function touchAnywhere() {
  const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
  if (!el || el.closest('.table, .soli-board')) return;
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'gamepad', pointerId: -1 }));
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
}

/** Mueve un control deslizante un paso. */
export function slide(el, way) {
  const { min, max, step } = el, one = Math.max(Number(step) || 0, (max - min) / 20);
  el.value = Number(el.value) + (way === 'right' ? one : -one);
  for (const type of ['input', 'change']) el.dispatchEvent(new Event(type, { bubbles: true }));
}

/** Desliza lo que se lee: primero lo que rodea al marco, y si no, lo más grande que se deslice ahí. Devuelve si se movió algo. */
export function scrollBy(layer, el, dy) {
  const all = [...layer.querySelectorAll('*'), layer].filter((x) => x.scrollHeight > x.clientHeight + 4 && x.clientHeight > 60 && /auto|scroll/.test(getComputedStyle(x).overflowY));
  const box = (el && all.find((x) => x.contains(el))) || all.sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0];
  if (!box) return false;
  const before = box.scrollTop;
  box.scrollTop += dy;
  return box.scrollTop !== before;
}

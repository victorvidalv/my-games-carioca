// Jugar con un control de Xbox: en la consola o conectado a un computador o un iPad. Es un agregado: si se borra esta carpeta (y su línea en main.js), el juego sigue igual.
// Mientras no haya un control no hace nada. Con uno, marca un lugar de la pantalla, lo mueve con la cruceta y aprieta por la persona los mismos botones que apretaría el dedo.
// Al tocar la pantalla o mover el mouse se esconde solo, y vuelve al apretar cualquier botón del control.
import { toggleHelp } from './ayuda.js';
import { hideBar, raiseBar, showBar } from './franja.js';
import { Reader } from './lector.js';
import { isSlider, isText, scrollBy, signal, slide, topLayer, touchAnywhere } from './pantalla.js';
import { isMesa, mesa } from './lugares/mesa.js';
import { menus } from './lugares/menus.js';
import { isSolitario, solitario } from './lugares/solitario.js';
import { askForPad, onXbox, stayHere, SWITCH } from './xbox.js';

const FOCUS = 'data-foco', WAYS = ['up', 'down', 'left', 'right'];
const HINTS_MS = 120, WANT_MS = 2500; // cada cuánto se revisa qué se puede hacer, y cuánto se espera una carta que viene en camino
const NEW_MS = 260; // una ventana recién aparecida todavía no recibe la A: podía ir a otra cosa
const ORDER = ['cruz', 'A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Menu'];

const placeOf = (layer) => (isMesa(layer) ? mesa : isSolitario(layer) ? solitario : menus);
const labelOf = (el) => el.dataset.card ?? el.dataset.tap ?? el.getAttribute('aria-label') ?? el.textContent;

class Control {
  reader = new Reader();
  on = false; el = null; layer = null; place = null; hints = []; checked = 0; since = 0; wanted = null; cursor = false; padAt = -1e9; pointerAt = -1e9;
  memory = new WeakMap(); // por ventana, qué estaba marcado, para volver ahí al cerrar lo que se abrió encima

  constructor() {
    addEventListener('gamepadconnected', () => { this.wake(); this.follow(); });
    addEventListener('gamepaddisconnected', () => { if (!this.pads.length) this.sleep(); });
    // Con el dedo o el mouse, todo vuelve a ser como siempre. Un toque se deja terminar: si no, la mesa cambiaría de tamaño debajo del dedo.
    document.addEventListener('pointermove', (e) => { if (e.isTrusted && e.pointerType === 'mouse' && (e.movementX || e.movementY)) this.byPointer(!e.buttons); }, { capture: true, passive: true });
    document.addEventListener('pointerup', (e) => { if (e.isTrusted) this.byPointer(true); }, { capture: true, passive: true });
    askForPad();
    if (onXbox) { this.notice(); setInterval(() => this.notice(), 1000); }
  }

  get pads() { return [...(navigator.getGamepads?.() ?? [])].filter((p) => p?.connected); }

  /** Mira el control en cada cuadro, sólo mientras haya uno. */
  follow() {
    if (this.following) return;
    this.following = true;
    const frame = (now) => {
      const { pads } = this;
      if (!pads.length) { this.following = false; this.reader.forget(); return; }
      requestAnimationFrame(frame);
      this.turn(this.reader.read(pads, now), now);
    };
    requestAnimationFrame(frame);
  }

  turn({ pressed, scroll, stick }, now) {
    if (pressed.length || stick) {
      this.padAt = now;
      // Palanca movida y ningún puntero que la siga: el control ya es del juego.
      if (this.cursor && stick && now - this.pointerAt > 400) this.cursor = false;
    }
    if (this.cursor) return;
    if (pressed.length && !this.on) { this.wake(); return; } // el primero sólo muestra dónde se está
    if (!this.on) return;
    if (scroll) scrollBy(this.layer ?? topLayer(), this.el, scroll * 16);
    for (const key of pressed) { this.refresh(now); this.press(key, now); }
    if (pressed.length || !this.el?.isConnected || now - this.checked > HINTS_MS) this.refresh(now);
  }

  wake() {
    stayHere();
    signal(true);
    if (this.on || this.cursor) return;
    this.on = true;
    document.body.classList.add('con-control');
    this.refresh(performance.now());
  }
  sleep() {
    if (!this.on) return;
    this.on = false;
    this.mark(null);
    document.body.classList.remove('con-control');
    hideBar();
    this.layer = null;
  }
  /** Se usó el dedo o el mouse. En la consola, si se mueve junto con el control, es que el control todavía mueve el puntero de Edge: ahí manda el puntero. */
  byPointer(free) {
    this.pointerAt = performance.now();
    if (onXbox && this.pointerAt - this.padAt < 300) this.cursor = true;
    if (free) this.sleep();
  }
  /** En el inicio de la consola, y mientras el control no llegue al juego, se dice cómo cambiarlo. */
  notice() {
    if (this.on) return;
    if (document.querySelector('.menu') && !document.querySelector('dialog[open]')) showBar({ note: SWITCH }); else hideBar();
  }

  // ── Dónde se está ───────────────────────────────────────────────────────

  mark(el) {
    for (const x of document.querySelectorAll(`[${FOCUS}]`)) if (x !== el) x.removeAttribute(FOCUS);
    if (this.el !== el && this.el && isText(this.el)) this.el.blur();
    this.el = el;
    if (!el) return;
    if (!el.hasAttribute(FOCUS)) { el.setAttribute(FOCUS, ''); el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }
    this.key = labelOf(el);
    this.box = el.getBoundingClientRect();
    this.memory.set(this.layer, this.key);
    this.place.seen?.(el);
  }

  /** La pantalla cambia sola todo el tiempo: se vuelve a encontrar lo que estaba marcado, o lo que corresponda. */
  refresh(now) {
    this.checked = now;
    const layer = topLayer(), place = placeOf(layer), moved = layer !== this.layer || place !== this.place;
    if (moved) {
      if (this.layer) this.since = now;
      if (layer.matches('dialog')) raiseBar();
      Object.assign(this, { layer, place });
      this.mark(null);
      this.key = this.memory.get(layer);
      this.wanted = null;
    }
    const items = this.items = place.items(layer);
    if (this.wanted) {
      const el = document.querySelector(this.wanted.sel);
      if (el && items.includes(el)) { this.wanted = null; this.mark(el); } else if (now > this.wanted.until) this.wanted = null;
    }
    if (!items.includes(this.el)) {
      const same = this.key !== undefined && items.find((x) => labelOf(x) === this.key);
      this.mark(same || (moved || !this.box ? place.start(layer, items) : (place.lost ?? place.start)(layer, items, this.box)) || null);
    }
    this.hints = place.hints(layer, this.el, items, { focus: (el) => this.mark(el), restart: () => { this.mark(null); this.key = undefined; }, want: (sel) => { this.wanted = { sel, until: performance.now() + WANT_MS }; } });
    const shown = [...(items.length > 1 ? [{ key: 'cruz', label: 'Moverte' }] : []), ...this.hints, { key: 'Menu', label: 'Ayuda' }];
    showBar({ hints: shown.sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key)) });
  }

  press(key, now) {
    signal(key === 'A' || key === 'B');
    if (key === 'Menu') return toggleHelp();
    if (WAYS.includes(key)) return this.move(key);
    if (key === 'A' && this.layer.id !== 'app' && now - this.since < NEW_MS) return;
    const hint = this.hints.find((x) => x.key === key);
    if (hint) hint.run(); else if (key === 'A' && !this.el) touchAnywhere();
  }

  move(way) {
    const { el, layer, place, items } = this;
    if (!el) return;
    if (isSlider(el) && (way === 'left' || way === 'right')) return slide(el, way);
    const next = place.move(el, items, way, layer);
    if (next) this.mark(next); else if (way === 'up' || way === 'down') scrollBy(layer, el, way === 'up' ? -140 : 140);
  }
}

export const followControl = () => new Control();

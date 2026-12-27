// La mesa del Solitario: 52 cartas que existen todo el tiempo y viajan solas a donde les toca. Se le dice cómo está todo (show) y ella mueve lo que haya cambiado.
import { h } from '../../../ui/dom.js';
import { cardsOf, COLUMNS, KING, SUITS } from '../rules.js';
import { SUITS as SIGNS } from '../../../engine/cards.js';
import { nameOf } from '../words.js';
import { faceFor } from './faces.js';
import { watchGestures } from './gestures.js';
import { fanOf, layoutFor } from './layout.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const TRAVEL_MS = 260;
const SHOWN = 3; // cuántas del pozo se ven

export class Board {
  /** on: { tap(de dónde), can(de dónde, a dónde), drop(de dónde, a dónde), lift(), miss(cartas) }. De dónde: { from, at, count }; a dónde: 'h' o el número de una columna. */
  constructor(on) {
    this.on = on;
    this.cards = Array.from({ length: 52 }, (_, card) => {
      const front = h('img.front', { alt: '', draggable: false }), back = h('img.back', { alt: '', draggable: false });
      const el = h('button.scard', { type: 'button', 'data-card': card, tabindex: -1, on: { click: (e) => { if (!e.detail) this.#tap(el); } } }, h('span.tilt', {}, back, front)); // sin detalle: vino del teclado
      return { card, el, front, back, tilt: el.firstChild, x: 0, y: 0, z: 0, up: null, place: null };
    });
    const slot = (id, label, body) => h('div.soli-slot', { 'data-slot': id, 'aria-label': label, class: id[0] }, body);
    this.slots = { s: slot('s', 'Mazo', h('span', {}, '↻')), h: SIGNS.map((s, i) => slot(`h${i}`, `Casa de ${s.name}`, h('span', { class: s.color }, s.symbol))), c: Array.from({ length: COLUMNS }, (_, i) => slot(`c${i}`, `Columna ${i + 1}`)) };
    this.aim = h('div.soli-aim', { hidden: true });
    this.element = h('div.soli-board', {}, h('div.soli-felt', {}, this.slots.s, this.slots.h, this.slots.c, this.cards.map((c) => c.el), this.aim));
    this.felt = this.element.firstChild;
    this.felt.addEventListener('mousedown', (e) => e.preventDefault()); // tocar una carta no le deja el marco del teclado
    this.release = watchGestures(this.felt, {
      grab: (el) => this.#grab(el), tap: (el) => this.#tap(el),
      move: (item, dx, dy) => this.#drag(item, dx, dy),
      drop: (item, dx, dy) => this.#drop(item, dx, dy),
      back: (item) => this.#back(item),
    });
    this.watch = new ResizeObserver(() => this.#fit());
    this.watch.observe(this.element);
  }
  destroy() { this.watch.disconnect(); clearTimeout(this.settling); }

  // ── Medidas ─────────────────────────────────────────────────────────────

  #fit() {
    const { clientWidth: W, clientHeight: H } = this.felt;
    if (!W || (W === this.W && H === this.H)) return;
    this.release();
    Object.assign(this, { W, H, at: layoutFor(W, H) });
    const { cw, ch, rails } = this.at;
    this.element.classList.toggle('rails', rails);
    this.felt.style.setProperty('--sw', `${cw}px`);
    this.felt.style.setProperty('--sh', `${ch}px`);
    this.dressCards();
    const put = (el, { x, y }) => { el.style.transform = `translate(${x}px, ${y}px)`; };
    put(this.slots.s, this.at.stock);
    this.slots.h.forEach((el, i) => put(el, this.at.homes[i]));
    this.slots.c.forEach((el, i) => put(el, this.at.cols[i]));
    if (this.state) this.show(this.state, { still: true });
    this.ready?.();
  }
  /** Las imágenes, según el tamaño y el mazo elegido. */
  dressCards() { for (const c of this.cards) { c.front.src = faceFor(c.card, this.at.cw); c.back.src = faceFor(null, this.at.cw); } }
  /** Resuelve cuando ya se sabe cuánto mide. */
  measured() { return this.at ? Promise.resolve() : new Promise((ok) => { this.ready = ok; }); }

  // ── Todo en su lugar ────────────────────────────────────────────────────

  /** Dónde va cada carta: [{ card, x, y, up, flat: sin sombra, place }], de abajo hacia arriba en cada montón. */
  #targets(state) {
    const { stock, waste, homes, cols } = this.at, out = [];
    state.stock.forEach((card, i, all) => { const k = Math.min(i, 24) * .1; out.push({ card, x: stock.x - k, y: stock.y - k, up: false, flat: i < all.length - 1, place: { from: 'stock' } }); });
    const n = state.waste.length, first = Math.max(0, n - SHOWN);
    state.waste.forEach((card, i) => { const k = Math.max(0, i - first); out.push({ card, x: waste.x + k * waste.dx, y: waste.y + k * waste.dy, up: true, flat: i < first, place: i === n - 1 ? { from: 'waste', count: 1 } : { from: 'waste', deep: true } }); });
    state.homes.forEach((top, suit) => { for (let r = 0; r < top; r++) out.push({ card: suit * 13 + r, x: homes[suit].x, y: homes[suit].y, up: true, flat: r < top - 1, place: r === top - 1 ? { from: 'home', at: suit, count: 1 } : { from: 'home', at: suit, deep: true } }); });
    state.cols.forEach(({ down, up }, at) => {
      const ys = fanOf(this.at, cols[at].y, down.length, up.length);
      [...down, ...up].forEach((card, i, all) => out.push({ card, x: cols[at].x, y: ys[i], up: i >= down.length, place: i >= down.length ? { from: 'col', at, count: all.length - i } : { from: 'col', at, deep: true } }));
    });
    return out;
  }

  /**
   * Muestra la mesa así. still: sin viaje. step: ms entre una carta y la siguiente, si van en fila (order dice cuáles y en qué orden). ms: cuánto dura cada viaje.
   * Devuelve cuánto se demora todo.
   */
  show(state, { still = false, step = 0, order = null, ms = TRAVEL_MS } = {}) {
    this.state = state;
    if (!this.at) return 0;
    still ||= calm.matches || document.hidden;
    const targets = this.#targets(state);
    let longest = 0;
    this.felt.classList.toggle('still', still);
    this.felt.style.setProperty('--ms', `${ms}ms`);
    targets.forEach((t, i) => {
      const c = this.cards[t.card], moved = Math.abs(c.x - t.x) + Math.abs(c.y - t.y) > .5 || c.held, turned = c.up !== null && c.up !== t.up;
      const place = order ? order.indexOf(t.card) : 0, delay = still || place < 0 ? 0 : place * step;
      c.held = false;
      c.el.classList.remove('held');
      c.el.style.transitionDelay = `${delay}ms`;
      if (moved || c.z !== i) c.el.style.zIndex = moved && !still ? 200 + (order ? place : i) : i;
      if (moved) c.el.style.transform = `translate(${t.x}px, ${t.y}px)`;
      if (c.up !== t.up) this.#turn(c, t.up, turned && !still, delay + (moved ? 0 : 70));
      c.el.classList.toggle('flat', !!t.flat);
      Object.assign(c, { x: t.x, y: t.y, z: i, place: t.place });
      this.#label(c, t);
      if (moved && !still) longest = Math.max(longest, delay + ms);
    });
    clearTimeout(this.settling);
    this.settling = setTimeout(() => { for (const c of this.cards) { c.el.style.zIndex = c.z; c.el.style.transitionDelay = ''; } }, longest + 20);
    this.slots.s.classList.toggle('spent', !state.stock.length && !state.waste.length);
    return longest;
  }
  #turn(c, up, seen, delay) {
    c.up = up;
    if (!seen) return void c.el.classList.toggle('up', up);
    c.tilt.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 95, delay, easing: 'ease-in' }).finished.catch(() => {}).then(() => {
      c.el.classList.toggle('up', c.up);
      c.tilt.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 130, easing: 'ease-out' });
    });
  }
  /** Para quien usa teclado o lector de pantalla: sólo se llega a lo que se puede tocar. */
  #label({ el, card }, { place, up }) {
    const top = place.from === 'stock' ? this.state.stock.at(-1) === card : !place.deep;
    el.tabIndex = top ? 0 : -1;
    el.setAttribute('aria-hidden', String(!top));
    el.setAttribute('aria-label', place.from === 'stock' ? `Mazo, ${this.state.stock.length} cartas` : up ? `${nameOf(card)}${place.from === 'waste' ? ', en el pozo' : place.from === 'home' ? ', en su casa' : `, columna ${place.at + 1}`}` : 'Carta tapada');
  }

  /** Antes de repartir: las 52 en el mazo, boca abajo. */
  gather() {
    if (!this.at) return;
    this.felt.classList.add('still');
    for (const c of this.cards) { Object.assign(c, { x: this.at.stock.x, y: this.at.stock.y, up: false }); c.el.style.transform = `translate(${c.x}px, ${c.y}px)`; c.el.classList.remove('up'); }
    void this.felt.offsetWidth; // que se dibuje ahí antes de salir
  }

  // ── Tocar y arrastrar ───────────────────────────────────────────────────

  #placeOf(el) {
    if (el.dataset.slot) return el.dataset.slot === 's' ? { from: 'stock' } : null;
    return this.cards[el.dataset.card].place;
  }
  #tap(el) { const place = this.#placeOf(el); return place ? this.on.tap(place) : false; }
  #grab(el) {
    const place = this.#placeOf(el);
    if (!place || place.deep || place.from === 'stock') return null;
    const list = cardsOf(this.state, place).map((card) => this.cards[card]);
    if (!list.length) return null;
    this.felt.classList.remove('still');
    list.forEach((c, i) => { c.held = true; c.el.classList.add('held'); c.el.style.zIndex = 400 + i; c.el.style.transitionDelay = ''; });
    const targets = [...this.at.cols.map((_, i) => i), 'h'].filter((to) => this.on.can(place, to)).map((to) => ({ to, ...this.#boxOf(to, list[0].card) }));
    this.on.lift();
    return { place, list, targets };
  }
  /** El lugar que ocupa un destino: una columna llega un poco más abajo que su última carta. */
  #boxOf(to, card) {
    const { cw, ch, homes, cols } = this.at;
    if (to === 'h') { const { x, y } = homes[Math.floor(card / 13)]; return { x, y, h: ch, top: y }; }
    const { down, up } = this.state.cols[to], last = down.length + up.length ? this.cards[(up.at(-1) ?? down.at(-1))].y : cols[to].y;
    return { x: cols[to].x, y: cols[to].y, h: last - cols[to].y + ch * 1.5, top: last };
  }
  /** El destino que la carta cubre más, entre los que se pueden; con un poco basta. */
  #over({ list: [c], targets }, dx, dy) {
    const { cw, ch } = this.at, [x, y] = [c.x + dx, c.y + dy], near = cw * .22;
    let best = null, most = cw * ch * .06;
    for (const t of targets) {
      const area = Math.max(0, Math.min(x + cw, t.x + cw + near) - Math.max(x, t.x - near)) * Math.max(0, Math.min(y + ch, t.y + t.h + near) - Math.max(y, t.y - near));
      if (area > most) { most = area; best = t; }
    }
    return best;
  }
  #drag(item, dx, dy) {
    for (const c of item.list) c.el.style.transform = `translate(${c.x + dx}px, ${c.y + dy}px)`;
    const over = this.#over(item, dx, dy);
    if (over === item.over) return;
    item.over = over;
    this.aim.hidden = !over;
    if (over) this.aim.style.transform = `translate(${over.x}px, ${over.top}px)`;
  }
  #drop(item, dx, dy) {
    const over = this.#over(item, dx, dy);
    this.aim.hidden = true;
    if (over) this.on.drop(item.place, over.to); else this.#back(item);
  }
  #back() { this.aim.hidden = true; this.show(this.state); }

  // ── Señas ───────────────────────────────────────────────────────────────

  /** Eso no se puede mover: las cartas se sacuden. */
  shake(place) {
    for (const card of cardsOf(this.state, place)) this.cards[card].tilt.animate([0, -5, 5, -3, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 260 });
  }
  /** Muestra una jugada sin hacerla: las cartas se encienden, van hasta ahí y vuelven. */
  suggest(place, to) {
    this.calm();
    if (place.from === 'stock') { const top = this.state.stock.at(-1), el = top === undefined ? this.slots.s : this.cards[top].el; el.classList.add('hinted'); return; }
    const list = cardsOf(this.state, place).map((card) => this.cards[card]), box = this.#boxOf(to, list[0].card), { ch } = this.at;
    const empty = to === 'h' || !this.state.cols[to].up.length, dx = box.x - list[0].x, dy = box.top + (empty ? 0 : ch * .26) - list[0].y;
    list.forEach((c, i) => {
      c.el.classList.add('hinted');
      if (calm.matches) return;
      c.el.style.zIndex = 300 + i;
      c.tilt.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px)`, offset: .38 }, { transform: `translate(${dx}px, ${dy}px)`, offset: .62 }, { transform: 'none' }], { duration: 1500, easing: 'cubic-bezier(.4, 0, .3, 1)', iterations: 2 }).finished.then(() => { c.el.style.zIndex = c.z; }, () => { c.el.style.zIndex = c.z; });
    });
    this.aim.hidden = false;
    this.aim.style.transform = `translate(${box.x}px, ${box.top}px)`;
  }
  /** Apaga la pista. */
  calm() {
    this.aim.hidden = true;
    for (const c of this.cards) if (c.el.classList.contains('hinted')) { c.el.classList.remove('hinted'); for (const a of c.tilt.getAnimations()) a.cancel(); }
    this.slots.s.classList.remove('hinted');
  }
  /** Una carta que llegó a su casa: un destello breve. */
  glow(card) {
    if (calm.matches) return;
    const { el } = this.cards[card];
    el.classList.remove('home-in'); void el.offsetWidth; el.classList.add('home-in');
  }

  /** Dónde están las casas y cuánto mide una carta, en la pantalla, para la cascada del final. */
  get homes() { const r = this.felt.getBoundingClientRect(); return { cw: this.at.cw, ch: this.at.ch, spots: this.at.homes.map(({ x, y }) => ({ x: x + r.left, y: y + r.top })) }; }
  /** Quita una carta de la vista: la tomó la cascada. */
  hide(card) { this.cards[card].el.style.visibility = 'hidden'; }
}
export const CARDS_EACH = KING, HOMES = SUITS;

// La puerta de Online, en el inicio: el botón para entrar a la sala y el teclado para marcar su código. No sabe de la conexión: avisa con enter y le dicen con stop.
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { avatar } from '../../../ui/card-view.js';
import { CODE_LENGTH } from '../protocol.js';
import { digits } from './digits.js';
import { wonButton } from './rival.js';

export class Door {
  /** won: lo ganado en este modo (index.js). url: '' si no hay servidor. code: el que ya sirvió en este equipo. seat: la partida en que quedó, { label, faces }. note: { text, paused, wrong } que mostrar. enter(código, borrar la que está en pausa). */
  constructor({ won, url, code = '', seat, note, enter, cancel }) {
    Object.assign(this, { url, code: code ?? '', seat, note, on: { enter, cancel } });
    this.known = this.code.length === CODE_LENGTH; // el código es el guardado: no se muestra
    this.go = h('div.go');
    this.boxes = h('div.digits', { role: 'img' });
    this.says = h('p', { role: 'status' });
    const key = (n) => h('button', { type: 'button', on: { click: () => this.#type(String(n)) } }, String(n));
    this.pad = h('div.pad', {}, [1, 2, 3, 4, 5, 6, 7, 8, 9].map(key), h('span'), key(0),
      h('button.erase', { type: 'button', 'aria-label': 'Borrar', on: { click: () => this.#erase() } }, icon('erase')));
    this.join = h('div.join', {}, h('div', {}, h('h2', {}, 'Entrar a la sala'), this.says, this.boxes), this.pad);
    this.panel = h('section', {}, this.join, wonButton(won));
    this.listen = (e) => {
      if (this.panel.hidden || !this.panel.isConnected || document.querySelector('dialog[open]') || e.target.matches?.('input:not([type=radio])')) return;
      if (/^\d$/.test(e.key)) this.#type(e.key); else if (e.key === 'Backspace') this.#erase();
    };
    this.repaint = () => this.#paint();
    document.addEventListener('keydown', this.listen);
    for (const ev of ['online', 'offline']) addEventListener(ev, this.repaint);
    this.#paint();
  }

  destroy() {
    document.removeEventListener('keydown', this.listen);
    for (const ev of ['online', 'offline']) removeEventListener(ev, this.repaint);
  }

  /** No se pudo entrar, o se canceló. */
  stop(note = null) {
    this.busy = false;
    this.note = note;
    if (note?.wrong) { this.code = ''; this.known = false; } // a marcarlo de nuevo
    this.#paint();
  }

  get closed() { return this.busy || !this.url || navigator.onLine === false; }
  #type(n) {
    if (this.closed) return;
    if (this.known || this.code.length >= CODE_LENGTH) { this.known = false; this.code = ''; }
    this.note = null;
    this.code += n;
    if (this.code.length === CODE_LENGTH) this.#enter(); else this.#paint();
  }
  #erase() {
    if (this.closed) return;
    this.code = this.known ? '' : this.code.slice(0, -1);
    this.known = false;
    this.note = null;
    this.#paint();
  }
  #enter(fresh = false) {
    this.busy = true;
    this.#paint();
    this.on.enter(this.code, fresh);
  }

  #paint() {
    const { closed, busy, seat, note } = this, full = this.code.length === CODE_LENGTH, offline = this.url && navigator.onLine === false;
    this.join.classList.toggle('closed', closed && !busy);
    for (const b of this.pad.querySelectorAll('button')) b.disabled = closed;
    this.boxes.replaceChildren(...digits(this.code, this.known));
    this.boxes.setAttribute('aria-label', this.known ? 'Código guardado' : this.code ? `Vas en ${[...this.code].join(' ')}` : 'Sin marcar');
    this.says.classList.toggle('warn', !!(note || offline || !this.url));
    this.says.textContent = busy ? 'Entrando…' : !this.url ? 'La sala todavía no está abierta.' : offline ? 'Sin conexión. Este modo necesita internet; los demás se juegan igual.'
      : note?.text ?? (this.known ? 'Este equipo ya tiene el código. Toca «Entrar» y aparecen los demás.' : 'Marca el código de la sala. Al poner el último número, entras.');
    const big = (label, click, cls = 'solid') => h(`button.btn.${cls}.big`, { type: 'button', disabled: closed, on: { click } }, label);
    this.go.replaceChildren(...(busy ? [big('Entrando…'), h('button.btn.soft.big', { type: 'button', on: { click: () => { this.on.cancel(); this.stop(); } } }, 'Cancelar')]
      : note?.paused ? [big('Empezar otra', () => this.#enter(true)), h('p.hint', {}, 'La que está en pausa se borra')]
        : seat && this.known ? [h('button.btn.solid.big.resume', { type: 'button', disabled: closed, on: { click: () => this.#enter() } },
          h('span', {}, h('strong', {}, 'Continuar'), h('small', {}, seat.label)), h('span.faces', { 'aria-hidden': 'true' }, seat.faces.map((p) => avatar(p) ?? '')))]
          : [h('button.btn.solid.big', { type: 'button', disabled: closed || !full, on: { click: () => this.#enter() } }, 'Entrar'), h('p.hint', {}, 'Hasta tres personas, cada una en su equipo')]));
  }
}

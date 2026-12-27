// Mirar las cartas del compañero: un botón en su puesto, sólo en el turno propio. Mientras se mantiene apretado, la zona de armado y la mano
// muestran las de él, en el orden en que las tiene. Son un dibujo aparte (.twin): las propias quedan debajo, sin tocar, y lo que se ve no se puede jugar.
import { h, $ } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { TableView } from '../../../ui/table-view.js';
import { analyzeOpening } from '../../../engine/melds.js';
import { arranged } from '../../arranged.js';
import { mateOf } from '../../teams.js';

const TAP_MS = 350; // más corto que esto fue un toque: se explica cómo se usa
const MATE = mateOf(0);
const END = ['pointerup', 'pointercancel', 'blur', 'pagehide'];
const STILL = { origins: new Map(), delays: new Map(), reveal: null, deal: false };

export class Peek {
  /** model(): lo que se está dibujando en la mesa. say(texto): un aviso en ella. closed(): se soltó el botón. */
  constructor({ model, say, closed }) {
    Object.assign(this, { model, say, closed, twins: [] });
    this.end = () => this.close(true);
    this.hidden = () => document.hidden && this.close();
    for (const type of END) addEventListener(type, this.end);
    document.addEventListener('visibilitychange', this.hidden);
  }
  destroy() {
    this.close();
    for (const type of END) removeEventListener(type, this.end);
    document.removeEventListener('visibilitychange', this.hidden);
  }

  get open() { return this.twins.length > 0; }
  get name() { return this.model().state.players[MATE].name; }

  /** Deja el botón en el puesto del compañero, que se dibuja de nuevo con cada jugada. mate: sus cartas (protocol.js), o null si no es el turno propio. */
  place(root, mate) {
    Object.assign(this, { root, mate });
    const count = $(`[data-seat="${MATE}"] .count`, root);
    $('.peek', root)?.remove();
    if (!count || !mate?.hand.length) return;
    const button = h('button.peek', {
      type: 'button', 'aria-label': `Mantén apretado para ver las cartas de ${this.name}`,
      on: {
        pointerdown: (e) => { if (e.button === 0) this.#start(); },
        contextmenu: (e) => e.preventDefault(),
        keydown: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) this.#start(); } },
        keyup: () => this.close(),
      },
    }, h('b', {}, String(mate.hand.length)), icon('eye'));
    button.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); // que Safari no lo tome como apretar largo sobre un texto
    count.append(button);
  }

  /** Las movió mientras se miraban. */
  update(mate) {
    this.mate = mate;
    if (this.open) this.#draw();
  }

  #start() {
    if (this.open) return;
    this.since = performance.now();
    this.#draw();
  }

  #draw() {
    this.#erase();
    const model = this.model(), { state, round } = model, down = state.downTurn[MATE] !== null, { slots, rack } = arranged(this.mate, { needs: round.needs, rules: state.rules, down });
    const none = new Set(), view = new TableView(h('div'), {});
    view.render({
      ...model, down, rack, slots: slots.map((cards, i) => ({ cards, status: cards.length ? analyzeOpening(round.needs[i], cards, state.rules) : { ok: false, reason: '' } })),
      selected: none, useful: none, layOffIds: [], fresh: null, canAdd: false, canLayDown: false, canDiscard: false, prompt: { who: MATE, text: `Las cartas de ${this.name}` },
    }, STILL);
    view.destroy();
    for (const zone of ['builder', 'rack', 'prompt']) {
      const twin = view.el[zone];
      if (twin.hidden) continue; // ya se bajó: donde se arma no hay nada
      twin.classList.add('twin');
      twin.inert = true;
      $(`.${zone}`, this.root).after(twin);
      this.twins.push(twin);
    }
    this.root.classList.add('peeking');
    this.root.classList.toggle('mate-down', down);
  }

  #erase() {
    for (const x of this.twins) x.remove();
    this.twins = [];
    this.root?.classList.remove('peeking', 'mate-down');
  }

  /** released: lo soltó la persona. */
  close(released = false) {
    if (!this.open) return;
    this.#erase();
    if (released && performance.now() - this.since < TAP_MS) this.say(`Mantén apretado el ojo para ver las cartas de ${this.name}`);
    this.closed();
  }
}

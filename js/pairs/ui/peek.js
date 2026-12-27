// Mirar las cartas del compañero: un botón en su puesto, sólo en el turno propio. Un toque y la zona de armado y la mano muestran las de él,
// en el orden en que las tiene; otro toque, en cualquier parte, y vuelven las propias. Son un dibujo aparte (.twin): las propias quedan debajo, sin tocar, y lo que se ve no se puede jugar.
import { h, $ } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { TableView } from '../../ui/table-view.js';
import { analyzeOpening } from '../../engine/melds.js';
import { arranged } from '../arranged.js';
import { mateOf } from '../teams.js';

const MATE = mateOf(0);
const STILL = { origins: new Map(), delays: new Map(), reveal: null, deal: false };

export class Peek {
  /** model(): lo que se está dibujando en la mesa. closed(): se dejaron de mirar. */
  constructor({ model, closed }) {
    Object.assign(this, { model, closed, twins: [] });
    this.away = (e) => { if (e.target === this.root) this.close(); }; // con las de él a la vista, lo demás de la mesa no recibe toques (css/pairs.css)
    this.hidden = () => document.hidden && this.close();
    document.addEventListener('visibilitychange', this.hidden);
  }
  destroy() {
    this.close();
    document.removeEventListener('visibilitychange', this.hidden);
  }

  get open() { return this.twins.length > 0; }
  get name() { return this.model().state.players[MATE].name; }

  /** Deja el botón en el puesto del compañero, que se dibuja de nuevo con cada jugada. mate: sus cartas (arranged.js), o null si no es el turno propio. */
  place(root, mate) {
    Object.assign(this, { root, mate });
    const seat = $(`[data-seat="${MATE}"]`, root);
    $('.peek', root)?.remove();
    seat?.classList.toggle('can-peek', !!mate?.hand.length);
    if (!seat || !mate?.hand.length) return;
    this.button = h('button.peek', { type: 'button', on: { click: () => (this.open ? this.close() : this.#draw()) } });
    this.#name();
    seat.append(this.button);
  }

  /** Lo que dice el botón: lo que pasa al tocarlo. */
  #name() {
    const n = this.mate.hand.length, cards = n === 1 ? 'carta' : 'cartas';
    this.button.setAttribute('aria-label', this.open ? 'Volver a mis cartas' : `Ver las cartas de ${this.name}`);
    this.button.replaceChildren(icon('eye'), this.open ? h('span', {}, 'Volver a las mías') : h('span', {}, n === 1 ? 'Ver su ' : 'Ver sus ', h('b', {}, n === 1 ? cards : `${n} ${cards}`)));
  }

  /** Las movió mientras se miraban. */
  update(mate) {
    this.mate = mate;
    if (this.open) this.#draw();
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
      if (zone === 'prompt') twin.replaceChildren(h('b', {}, `Las cartas de ${this.name}`), h('button.btn.solid.to-mine', { type: 'button', on: { click: () => this.close() } }, 'Volver a mis cartas'));
      else twin.inert = true;
      $(`.${zone}`, this.root).after(twin);
      this.twins.push(twin);
    }
    this.root.classList.add('peeking');
    this.root.classList.toggle('mate-down', down);
    this.root.addEventListener('click', this.away);
    this.#name();
  }

  #erase() {
    for (const x of this.twins) x.remove();
    this.twins = [];
    this.root?.classList.remove('peeking', 'mate-down');
    this.root?.removeEventListener('click', this.away);
  }

  close() {
    if (!this.open) return;
    this.#erase();
    this.closed();
  }
}

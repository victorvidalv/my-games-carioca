// Quien juega con la persona es una CPU y ya se puede bajar: lo pregunta antes. Va sobre la zona de armado, sin tapar la mano ni lo que hay en la mesa.
// En línea no detiene nada: si no se contesta a tiempo, decide sola. Los demás no se enteran.
import { h, $ } from '../../ui/dom.js';
import { avatar, picture } from '../../ui/card-view.js';
import { tidy } from '../../engine/melds.js';
import { mateOf } from '../teams.js';

const MATE = mateOf(0);
const CARE_MS = 350; // recién aparecido no se contesta: el dedo podía venir a otra cosa

export class Ask {
  /** answer(sí o no): lo que contestó la persona. */
  constructor({ answer }) { this.answer = answer; }
  destroy() { this.close(); }

  /** Lo deja en la mesa, o lo saca. question: { groups: con qué se bajaría, left: cuántas le quedarían, until: hasta cuándo se puede contestar, Infinity si no hay apuro }, o null. */
  place(root, question, { state, round }) {
    if (question !== this.question) { this.close(); this.question = question; }
    const left = question && question.until - performance.now();
    if (!question || left <= 0) return this.close();
    this.box ??= this.#draw(question, state, round, left);
    if (this.box.parentNode !== root) root.append(this.box);
    this.box.style.bottom = `${root.getBoundingClientRect().bottom - $('.bar', root).getBoundingClientRect().top + 6}px`;
  }

  #draw({ groups, left }, state, { needs }, ms) {
    const since = performance.now(), mate = state.players[MATE];
    const choice = (cls, yes, label) => h(`button.btn.${cls}`, { type: 'button', on: { click: () => { if (performance.now() - since < CARE_MS) return; this.close(); this.answer(yes); } } }, label);
    const hurry = Number.isFinite(ms);
    if (hurry) this.late = setTimeout(() => this.close(), ms);
    return h('section.ask', { role: 'alertdialog', 'aria-label': `${mate.name} pregunta si se baja`, style: hurry && `--ms:${Math.round(ms)}ms` },
      h('div.ask-who', {}, avatar(mate), h('div', {}, h('strong', {}, '¿Me bajo?'), h('small', {}, left ? `Me ${left === 1 ? 'quedaría 1 carta' : `quedarían ${left} cartas`}` : 'Con esto cierro la ronda'))),
      h('div.ask-cards', {}, groups.map((cards, i) => h('div', {}, tidy(needs[i], cards, state.rules).map((c) => picture(c))))),
      h('div.ask-answer', {}, choice('soft', false, 'No, espera'), choice('solid', true, 'Sí, bájate')),
      hurry && h('i.ask-time', { 'aria-hidden': 'true' }));
  }

  close() {
    clearTimeout(this.late);
    this.box?.remove();
    this.box = null;
  }
}

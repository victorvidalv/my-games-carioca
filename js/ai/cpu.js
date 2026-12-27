// Un rival: junta su nivel (qué tan bien piensa) con su estilo (a qué juega).
// Recibe sólo game.view(p): nunca ve manos ajenas ni el mazo.
//   memory.js  qué cartas ha visto pasar        draw.js     pozo o mazo
//   reader.js  qué junta el siguiente y cuánto  laydown.js  bajarse o esperar
//              falta para que alguien cierre    layoff.js   agregar a la mesa
//   clues.js   qué le sirve al siguiente        discard.js  qué botar
//   outlook.js cuánto vale una mano
import { chooseDiscard } from './discard.js';
import { wantsDiscard } from './draw.js';
import { planLayDown, shouldWait } from './laydown.js';
import { bestLayOffs, firstLayOff, shouldHoard } from './layoff.js';
import { LEVELS } from './levels.js';
import { getStyle, pickMask } from './styles.js';

export class Cpu {
  memo = {}; // lo que recuerda de un turno a otro
  holding = false; // se está guardando la jugada
  mask = null; // el estilo de esta ronda, si improvisa
  // Lo que alguien de afuera puede sumarle a su criterio. Por su cuenta, nada.
  regret = () => 0; // cuánto más le cuesta botar cada carta
  favor = null; // cuánto le conviene, además, bajarse con esas combinaciones

  /** style: uno de los de styles.js. Sin él juega como cualquiera de su nivel. */
  constructor(level, rng = Math.random, style = null) {
    this.level = Object.hasOwn(LEVELS, level) ? level : 'normal';
    this.skill = LEVELS[this.level];
    this.rng = rng;
    this.#wear(style);
    this.improvises = this.style.masks;
  }

  #wear(id) {
    this.styleId = id;
    this.style = getStyle(id, this.level);
    this.block = this.style.block ?? this.skill.block;
    this.caution = this.skill.caution * this.style.caution;
  }

  slip(what) { return this.rng() < this.skill[what] * (what === 'mistake' ? this.style.focus : this.style.eyes); }

  /** Notas de esta ronda; al repartir de nuevo parten en blanco. */
  round(view) {
    if (view.duel && !this.dueling) { // en un duelo se juega distinto
      this.dueling = true;
      this.skill = { ...this.skill, ...this.skill.duel };
      this.#wear(this.styleId);
    }
    const deal = view.history[0]?.card.id, seen = view.history.length;
    if (this.memo.deal !== deal || seen < this.memo.seen) {
      this.memo = { deal, turn: 0, waited: 0, hoarded: 0, letGo: false, whim: false, took: null, fresh: {} };
      if (this.improvises) this.#wear(this.mask = pickMask(view, this.skill, this.rng, this.mask));
    }
    this.memo.seen = seen;
    return this.memo;
  }

  /** Próxima acción válida. Se llama repetidamente hasta que descarta. */
  next(view) {
    const memo = this.round(view);
    if (view.phase === 'draw') {
      memo.turn++;
      this.holding = false;
      const take = wantsDiscard(view, this);
      memo.took = take ? view.discardTop.id : null;
      if (take) memo.fresh[memo.took] = memo.turn;
      return { type: take ? 'drawDiscard' : 'drawStock' };
    }
    if (!view.down) {
      const plan = planLayDown(view, this);
      this.holding = !!plan && shouldWait(view, plan, this);
      if (plan && !this.holding) return { type: 'layDown', groups: plan.groups };
    }
    if (view.canLayOff && !shouldHoard(view, this)) {
      const move = this.skill.chains ? bestLayOffs(view.hand, view).moves[0] : firstLayOff(view.hand, view);
      if (move) return move;
    }
    return { type: 'discard', card: chooseDiscard(view, this).id };
  }
}

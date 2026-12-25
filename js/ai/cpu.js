// Un rival: junta su nivel (qué tan bien piensa) con su estilo (cómo le gusta jugar).
// Recibe sólo game.view(p): nunca ve manos ajenas ni el mazo.
//   memory.js  qué cartas ha visto pasar        draw.js     pozo o mazo
//   reader.js  qué junta el siguiente y cuánto  laydown.js  bajarse o esperar
//              falta para que alguien cierre    layoff.js   agregar a la mesa
//   clues.js   qué le sirve al siguiente        discard.js  qué botar
//   outlook.js cuánto vale una mano
import { chooseDiscard } from './discard.js';
import { wantsDiscard } from './draw.js';
import { planLayDown, shouldWait } from './laydown.js';
import { bestLayOffs, firstLayOff } from './layoff.js';
import { LEVELS } from './levels.js';
import { getStyle } from './styles.js';

export class Cpu {
  memo = {}; // lo que recuerda de un turno a otro
  blind = {}; // lo que no ve este turno
  holding = false; // se está guardando la jugada

  constructor(level, rng = Math.random, style = 'neutral') {
    this.skill = LEVELS[level] ?? LEVELS.normal;
    this.style = typeof style === 'string' ? getStyle(style) : style;
    this.rng = rng;
    this.block = this.skill.block * this.style.block;
    this.caution = this.skill.caution * this.style.caution;
  }

  slip(what) { return this.rng() < this.skill[what]; }

  /** Notas de esta ronda; al repartir de nuevo parten en blanco. */
  round(view) {
    const deal = view.history[0]?.card.id, seen = view.history.length;
    if (this.memo.deal !== deal || seen < this.memo.seen) this.memo = { deal, waited: 0, letGo: false, whim: false, took: null };
    this.memo.seen = seen;
    return this.memo;
  }

  /** Próxima acción válida. Se llama repetidamente hasta que descarta. */
  next(view) {
    if (view.phase === 'draw') {
      this.blind = { meld: !view.players.some((p) => p.down) && this.slip('missMeld'), layOff: this.slip('missLayOff') };
      this.holding = false;
      const take = wantsDiscard(view, this);
      this.round(view).took = take ? view.discardTop.id : null;
      if (take && view.down) this.blind.layOff = false; // la tomó para agregarla
      return { type: take ? 'drawDiscard' : 'drawStock' };
    }
    if (!view.down && !this.blind.meld) {
      const plan = planLayDown(view, this);
      this.holding = !!plan && shouldWait(view, plan, this);
      if (plan && !this.holding) return { type: 'layDown', groups: plan.groups };
    }
    if (view.canLayOff && !this.blind.layOff) {
      const move = this.skill.chains ? bestLayOffs(view.hand, view).moves[0] : firstLayOff(view.hand, view);
      if (move) return move;
    }
    return { type: 'discard', card: chooseDiscard(view, this).id };
  }
}

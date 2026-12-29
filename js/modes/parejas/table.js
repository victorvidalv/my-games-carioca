// La mesa de Parejas: la de siempre (js/table/table.js), contada de a dos (js/pairs/ui). La CPU de enfrente juega para la persona: le muestra sus cartas cuando ella mira
// con el ojo y, si ya se puede bajar, le pregunta antes. Las otras dos también se ven entre ellas, pero eso no se cuenta.
import { TableController } from '../../table/table.js';
import { ME } from '../../table/table-base.js';
import { play } from '../../audio/index.js';
import { playWith, ready } from '../../pairs/ai/index.js';
import { mateOf } from '../../pairs/teams.js';
import { TEAM } from '../../pairs/ui/index.js';
import { partnerEnd } from '../../tessa/partner.js';
import { TESSA_ID } from '../../tessa/index.js';
import { tessaVoice } from '../../tessa/ui/talk.js';
import { pairTalk } from './talk/index.js';
import { pairDownLines, pairEndLines, pairPointLines, pairRoundLines } from './voice.js';

const MATE = mateOf(ME);

export class PairsTable extends TableController {
  /** talk: cómo se conversa, si no es como siempre (js/table/talker.js). */
  constructor(root, game, opts, talk = { dialogue: pairTalk(), voices: { [TESSA_ID]: tessaVoice } }) {
    super(root, game, opts, { scores: () => TEAM.showScores(game), talk });
    this.question = null; // lo que preguntó la pareja, mientras se espera la respuesta
    this.peek = TEAM.peek({ model: () => this.model, closed: () => { if (this.alive) this.render(); } });
    this.ask = TEAM.ask({ answer: (yes) => this.#answer(yes) });
  }

  destroy() {
    this.peek.destroy();
    this.ask.destroy();
    this.#answer(null); // que no quede nadie esperando
    super.destroy();
  }

  // ── De a dos ────────────────────────────────────────────────────────────

  ours(player) { return TEAM.ours(player); }
  get standings() { return TEAM.standings(this.game); }
  get outcome() { return TEAM.outcome(this.game); }
  showRound() { return TEAM.showRoundEnd(this.game, play); }
  showFinale(stars, onReveal, said, tessa, bye) { return TEAM.showFinale(this.game, onReveal, stars, said, { bye, again: !this.opts.late?.() }); }

  /** Las cartas de la pareja, mientras se puedan mirar: en el turno propio. */
  get mateCards() { return this.myTurn ? { hand: this.s.hands[MATE] } : null; }

  /** Cada CPU juega viendo las cartas de su compañera. La de la persona, antes de bajarse, le pregunta y espera lo que haga falta. */
  async decide(p) {
    const cpu = this.cpus[p], view = this.game.view(p), mateHand = this.s.hands[mateOf(p)], person = p === MATE, plan = person ? ready(cpu, view, mateHand) : null, told = plan ? await this.#ask(plan) : null;
    return playWith(cpu, view, mateHand, { told, person });
  }
  #ask(plan) {
    return new Promise((resolve) => {
      this.question = { ...plan, until: Infinity, resolve };
      play('turn');
      this.notice = null;
      this.render();
    });
  }
  /** yes: lo que contestó la persona, o null si se fue sin contestar. */
  #answer(yes) {
    const { question } = this;
    this.question = null;
    question?.resolve(yes);
    if (yes === false) this.talk({ type: 'waited' });
    if (yes !== null) this.render();
  }

  get guide() { return this.question ? { who: MATE, text: `${this.s.players[MATE].name} se puede bajar` } : super.guide; }

  /** Mientras se miran sus cartas no se redibuja nada: seguirían cambiando debajo. */
  render() {
    if (this.peek.open && this.mateCards) return;
    this.peek.close();
    super.render();
    this.peek.place(this.view.root, this.mateCards);
    this.ask.place(this.view.root, this.question, this.model);
  }

  // ── Lo que anuncia Luisa ────────────────────────────────────────────────

  roundLines() { const { rounds, roundIndex: i } = this.s; return pairRoundLines(rounds[i], i + 1, rounds.length); }
  downLines(player) { return pairDownLines(this.ours(player)); }
  pointLines(mine) { return pairPointLines(mine); }
  endLines(how, { stars, tiebreak }) {
    if (this.s.players[MATE].character === TESSA_ID) return partnerEnd(how);
    return pairEndLines(how, { stars, tiebreak });
  }
}

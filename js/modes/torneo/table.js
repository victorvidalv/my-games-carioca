// La mesa de un duelo del torneo: se cuentan las rondas ganadas y el resumen de la última basta para saber quién pasó.
import { STAGES } from '../../engine/rules.js';
import { duelWinner, duelWins } from '../../engine/scoring.js';
import { announce } from '../../app/announcer.js';
import { TableController } from '../../app/table.js';
import { duelRoundLines, roundLines } from '../../audio/voice.js';
import { versus } from '../../ui/points.js';
import { showDuelRound, showDuelScores } from './ui/duel-end.js';

export class DuelTable extends TableController {
  /** opts: lo de siempre y stage, la fase; board(), abre el cuadro; onDone(), después de mirar cómo terminó. */
  constructor(root, game, opts) {
    super(root, game, opts, { scores: () => showDuelScores(game, opts.stage, opts.board), talk: { facts: { final: opts.stage === STAGES.length - 1 } } });
  }

  /** La fase y la ronda, que se repite si empataron. */
  get label() {
    const { roundIndex: i, scores } = this.s;
    // Con la ronda recién terminada, scores ya trae su resultado: sólo cuentan las anteriores.
    const before = scores.slice(0, i), wins = duelWins(before);
    const which = before.length && duelWinner(before.at(-1)) === null ? 'Se repite la ronda' : wins.every((n) => n === this.game.goal - 1) ? `Van ${versus(...wins)}` : `Ronda ${wins[0] + wins[1] + 1}`;
    return `${STAGES[this.opts.stage].name} · ${which}`;
  }

  /** Lo que se dice del marcador va una vez: si la ronda se repite por empate, sólo se dice lo que toca. */
  announceRound() {
    const { rounds, roundIndex: i, scores, scoring } = this.s, id = rounds[i], wins = duelWins(scores), again = scores.length > 0 && duelWinner(scores.at(-1)) === null;
    return (!again && announce(`duelo-${wins.join('-')}`, duelRoundLines(id, wins, this.game.goal))) || announce(`ronda-${id}`, roundLines(id, i + 1, rounds.length, scoring));
  }

  get closesWithRound() { return true; }
  showRound() { return showDuelRound(this.game, this.opts.stage); }
}

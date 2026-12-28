// La mesa de un duelo del torneo. En Moderna se cuentan las rondas ganadas; en Clásica, los puntos, con el cierre de siempre. El resumen de la última ronda basta para saber quién pasó.
import { CLASSIC } from '../../engine/names.js';
import { roundsIn, STAGES } from '../../engine/rules.js';
import { duelWinner, duelWins } from '../../engine/scoring.js';
import { announce, tessaSays } from '../../table/announcer.js';
import { TableController } from '../../table/table.js';
import { withTessa } from '../../tessa/ui/peek.js';
import { duelPointLines, duelRoundLines, roundLines } from '../../audio/voice.js';
import { versus } from '../../ui/points.js';
import { play } from '../../audio/index.js';
import { showDuelRound, showDuelScores } from './ui/duel-end.js';
import { showPointsRound, showPointsScores } from './ui/points-end.js';

// En un duelo no se sabe cuántas rondas van a ser, y el primer lugar no dice nada: sólo son dos.
const NOT_HERE = ['ultima', 'mitad', 'primero', 'remontar'];

export class DuelTable extends withTessa(TableController, tessaSays, NOT_HERE) {
  /** opts: lo de siempre, con tessa (js/tessa/ui/peek.js), y stage, la fase; board(), abre el cuadro; onDone(), después de mirar cómo terminó. */
  constructor(root, game, opts) {
    super(root, game, opts, { scores: () => (game.byWins ? showDuelScores : showPointsScores)(game, opts.stage, opts.board), talk: { facts: { final: opts.stage === STAGES.length - 1 } } });
  }

  /** La fase y la ronda, que en Moderna se repite si empataron. */
  get label() {
    const { roundIndex: i, scores } = this.s, stage = STAGES[this.opts.stage];
    if (!this.game.byWins) { const n = roundsIn(stage, CLASSIC).length; return `${stage.name} · ${i < n ? `Ronda ${i + 1} de ${n}` : 'Desempate'}`; }
    // Con la ronda recién terminada, scores ya trae su resultado: sólo cuentan las anteriores.
    const before = scores.slice(0, i), wins = duelWins(before);
    const which = before.length && duelWinner(before.at(-1)) === null ? 'Se repite la ronda' : wins.every((n) => n === this.game.goal - 1) ? `Van ${versus(...wins)}` : `Ronda ${wins[0] + wins[1] + 1}`;
    return `${stage.name} · ${which}`;
  }

  /** Lo que se dice del marcador va una vez: si la ronda se repite por empate, sólo se dice lo que toca. */
  announceRound() {
    const { rounds, roundIndex: i, scores, scoring } = this.s, id = rounds[i];
    if (!this.game.byWins) {
      const [mine, theirs] = this.game.totals, lead = Math.sign(theirs - mine);
      return (i < 2 && announce(`duelo-puntos-${i}-${lead}`, duelPointLines(id, i, lead))) || announce(`ronda-${id}`, roundLines(id, i + 1, rounds.length, scoring));
    }
    const wins = duelWins(scores), again = scores.length > 0 && duelWinner(scores.at(-1)) === null;
    return (!again && announce(`duelo-${wins.join('-')}`, duelRoundLines(id, wins, this.game.goal))) || announce(`ronda-${id}`, roundLines(id, i + 1, rounds.length, scoring));
  }

  get closesWithRound() { return true; }
  showRound() { return this.game.byWins ? showDuelRound(this.game, this.opts.stage) : showPointsRound(this.game, this.opts.stage, play); }
}

// La mesa de la ruleta: se reparte primero, y con las cartas en la mano se gira para saber qué toca. Lo demás es la mesa de siempre.
import { showScores } from '../../ui/dialogs.js';
import { announce } from '../../table/announcer.js';
import { play } from '../../audio/index.js';
import { EventTable } from '../table.js';
import { eventLines } from '../voice.js';
import { spent, spinner } from './rules.js';
import { clearWheel, showWheel } from './ui/stage.js';

const TURN_MS = 1800; // lo que tarda, más o menos, en decir quién gira

export class WheelTable extends EventTable {
  constructor(root, game, opts) { super(root, game, opts, { scores: () => showScores(game, this.known) }); }
  get event() { return 'ruleta'; }
  get glory() { return '¡Ganaste en la ruleta!'; }
  get blind() { return true; }
  /** Cuántas rondas ya salieron. ui.spun: en cuál se giró por última vez. */
  get known() { return this.s.roundIndex + (this.ui.spun === this.s.roundIndex ? 1 : 0); }
  /** Si el juego se cerró antes de que la ruleta parara, la ronda se abre de nuevo: con las mismas cartas, y sale lo mismo. */
  start() {
    const { phase, roundIndex } = this.s;
    if ((phase === 'draw' || phase === 'play') && this.ui.spun !== roundIndex) this.ui.round = -1;
    super.start();
  }
  get guide() { return this.dealt ? { text: 'La ruleta dice qué se juega' } : super.guide; }
  async showGoal() {
    const { s } = this, by = spinner(s), first = !s.roundIndex, last = s.roundIndex === s.rounds.length - 1;
    this.dealt = true;
    this.render();
    this.luisa(announce('ruleta', eventLines('ruleta', first && this.opts.again ? 'again' : last ? 'last' : by ? 'theirs' : 'turn')), TURN_MS);
    await showWheel({ target: s.rounds[s.roundIndex], spent: spent(s), players: s.players, by, label: this.label, first, last }, play);
    if (!this.alive) return;
    this.dealt = false;
    this.ui.spun = s.roundIndex;
    this.save();
    await super.showGoal();
  }
  destroy() { clearWheel(); super.destroy(); }
}

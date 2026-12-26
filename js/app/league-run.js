// El tour de punta a punta: próximo encuentro, partida, resultados con la tabla, próximo encuentro… hasta la fecha 15. Usa la misma mesa de los otros modos, de a tres.
import { Game } from '../engine/game.js';
import { dateOf, isOver, placeOf, rivalsOf, roundsOf, settle, tierOf } from '../engine/league.js';
import { getCharacter } from './characters.js';
import { MODE } from './league-save.js';
import { TableController } from './table.js';
import { hushVoice, play } from '../audio/index.js';
import { brief, goodbye, review } from '../talk/coach.js';
import { remarks } from '../talk/preview.js';
import { seasonOf } from '../talk/season.js';
import { showEnding, showNext, showResults } from '../ui/league.js';

// Con qué nivel se sienta cada rival, según el del tour: quien viene ganando en la tabla también es más difícil en la mesa.
const PLAYS_AT = {
  facil: { favorito: 'normal', mediano: 'facil', debil: 'facil' },
  normal: { favorito: 'dificil', mediano: 'normal', debil: 'facil' },
  dificil: { favorito: 'experto', mediano: 'dificil', debil: 'normal' },
  experto: { favorito: 'experto', mediano: 'experto', debil: 'dificil' },
};

export class LeagueRun {
  /**
   * me: { name, character } de la persona.
   * on: { save(data), match(game) al terminar una partida, date(tour) → logros que se completaron, exit(guardado), again(tour) }
   */
  constructor(root, league, me, on) { Object.assign(this, { root, l: league, me, on, table: null }); }

  /** Sigue la partida guardada o parte por el próximo encuentro. */
  start(game = null, ui) { if (game) this.#play(game, ui); else { this.#save(); this.#next(); } }

  destroy() { this.table?.destroy(); this.table = null; hushVoice(); }

  #save(match = {}) { this.on.save({ league: this.l, ...match }); }

  /** Con quién habla la coach y de quiénes. */
  get #known() { return { name: this.me.name, nameOf: (id) => getCharacter(id, MODE).name, playsOf: (id) => getCharacter(id, MODE).plays }; }

  #next() {
    showNext(this.root, { league: this.l, me: this.me, coach: brief(this.l, this.#known), remarks: remarks(this.l, this.me.name), go: () => this.#start(), exit: () => this.on.exit(true) });
  }

  #start() {
    this.#play(Game.create({
      players: [{ ...this.me, cpu: false }, ...rivalsOf(this.l).map((id) => ({ name: getCharacter(id, MODE).name, cpu: true, level: PLAYS_AT[this.l.level][tierOf(this.l, id)], character: id }))],
      rounds: roundsOf(dateOf(this.l)), scoring: MODE, seed: crypto.getRandomValues(new Int32Array(1))[0],
    }));
  }

  #play(game, ui) {
    hushVoice();
    let settled = false; // con el resultado anotado, la mesa ya no guarda más
    this.table = new TableController(this.root, game, {
      ui,
      league: dateOf(this.l) + 1, season: seasonOf(this.l),
      onSave: (data) => { if (!settled) this.#save(data); },
      onFinish: () => {
        settled = true;
        this.l = settle(this.l, { places: game.places, cups: game.ranking.sort((a, b) => a.player - b.player).map((x) => x.cup) });
        this.done = this.on.date(this.l);
        this.on.match(game);
        this.#save();
        return [];
      },
      onDone: () => { this.table.destroy(); this.table = null; this.#results(); },
      onExit: () => this.on.exit(true),
    });
    this.table.start();
  }

  #results() {
    const over = isOver(this.l);
    // Con la última fecha, los logros se celebran en el final del tour.
    showResults(this.root, {
      league: this.l, me: this.me, coach: review(this.l, this.#known), done: over ? [] : this.done,
      actions: over ? [{ label: 'Ver el final del tour', main: true, go: () => this.#ending() }]
        : [{ label: 'Próximo encuentro', main: true, go: () => this.#next() }, { label: 'Guardar y salir', icon: 'exit', go: () => this.on.exit(true) }],
    });
    play('settle');
  }

  #ending() {
    showEnding(this.root, { league: this.l, me: this.me, coach: goodbye(this.l, this.#known), done: this.done, actions: [{ label: 'Otro tour', main: true, go: () => this.on.again(this.l) }, { label: 'Inicio', icon: 'home', go: () => this.on.exit(false) }] });
    play(placeOf(this.l) <= 3 ? 'finale' : 'win');
  }
}

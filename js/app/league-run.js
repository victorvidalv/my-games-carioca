// El tour de punta a punta: llegada a la ciudad, próximo encuentro, partida, resultados y viaje a la que sigue… hasta la fecha 15. Usa la misma mesa de los otros modos, de a tres.
import { Game } from '../engine/game.js';
import { dateOf, isOver, placeOf, rivalsOf, roundsOf, settle, tierOf } from '../engine/league.js';
import { MODE, known } from './league-save.js';
import { TableController } from './table.js';
import { getCharacter } from './characters.js';
import { hushVoice, play } from '../audio/index.js';
import { tourEndLines, travelLines } from '../audio/voice.js';
import { announce, exclaim } from './announcer.js';
import { CITIES } from '../talk/cities.js';
import { brief, goodbye, onTheWay, review } from '../talk/coach.js';
import { remarks } from '../talk/preview.js';
import { seasonOf } from '../talk/season.js';
import { showTalk } from '../ui/coach-talk.js';
import { showEnding, showNext, showResults } from '../ui/league.js';
import { showTravel } from '../ui/travel.js';

// Con qué nivel se sienta cada rival, según el del tour: quien viene ganando en la tabla también es más difícil en la mesa.
const PLAYS_AT = {
  facil: { favorito: 'normal', mediano: 'facil', debil: 'facil' },
  normal: { favorito: 'dificil', mediano: 'normal', debil: 'facil' },
  dificil: { favorito: 'experto', mediano: 'dificil', debil: 'normal' },
  experto: { favorito: 'experto', mediano: 'experto', debil: 'dificil' },
};

/** La voz de Tessa en una conversación: al pasar de línea, lo que estuviera sonando se corta. */
const say = (cue) => { hushVoice(); if (cue) exclaim(cue); };

export class LeagueRun {
  /**
   * me: { name, character } de la persona.
   * on: { save(data), match(game) al terminar una partida, date(tour) → logros que se completaron, exit(guardado), again(tour) }
   */
  constructor(root, league, me, on) { Object.assign(this, { root, l: league, me, on, table: null, done: [] }); }

  /** Sigue la partida guardada o vuelve a donde quedó. step: 'review' (la fecha terminó y falta contarla), 'travel', 'arrive' o 'next'. */
  start(game = null, ui, step = 'arrive') {
    if (game) return this.#play(game, ui);
    if (step === 'review' && dateOf(this.l)) return this.#review();
    if (isOver(this.l)) return this.#ending();
    if (step === 'travel' && dateOf(this.l)) return this.#travel();
    if (step === 'next') return this.#next();
    this.#arrive();
  }

  destroy() { this.table?.destroy(); this.table = null; hushVoice(); }

  #save(more = {}) { this.on.save({ league: this.l, ...more }); }

  /** Llegan a la ciudad: Tessa cuenta qué viene. */
  #arrive() {
    const date = dateOf(this.l);
    this.#save({ step: 'arrive' });
    showTalk(this.root, { say, lines: brief(this.l, known(this.me.name)), city: CITIES[date], tag: `Fecha ${date + 1} · ${CITIES[date].name}`, done: () => this.#next() });
  }

  #next() {
    this.#save({ step: 'next' });
    showNext(this.root, { league: this.l, me: this.me, remarks: remarks(this.l, this.me.name), go: () => this.#start(), exit: () => this.on.exit(true), tell: () => this.#arrive() });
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
      league: dateOf(this.l) + 1, season: seasonOf(this.l), wear: CITIES[dateOf(this.l)].wear,
      onSave: (data) => { if (!settled) this.#save(data); },
      onFinish: () => {
        settled = true;
        this.l = settle(this.l, { places: game.places, cups: game.ranking.sort((a, b) => a.player - b.player).map((x) => x.cup) });
        this.done = this.on.date(this.l);
        this.on.match(game);
        this.#save({ step: 'review' });
        return [];
      },
      onDone: () => { this.table.destroy(); this.table = null; this.#review(); },
      onExit: () => this.on.exit(true),
    });
    this.table.start();
  }

  /** Terminó la fecha: Tessa cuenta cómo les fue y siguen los resultados. */
  #review() {
    const date = dateOf(this.l);
    showTalk(this.root, { say, lines: review(this.l, known(this.me.name)), city: CITIES[date - 1], tag: `Fecha ${date} · ${CITIES[date - 1].name}`, done: () => this.#results() });
  }

  #results() {
    const over = isOver(this.l);
    if (!over) this.#save({ step: 'travel' });
    // Con la última fecha, los logros se celebran en el final del tour.
    showResults(this.root, {
      league: this.l, me: this.me, done: over ? [] : this.done,
      actions: over ? [{ label: 'Ver el final del tour', main: true, go: () => this.#farewell() }]
        : [{ label: 'Continuar', main: true, go: () => this.#travel() }, { label: 'Guardar y salir', icon: 'exit', go: () => this.on.exit(true) }],
    });
    play('settle');
  }

  /** Tessa avisa que parten, no siempre, y Luisa anuncia la parada. */
  #travel() {
    let there = false;
    const to = CITIES[dateOf(this.l)].id;
    showTravel(this.root, { date: dateOf(this.l), says: onTheWay(this.l, known(this.me.name)), go: () => { there = true; hushVoice(); this.#arrive(); } });
    const off = exclaim('viaje')?.voice ?? Promise.resolve(0);
    off.then((ms) => setTimeout(() => { if (!there) announce('viaje', travelLines(to)); }, ms));
  }

  /** La última conversación, y el podio. */
  #farewell() { showTalk(this.root, { say, lines: goodbye(this.l, known(this.me.name)), city: CITIES.at(-1), tag: 'El final del tour', done: () => this.#ending() }); }

  #ending() {
    this.#save();
    showEnding(this.root, { league: this.l, me: this.me, done: this.done, actions: [{ label: 'Otro tour', main: true, go: () => this.on.again(this.l) }, { label: 'Inicio', icon: 'home', go: () => this.on.exit(false) }] });
    play(placeOf(this.l) <= 3 ? 'finale' : 'win');
    announce('tour', tourEndLines(placeOf(this.l)));
  }
}

// El tour de punta a punta: llegada a la ciudad, próximo encuentro, partida, resultados y viaje a la que sigue… hasta la fecha 15. Usa la misma mesa de los otros modos, de a tres.
import { Game } from '../../engine/game.js';
import { newSeed } from '../../engine/rng.js';
import { DATES, dateOf, isOver, placeOf, rivalsOf, settle, tierOf } from '../../engine/league.js';
import { GAME_ROUNDS } from '../../engine/rules.js';
import { MODE, known } from './save.js';
import { TourTable } from './table.js';
import { getCharacter } from '../../people/characters.js';
import { hushVoice, play, playScene, playVoice } from '../../audio/index.js';
import { tourEndLines, travelLines } from '../../audio/voice.js';
import { announce, exclaim } from '../../table/announcer.js';
import { brief, goodbye, onTheWay, opening, review } from '../../tessa/coach.js';
import { stopsOf } from '../../tessa/routes.js';
import { remarks } from '../../talk/preview.js';
import { seasonOf } from '../../talk/season.js';
import { showTalk } from './ui/coach-talk.js';
import { showCover } from './ui/cover.js';
import { showEnding, showNext, showResults } from './ui/league.js';
import { showPostcard } from './ui/postcard.js';
import { showRoute } from './ui/route.js';
import { showTravel } from './ui/travel.js';

// Con qué nivel se sienta cada rival, según el del tour: quien viene ganando en la tabla también es más difícil en la mesa.
const PLAYS_AT = {
  facil: { favorito: 'normal', mediano: 'facil', debil: 'facil' },
  normal: { favorito: 'dificil', mediano: 'normal', debil: 'facil' },
  dificil: { favorito: 'experto', mediano: 'dificil', debil: 'normal' },
  experto: { favorito: 'experto', mediano: 'experto', debil: 'dificil' },
};

const CRAFT_MS = 1400; // lo que suena la nave antes de que alguien hable

/** La voz de Tessa en una conversación: al pasar de línea, lo que estuviera sonando se corta. */
/** Una línea de Tessa: entera, si está grabada; si no, su exclamación. */
const say = ({ cue, voice } = {}) => { hushVoice(); if (voice) playVoice(voice); else if (cue) exclaim(cue); };

export class LeagueRun {
  /**
   * me: { name, character } de la persona.
   * on: { save(data), match(game, downs) al terminar una partida → algo bueno de cómo jugó, o null, best() el mejor lugar en que ha terminado un tour de ese nivel, 0 si ninguno, date(tour) → logros que se completaron, remember(tour, rondas) para que Tessa se acuerde de la fecha, celebrate() lo que se abrió con esa fecha, debut(ids) para presentar a los rivales que tocan por primera vez, exit(guardado), again(tour) }
   */
  constructor(root, league, me, on) { Object.assign(this, { root, l: league, me, on, stops: stopsOf(league), table: null, done: [] }); }

  /** Sigue la partida guardada o vuelve a donde quedó. step: 'cover' (la portada), 'review' (la fecha terminó y falta contarla), 'travel', 'arrive' o 'next'. */
  start(game = null, ui, step = null) {
    if (game) return this.#play(game, ui);
    if (step === 'review' && dateOf(this.l)) return this.#review();
    if (isOver(this.l)) return this.#ending();
    if (step === 'travel' && dateOf(this.l)) return this.#travel();
    if (step === 'next') return this.#next();
    if (step && step !== 'cover') return this.#arrive();
    if (this.l.route) this.#cover(); else this.#land(); // un tour nuevo
  }

  destroy() { this.table?.destroy(); this.table = null; hushVoice(); }

  #save(more = {}) { this.on.save({ league: this.l, ...more }); }

  /** Desde el segundo, cada tour parte con su portada: qué número es, qué historia trae y por dónde va. */
  #cover() {
    this.#save({ step: 'cover' });
    const { number, title, lines } = opening(this.l, known(this.me.name));
    showCover(this.root, { league: this.l, number, title, lines, say, go: () => this.#land() });
  }

  /** Bajan del tren, del barco o del avión: la postal de la ciudad y, después, Tessa. */
  #land() {
    const date = dateOf(this.l);
    this.#save({ step: 'arrive' });
    showPostcard(this.root, { stops: this.stops, date, done: () => this.#arrive() });
  }

  /** Tessa cuenta qué viene. */
  #arrive() {
    const date = dateOf(this.l);
    this.#save({ step: 'arrive' });
    showTalk(this.root, { say, turn: date, lines: brief(this.l, known(this.me.name)), city: this.stops[date], tag: `Fecha ${date + 1} · ${this.stops[date].name}`, done: () => this.#next() });
  }

  #next() {
    this.#save({ step: 'next' });
    showNext(this.root, { league: this.l, me: this.me, remarks: remarks(this.l, this.me.name), go: () => this.#start(), exit: () => this.on.exit(true), tell: () => this.#arrive() });
    this.on.debut(rivalsOf(this.l));
  }

  #start() {
    this.#play(Game.create({
      players: [{ ...this.me, cpu: false }, ...rivalsOf(this.l).map((id) => ({ name: getCharacter(id, MODE).name, cpu: true, level: PLAYS_AT[this.l.level][tierOf(this.l, id)], character: id }))],
      rounds: [...GAME_ROUNDS], scoring: MODE, tally: this.l.tally, seed: newSeed(),
    }));
  }

  #play(game, ui) {
    hushVoice();
    let settled = false; // con el resultado anotado, la mesa ya no guarda más
    this.table = new TourTable(this.root, game, {
      ui,
      date: dateOf(this.l) + 1, season: seasonOf(this.l), city: this.stops[dateOf(this.l)],
      onSave: (data) => { if (!settled) this.#save(data); },
      onFinish: (downs) => {
        settled = true;
        this.l = settle(this.l, { places: game.places, marks: game.ranking.sort((a, b) => a.player - b.player).map((x) => x.cup ?? x.total) });
        if (isOver(this.l)) this.l = { ...this.l, was: this.on.best() }; // antes de anotar éste
        this.done = this.on.date(this.l);
        const said = this.on.match(game, downs);
        this.#save({ step: 'review' });
        this.on.remember(this.l, game.state.scores);
        return { said };
      },
      onDone: () => { this.table.destroy(); this.table = null; this.#review(); },
      onExit: () => this.on.exit(true),
    });
    this.table.start();
  }

  /** Terminó la fecha: Tessa cuenta cómo les fue y siguen los resultados. */
  #review() {
    const date = dateOf(this.l);
    showTalk(this.root, { say, turn: date, lines: review(this.l, known(this.me.name)), city: this.stops[date - 1], tag: `Fecha ${date} · ${this.stops[date - 1].name}`, done: () => this.#results() });
  }

  #results() {
    const over = isOver(this.l);
    if (!over) this.#save({ step: 'travel' });
    // Con la última fecha, los logros se celebran en el final del tour.
    showResults(this.root, {
      league: this.l, me: this.me, done: over ? [] : this.done,
      actions: over ? [{ label: 'Ver el final del tour', main: true, go: () => this.#farewell() }]
        : [{ label: 'Continuar', main: true, go: async () => { await this.on.celebrate(); this.#travel(); } }, { label: 'Guardar y salir', icon: 'exit', go: () => this.on.exit(true) }],
    });
    play('settle');
  }

  /** Primero se oye el tren, el barco o el avión; después Tessa avisa que parten, no siempre, y Luisa anuncia la parada. */
  #travel() {
    let there = false;
    const to = this.stops[dateOf(this.l)].id, { by } = this.stops[dateOf(this.l) - 1], still = playScene(`js/audio/viaje-${by.replace('ó', 'o')}.m4a`);
    showTravel(this.root, { stops: this.stops, date: dateOf(this.l), says: onTheWay(this.l, known(this.me.name)), go: () => { there = true; hushVoice(); still(); this.#land(); } });
    setTimeout(async () => {
      const ms = there ? 0 : await (exclaim('viaje')?.voice ?? 0);
      setTimeout(() => { if (!there) announce('viaje', travelLines(to, dateOf(this.l) === DATES - 1)); }, ms);
    }, CRAFT_MS);
  }

  /** La última conversación, la ruta completa y el podio. */
  #farewell() { showTalk(this.root, { say, turn: 0, lines: goodbye(this.l, known(this.me.name)), city: this.stops.at(-1), tag: 'El final del tour', done: () => this.#route(() => this.#ending()) }); }

  #route(go) { hushVoice(); showRoute(this.root, { league: this.l, go, arrive: (place) => play('count', { step: [9, 5, 1][place - 1] }) }); }

  /** again: vuelve de mirar la ruta, sin celebrar otra vez. */
  #ending(again = false) {
    this.#save();
    showEnding(this.root, { league: this.l, me: this.me, done: this.done, actions: [{ label: 'Otro tour', main: true, go: () => this.on.again(this.l) }, { label: 'Mi ruta', go: () => this.#route(() => this.#ending(true)) }, { label: 'Inicio', icon: 'home', go: () => this.on.exit(false) }] });
    if (again) return;
    play(placeOf(this.l) <= 3 ? 'finale' : 'win');
    announce('tour', tourEndLines(placeOf(this.l)));
  }
}

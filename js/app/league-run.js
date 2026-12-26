// La liga de punta a punta: próximo encuentro, partida, resultados con la tabla, próximo encuentro… hasta la fecha 15. Usa la misma mesa de los otros modos, de a tres.
import { Game } from '../engine/game.js';
import { byLeague } from '../engine/scoring.js';
import { DATES, ME, createLeague, dateOf, isOver, placeOf, restoreLeague, rivalsOf, roundsOf, settle, standings, tierOf } from '../engine/league.js';
import { LEVELS } from '../ai/levels.js';
import { getCharacter, nameRivals, rosterOf } from './characters.js';
import { TableController } from './table.js';
import { hushVoice, play } from '../audio/index.js';
import { remarks } from '../talk/preview.js';
import { showNext, showResults } from '../ui/league.js';

export const MODE = 'invertido';
// Con qué nivel se sienta cada rival, según el de la liga: quien viene ganando en la tabla también es más difícil en la mesa.
const PLAYS_AT = {
  facil: { favorito: 'normal', mediano: 'facil', debil: 'facil' },
  normal: { favorito: 'dificil', mediano: 'normal', debil: 'facil' },
  dificil: { favorito: 'experto', mediano: 'dificil', debil: 'normal' },
  experto: { favorito: 'experto', mediano: 'experto', debil: 'dificil' },
};

/** Una liga nueva. last: la anterior, si la hubo: quien la ganó parte de favorito. */
export const newLeague = (level, last, seed) => createLeague({ ids: rosterOf(MODE), level, seed, champion: last && isOver(last) ? standings(last)[0].id : null });

/** Lo guardado: { league, game, ui }, con game en null si se quedó entre dos fechas. La liga terminada también se guarda, para volver a ver su tabla. null si no hay. */
export function readSaved(data) {
  const league = restoreLeague(data?.league, rosterOf(MODE), Object.keys(LEVELS));
  if (!league) return null;
  let game = null;
  try {
    const rivals = isOver(league) ? null : rivalsOf(league).join();
    if (byLeague(data.state?.scoring) && data.state.players.slice(1).map((p) => p.character).join() === rivals) { game = Game.restore(data.state); nameRivals(game.state); }
  } catch { /* la fecha parte de nuevo */ }
  return { league, game, ui: game ? data.ui : undefined };
}

/** En qué va, para el inicio: { where: 'Fecha 5 de 15', round, place, points, played, over, rivals, level }. */
export function describe({ league, game }) {
  const over = isOver(league), mine = standings(league).find((r) => r.id === ME), n = dateOf(league);
  return {
    where: over ? 'Liga terminada' : `Fecha ${n + 1} de ${DATES}`, round: game ? game.state.roundIndex + 1 : null, place: mine.place, points: mine.points, played: n, over,
    rivals: over ? [] : rivalsOf(league).map((id) => ({ name: getCharacter(id, MODE).name, character: id })), level: LEVELS[league.level].name,
  };
}

export class LeagueRun {
  /**
   * me: { name, character } de la persona.
   * on: { save(data), match(game) al terminar una partida, date(liga) → logros que se completaron, exit(guardado), again(liga) }
   */
  constructor(root, league, me, on) { Object.assign(this, { root, l: league, me, on, table: null }); }

  /** Sigue la partida guardada o parte por el próximo encuentro. */
  start(game = null, ui) { if (game) this.#play(game, ui); else { this.#save(); this.#next(); } }

  destroy() { this.table?.destroy(); this.table = null; hushVoice(); }

  #save(match = {}) { this.on.save({ league: this.l, ...match }); }

  #next() {
    showNext(this.root, { league: this.l, me: this.me, remarks: remarks(this.l, this.me.name), go: () => this.#start(), exit: () => this.on.exit(true) });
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
      league: dateOf(this.l) + 1,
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
    showResults(this.root, {
      league: this.l, me: this.me, done: this.done,
      actions: over ? [{ label: 'Otra liga', main: true, go: () => this.on.again(this.l) }, { label: 'Inicio', icon: 'home', go: () => this.on.exit(false) }]
        : [{ label: 'Próximo encuentro', main: true, go: () => this.#next() }, { label: 'Guardar y salir', icon: 'exit', go: () => this.on.exit(true) }],
    });
    play(over && placeOf(this.l) === 1 ? 'finale' : 'settle');
  }
}

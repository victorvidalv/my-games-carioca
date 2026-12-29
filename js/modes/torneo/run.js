// El torneo de punta a punta: cuadro, duelo, cuadro… hasta ganarlo o quedar fuera. Usa la misma mesa de los otros modos, de a dos.
import { Game } from '../../engine/game.js';
import { newSeed } from '../../engine/rng.js';
import { roundsIn, STAGES } from '../../engine/rules.js';
import { tournamentTally, duelWins } from '../../engine/scoring.js';
import { ME, championOf, isOver, myDuel, reachOf, settle, stageOf } from '../../engine/tournament.js';
import { MODE } from './save.js';
import { getCharacter } from '../../people/characters.js';
import { DuelTable } from './table.js';
import { announce } from '../../table/announcer.js';
import { duelLines } from '../../audio/voice.js';
import { hushVoice, play } from '../../audio/index.js';
import { peekBracket, showBracket } from './ui/bracket.js';
import { WON, readFinal } from '../../rewards/feats.js';
import { LEVELS } from '../../ai/levels.js';
import { beat, isClassic } from './words.js';

export class TournamentRun {
  /**
   * me: { name, character } de la persona.
   * on: { save(data o null), meet(id) al conocer al rival que toca, debut(id) para presentarlo si es la primera vez, duel(game) al terminar uno, over(torneo) al terminar, que puede devolver algo que contar, reach(fases, final) → logros que avanzaron, stake() → qué más se juega en la final, celebrate() lo que se abrió con el duelo anterior, exit(guardado), again(), tessa(): con qué ropa mira Tessa, o null, farewell(cómo terminó): lo que dice al final, o null }
   */
  constructor(root, tournament, me, on) { Object.assign(this, { root, t: tournament, me, on, table: null }); }

  /** Sigue el duelo guardado o parte por el cuadro. */
  start(game = null, ui) { if (game) this.#play(game, ui); else { this.#save(); this.#board(); } }

  destroy() { this.table?.destroy(); this.table = null; hushVoice(); }

  // ── Lo que otro torneo puede cambiar (js/week/gran) ──
  /** Cómo se ve el cuadro: en su pantalla y sobre la mesa. */
  get view() { return { show: showBracket, peek: peekBracket }; }
  /** Lo que se oye al empezar una fase: [ocasión, frases], o null. */
  opening(stage) { return [`torneo-fase-${stage}`, duelLines(`fase-${stage}`, tournamentTally(this.t))]; }
  /** Cómo se llama el botón para dejarlo a medias, y si se puede salir al tiro. */
  get leaving() { return 'Guardar y salir'; }
  mayExit() { return true; }
  /** Si ya no se puede empezar otro duelo, aunque siga en carrera: { title, said, line, voice }, y el torneo llega hasta ahí. O null. */
  closed() { return null; }
  /** Lo que se dice al terminar. at: la última fase que jugó. said: la cinta, o null. again: el botón para jugar otro, o null. */
  closing({ won, at }) {
    const { t } = this, reached = reachOf(t);
    // «Y de premio, estrella violeta» habla de una sola.
    const how = won ? (this.gained.filter((x) => x.done).length === 1 ? 'estrella' : 'campeon') : reached === WON - 1 ? 'finalista' : 'fuera';
    return {
      title: won ? '¡Ganaste el torneo!' : `Quedaste fuera en ${STAGES[at].at}`,
      said: reached > Math.max(t.was, 1) && { big: won ? 'Tu primer torneo ganado' : `Primera vez en ${STAGES[at].at}`, rest: ` en ${LEVELS[t.level].name}` },
      again: 'Otro torneo', voice: [`torneo-${how}`, duelLines(how)],
    };
  }

  #save(duel = {}) { this.on.save({ tournament: this.t, ...duel }); }

  #duel() {
    const { rival } = myDuel(this.t), tally = tournamentTally(this.t);
    this.#play(Game.create({
      players: [{ ...this.me, cpu: false }, { name: getCharacter(rival).name, cpu: true, level: this.t.level, character: rival }],
      rounds: [...roundsIn(STAGES[stageOf(this.t)], tally)], scoring: MODE, tally, seed: newSeed(),
    }));
  }

  #play(game, ui) {
    hushVoice();
    let settled = false; // con el resultado anotado, la mesa ya no guarda más
    this.table = new DuelTable(this.root, game, {
      ui,
      stage: stageOf(this.t), tessa: this.on.tessa(),
      board: () => this.view.peek(this.t, this.me), mayExit: () => this.mayExit(),
      onSave: (data) => { if (!settled) this.#save(data); },
      onFinish: () => {
        settled = true;
        const wins = duelWins(game.state.scores);
        this.t = game.byWins ? settle(this.t, ...wins, { goal: game.goal }) : settle(this.t, ...game.totals, { won: game.winners.includes(0) });
        this.gained = this.on.reach(reachOf(this.t), championOf(this.t) === ME ? readFinal(game.state, wins) : null);
        this.on.duel(game);
        if (isOver(this.t)) { this.told = this.on.over(this.t); this.on.save(null); } else this.#save();
      },
      onDone: () => { this.table.destroy(); this.table = null; this.#board(true); },
      onExit: () => this.on.exit(true),
    });
    this.table.start();
  }

  /** Hasta aquí llega, sin haber perdido. fresh: la fase que se acaba de jugar, o null. */
  #stop({ voice, ...words }, fresh) {
    this.on.save(null);
    this.view.show(this.root, { tournament: this.t, me: this.me, fresh, ...words, actions: [{ label: 'Inicio', icon: 'home', main: true, go: () => this.on.exit(false) }] });
    play('settle');
    announce(...voice);
  }

  /** after: se acaba de jugar un duelo, y el cuadro muestra también los demás de esa fase. */
  #board(after = false) {
    const { t, me } = this, f = stageOf(t), over = isOver(t), reached = reachOf(t), won = championOf(t) === ME;
    const common = { tournament: t, me, fresh: after ? (over ? reached - 1 - (won ? 1 : 0) : f - 1) : null };
    const home = { label: over ? 'Inicio' : this.leaving, icon: over ? 'home' : 'exit', go: async () => { if (over || await this.mayExit()) this.on.exit(!over); } };
    if (over) {
      const last = Math.min(reached, STAGES.length) - 1, { rival, score } = myDuel(t, last), name = getCharacter(rival).name, champion = championOf(t), { title, said, again, voice } = this.closing({ won, at: last });
      this.view.show(this.root, {
        ...common, celebrate: won, gained: this.gained, tessa: after ? this.on.farewell({ won, winner: won ? null : name }) : null,
        said, title,
        line: won ? `Le ganaste la final a ${name}${beat(t, score)}` : `${name} te ganó${beat(t, score.toReversed())}${champion === rival ? ' y se llevó el torneo' : `. El torneo lo ganó ${getCharacter(champion).name}`}`,
        actions: again ? [{ label: again, main: true, go: () => this.on.again() }, home] : [{ ...home, main: true }],
      });
      play(won ? 'finale' : 'settle');
      announce(...voice);
      return;
    }
    const closed = this.closed();
    if (closed) return this.#stop(closed, common.fresh);
    const { rival: id } = myDuel(t), rival = getCharacter(id).name;
    this.on.meet(id);
    const stake = f === STAGES.length - 1 ? this.on.stake() : [];
    this.view.show(this.root, {
      ...common,
      stake: stake.length ? `Logros en juego: ${stake.join(' y ')}` : null,
      title: after ? `¡Pasaste a ${STAGES[f].at}!` : STAGES[f].name,
      line: `Te toca con ${rival}${isClassic(t) ? `. Son ${STAGES[f].rounds.length} rondas y gana quien suma menos puntos` : `, al mejor de ${STAGES[f].rounds.length} rondas`}`,
      actions: [{ label: `Jugar contra ${rival}`, main: true, go: async () => { await this.on.celebrate(); if (this.closed()) this.#board(); else this.#duel(); } }, home],
    });
    if (after) play('settle');
    this.on.debut(id);
    const voice = this.opening(f);
    if (voice) announce(...voice);
  }
}

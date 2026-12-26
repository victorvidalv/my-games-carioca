// El torneo de punta a punta: cuadro, duelo, cuadro… hasta ganarlo o quedar fuera. Usa la misma mesa de los otros modos, de a dos.
import { Game } from '../engine/game.js';
import { STAGES } from '../engine/rules.js';
import { byDuel, duelWins } from '../engine/scoring.js';
import { ME, championOf, isOver, myDuel, reachOf, restoreTournament, settle, stageOf } from '../engine/tournament.js';
import { LEVELS } from '../ai/levels.js';
import { getCharacter, nameRivals, rosterOf } from './characters.js';
import { TableController } from './table.js';
import { announce } from './announcer.js';
import { duelLines } from '../audio/voice.js';
import { hushVoice, play } from '../audio/index.js';
import { versus } from '../ui/points.js';
import { peekBracket, showBracket } from '../ui/bracket.js';
import { WON, readFinal } from './feats.js';

export const MODE = 'eliminatoria';

/** Lo guardado: { tournament, game, ui }, con game en null si se quedó en el cuadro. null si no hay nada que seguir. */
export function readSaved(data) {
  const tournament = restoreTournament(data?.tournament, rosterOf(MODE), Object.keys(LEVELS));
  if (!tournament || isOver(tournament)) return null;
  const { rival } = myDuel(tournament);
  let game = null;
  try { if (byDuel(data.state?.scoring) && data.state.players[1].character === rival) { game = Game.restore(data.state); nameRivals(game.state); } } catch { /* el duelo parte de nuevo */ }
  return { tournament, game, ui: game ? data.ui : undefined };
}

/** En qué quedó, para el inicio: { where: 'Semifinal, 1–0', at: 'la semifinal', rival, level }. */
export function describe({ tournament, game }) {
  const f = stageOf(tournament), { rival } = myDuel(tournament), wins = game ? duelWins(game.state.scores) : [0, 0];
  return { where: `${STAGES[f].name}${wins[0] + wins[1] ? `, ${versus(...wins)}` : ''}`, at: STAGES[f].at, score: wins[0] + wins[1] ? versus(...wins) : null, rival: { name: getCharacter(rival, MODE).name, character: rival }, level: LEVELS[tournament.level].name };
}

export class TournamentRun {
  /**
   * me: { name, character } de la persona.
   * on: { save(data o null), meet(id) al conocer al rival que toca, duel(game) al terminar uno, reach(fases, final) → logros que avanzaron, stake() → qué más se juega en la final, exit(guardado), again() }
   */
  constructor(root, tournament, me, on) { Object.assign(this, { root, t: tournament, me, on, table: null }); }

  /** Sigue el duelo guardado o parte por el cuadro. */
  start(game = null, ui) { if (game) this.#play(game, ui); else { this.#save(); this.#board(); } }

  destroy() { this.table?.destroy(); this.table = null; hushVoice(); }

  #save(duel = {}) { this.on.save({ tournament: this.t, ...duel }); }

  #duel() {
    const { rival } = myDuel(this.t);
    this.#play(Game.create({
      players: [{ ...this.me, cpu: false }, { name: getCharacter(rival).name, cpu: true, level: this.t.level, character: rival }],
      rounds: [...STAGES[stageOf(this.t)].rounds], scoring: MODE, seed: crypto.getRandomValues(new Int32Array(1))[0],
    }));
  }

  #play(game, ui) {
    hushVoice();
    let settled = false; // con el resultado anotado, la mesa ya no guarda más
    this.table = new TableController(this.root, game, {
      ui,
      stage: stageOf(this.t),
      board: () => peekBracket(this.t, this.me),
      onSave: (data) => { if (!settled) this.#save(data); },
      onFinish: () => {
        settled = true;
        const score = duelWins(game.state.scores);
        this.t = settle(this.t, ...score, game.goal);
        this.gained = this.on.reach(reachOf(this.t), championOf(this.t) === ME ? readFinal(game.state, score) : null);
        this.on.duel(game);
        if (isOver(this.t)) this.on.save(null); else this.#save();
      },
      onDuelEnd: () => { this.table.destroy(); this.table = null; this.#board(true); },
      onExit: () => this.on.exit(true),
    });
    this.table.start();
  }

  /** after: se acaba de jugar un duelo, y el cuadro muestra también los demás de esa fase. */
  #board(after = false) {
    const { t, me } = this, f = stageOf(t), over = isOver(t), reached = reachOf(t), won = championOf(t) === ME;
    const common = { tournament: t, me, fresh: after ? (over ? reached - 1 - (won ? 1 : 0) : f - 1) : null };
    const home = { label: over ? 'Inicio' : 'Guardar y salir', icon: over ? 'home' : 'exit', go: () => this.on.exit(!over) };
    if (over) {
      const last = Math.min(reached, STAGES.length) - 1, { rival, score } = myDuel(t, last), name = getCharacter(rival).name, champion = championOf(t);
      showBracket(this.root, {
        ...common, celebrate: won, gained: this.gained,
        title: won ? '¡Ganaste el torneo!' : `Quedaste fuera en ${STAGES[last].at}`,
        line: won ? `Le ganaste la final a ${name} por ${versus(...score)}` : `${name} te ganó ${versus(...score.toReversed())}${champion === rival ? ' y se llevó el torneo' : `. El torneo lo ganó ${getCharacter(champion).name}`}`,
        actions: [{ label: 'Otro torneo', main: true, go: () => this.on.again() }, home],
      });
      play(won ? 'finale' : 'settle');
      // «Y de premio, estrella violeta» habla de una sola.
      const how = won ? (this.gained.filter((x) => x.done).length === 1 ? 'estrella' : 'campeon') : reached === WON - 1 ? 'finalista' : 'fuera';
      announce(`torneo-${how}`, duelLines(how));
      return;
    }
    const { rival: id } = myDuel(t), rival = getCharacter(id).name;
    this.on.meet(id);
    const stake = f === STAGES.length - 1 ? this.on.stake() : [];
    showBracket(this.root, {
      ...common,
      stake: stake.length ? `Logros en juego: ${stake.join(' y ')}` : null,
      title: after ? `¡Pasaste a ${STAGES[f].at}!` : STAGES[f].name,
      line: `Te toca con ${rival}, al mejor de ${STAGES[f].rounds.length} rondas`,
      actions: [{ label: `Jugar contra ${rival}`, main: true, go: () => this.#duel() }, home],
    });
    if (after) play('settle');
    announce(`torneo-fase-${f}`, duelLines(`fase-${f}`));
  }
}

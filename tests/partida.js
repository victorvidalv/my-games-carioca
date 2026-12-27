// Juega una partida completa sin pantalla, con los tiempos de la mesa (js/table/table.js), y le cuenta cada momento a quien escuche.
// La usan las pruebas de los diálogos y tools/dialogos.js.
import { Game } from '../js/engine/game.js';
import { Cpu } from '../js/ai/cpu.js';
import { createRng } from '../js/engine/rng.js';
import { GAME_ROUNDS, STAGES, roundsIn } from '../js/engine/rules.js';
import { getCharacter, rosterOf } from '../js/people/characters.js';
import { playWith, ready } from '../js/pairs/ai/index.js';
import { mateOf } from '../js/pairs/teams.js';
import { pairTalk } from '../js/modes/parejas/talk/index.js';

// De table.js y round-intro.js: letrero de ronda, barajar, repartir y dar vuelta; letrero de turno; pensar; vuelo; bajada; cierre y resumen.
const PACE = { open: 6300, sign: 1100, think: 1000, fly: 520, meld: 1500, close: 500, panel: 9000 };
// Cuánto demora la persona. No está medido en partidas reales: es un supuesto.
const HUMAN = { draw: [1500, 4500], play: [2500, 9000], more: [1200, 3000], slow: 30000 };
const VOICE = { round: 3500, down: 1900, point: 2500 }; // lo que duran los audios de Luisa, en promedio

const MODES = ['clasica', 'torneo', 'invertido', 'eliminatoria'];
/** Con qué llegan tres a una fecha del tour (js/talk/season.js), inventado: casi siempre parejos, a veces con alguien en la punta o en racha. */
export const aSeason = (g) => { const rng = createRng(500 + g), n = (k) => Math.floor(rng() * k), base = n(30), top = n(5); return { last: g % 3 === 0, seats: [0, 1, 2].map((i) => ({ points: base + (i === top ? 4 : n(4)), top: i === top, run: n(4) })) }; };
/** Mesas variadas: los cuatro modos, cada uno con sus dos formatos, de 1 a 3 rivales (en el tour, siempre 2) y todos los personajes. */
export const mixed = (g) => { const scoring = MODES[g % 4], all = rosterOf(scoring); return { scoring, tally: Math.floor(g / 4) % 2 ? 'clasico' : 'copa', season: scoring === 'invertido' ? aSeason(g) : undefined, stage: Math.floor(g / 4) % 4, seed: 4000 + g, cast: Array.from({ length: scoring === 'eliminatoria' ? 1 : scoring === 'invertido' ? 2 : 1 + Math.floor(g / 4) % 3 }, (_, i) => all[(scoring === 'eliminatoria' ? Math.floor(g / 4) * 7 : g * 5 + i * 7) % all.length]) }; };

/** Lo mismo que hace la mesa de Parejas (js/modes/parejas/table.js), con una persona que a veces dice que no. asked: se le suma cada pregunta. */
export const pairPlay = (seed, asked = []) => {
  const rng = createRng(seed), mine = mateOf(0);
  return (p, game, cpus, tell) => {
    const view = game.view(p), mate = game.state.hands[mateOf(p)], person = p === mine, plan = person ? ready(cpus[p], view, mate) : null, told = plan ? rng() < .5 : null;
    if (plan) asked.push({ told, plan, view });
    if (told === false) tell({ type: 'waited' });
    return playWith(cpus[p], view, mate, { told, person });
  };
};
/** Mesas de Parejas: cada vez otros tres, y cómo se conversa ahí. cast: [rival, pareja, rival]. */
export const pairs = (g, more = {}) => { const all = rosterOf('torneo').filter((id) => id !== 'tessa'); return { cast: [0, 7, 13].map((k) => all[(g + k) % all.length]), scoring: 'torneo', tally: g % 2 ? 'clasico' : 'copa', seed: 7000 + g, choose: pairPlay(g), ...more }; };
export { pairTalk };

/**
 * on(event, state, t): lo mismo que recibe Dialogue.on, con 'luisa' ({ until }) incluida. mute: sin la voz de Luisa. slow: cada tanto la persona se queda pensando.
 * choose(p, game, cpus, tell): qué juega cada uno, si no es lo que jugaría su CPU por su cuenta.
 * Devuelve { game, ms }.
 */
export function playMatch({ cast, scoring = 'clasica', tally, rounds, stage = 0, season, seed, name = 'Ana', level = 'normal', mute = false, slow = false, choose = (p, game, cpus) => cpus[p].next(game.view(p)) }, on) {
  const players = [{ name, character: 'risa' }, ...cast.map((character) => ({ name: getCharacter(character, scoring).name, character, cpu: true, level }))];
  const duel = scoring === 'eliminatoria', final = duel && stage === STAGES.length - 1;
  const game = Game.create({ players, scoring, tally, rounds: rounds ?? (duel ? [...roundsIn(STAGES[stage], tally)] : [...GAME_ROUNDS]), seed });
  const rng = createRng(seed * 7 + 1), pace = createRng(seed * 13 + 5); // los tiempos no tocan la suerte de la partida
  const cpus = players.map((p) => new Cpu(level, rng, getCharacter(p.character, scoring).plays));
  const between = ([a, b]) => a + pace() * (b - a), ponder = () => PACE.think * (.7 + pace() * .8);
  let t = 0;
  const tell = (e) => on({ ...e, final, season }, game.state, t);
  const luisa = (ms) => { if (!mute) tell({ type: 'luisa', until: t + ms }); };
  const open = () => { tell({ type: 'deal' }); luisa(VOICE.round); t += PACE.open; tell({ type: 'start' }); t += 300; };
  open();
  let turn = null, acted = 0;
  while (true) {
    const s = game.state, ended = s.phase === 'roundEnd' || s.phase === 'gameEnd';
    if (ended) {
      t += PACE.close;
      const over = s.phase === 'gameEnd';
      if (game.ranking[0].cup !== null && s.result.winner !== null && !over) luisa(VOICE.point);
      tell({ type: over && !duel ? 'gameEnd' : 'roundEnd' });
      t += PACE.panel;
      tell({ type: 'pause' });
      if (over) return { game, ms: t };
      game.dispatch(0, { type: 'nextRound' });
      turn = null;
      open();
      continue;
    }
    const p = s.turn;
    if (turn !== p) { turn = p; acted = 0; if (p) t += PACE.sign; tell({ type: 'turn', player: p }); }
    if (!p && !acted && slow && pace() < .1) { t += HUMAN.slow; tell({ type: 'slow' }); }
    t += p ? ponder() : between(acted === 0 ? HUMAN.draw : acted === 1 ? HUMAN.play : HUMAN.more);
    acted++;
    const giver = s.history.findLast((x) => x.type !== 'reshuffle').player, first = s.downTurn.every((x) => x === null);
    const res = game.dispatch(p, choose(p, game, cpus, tell));
    if (!res.ok) throw new Error(res.error);
    const e = res.events[0], over = s.phase === 'roundEnd' || s.phase === 'gameEnd';
    if (e.type === 'laidDown' && first && !over) luisa(VOICE.down);
    tell({ ...e, player: p, giver, owner: s.melds.find((m) => m.id === e.meld)?.owner, reshuffled: res.events.some((x) => x.type === 'reshuffled'), over });
    if (p && e.type !== 'drew') t += e.type === 'laidDown' ? PACE.meld : PACE.fly;
  }
}

/** Pone una conversación a comentar una partida, mirando el reloj entre jugada y jugada como lo hace la mesa. watch(e, s, t): después de cada momento. */
export function follow(dialogue, setup, watch = () => {}) {
  return playMatch(setup, (e, s, t) => {
    for (let at = dialogue.nextAt; at !== null && at < t; at = dialogue.nextAt) dialogue.tick(at);
    dialogue.on(e, s, t);
    watch(e, s, t);
  });
}

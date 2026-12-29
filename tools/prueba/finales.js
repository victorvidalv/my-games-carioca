// Avances inventados a punto de terminar, para ver en la copia de prueba cómo se cuenta el final: { nombre: { clave: valor } }, lo que cambia del avance de la prueba.
import { Cpu } from '../../js/ai/cpu.js';
import { DATES, createLeague, dateOf, rivalsOf, settle as settleDate } from '../../js/engine/league.js';
import { Game } from '../../js/engine/game.js';
import { CLASSIC, INDIVIDUAL, MODERN, PAIRS, TOUR, TOURNAMENT } from '../../js/engine/names.js';
import { createRng } from '../../js/engine/rng.js';
import { GAME_ROUNDS, getRound, roundsIn, STAGES } from '../../js/engine/rules.js';
import { createTournament, myDuel, settle as settleDuel, stageOf } from '../../js/engine/tournament.js';
import { newCall } from '../../js/modes/parejas/far.js';
import { newGran } from '../../js/week/gran/rules.js';
import { newWheel } from '../../js/week/ruleta/rules.js';
import { newTrios } from '../../js/week/trios/rules.js';
import { getCharacter } from '../../js/people/characters.js';
import { recall } from '../../js/tessa/album.js';
import { TESSA_ID } from '../../js/tessa/index.js';
import { STORIES } from '../../js/tessa/stories/index.js';
import { newLeague } from '../../js/modes/tour/save.js';
import { poolOf } from '../../js/rewards/guests.js';
import { ALBUM, ENCOUNTERS, FEATS, gameKey, MARKS, starsKey } from '../../js/save/parts.js';

/** Las historias que se muestran en la puerta, y en qué ciudad pasa lo mejor de cada una. */
export const TALES = [['mama', 8], ['cancion', 11], ['dibujos', 13], ['oferta', 14], ['receta', 13], ['sobres', 9], ['nuestra', 8]];
const LEVEL = 'normal', ME = { name: 'Ana', character: 'lentes', cpu: false };

/** Una partida en su última ronda, en el último turno de la persona antes de que alguien cierre. scores: las rondas de antes. */
function nearEnd({ rivals, scoring, tally, rounds, scores }) {
  for (let seed = 1; seed < 500; seed++) {
    const players = [ME, ...rivals.map((id) => ({ name: getCharacter(id, scoring).name, cpu: true, level: LEVEL, character: id }))];
    const game = Game.create({ players, rounds: [...rounds], scoring, tally, seed }), rng = createRng(seed), cpus = players.map(() => new Cpu(LEVEL, rng));
    let near = null;
    while (game.state.phase !== 'gameEnd') {
      const s = game.state;
      if (s.roundIndex === scores.length && s.turn === 0 && s.phase === 'draw') near = JSON.stringify({ ...s, scores });
      game.dispatch(s.turn, s.phase === 'roundEnd' ? { type: 'nextRound' } : cpus[s.turn].next(game.view(s.turn)));
    }
    if (near && game.state.result.winner > 0) return JSON.parse(near);
  }
  throw new Error('No salió ninguna partida así');
}
/** La partida a la distancia con Tessa. Al principio de una ronda (round), o en la última y a punto de ganar. */
function farGame(round = null) {
  for (let seed = 1; seed < 900; seed++) {
    const { state: { players, rounds, scoring, tally } } = newCall({ me: { name: ME.name, character: ME.character }, foes: ['scarlett', 'vivian'], tally: CLASSIC });
    const game = Game.create({ players, rounds, scoring, tally, seed }), rng = createRng(seed), cpus = players.map(() => new Cpu(LEVEL, rng));
    let near = null;
    while (game.state.phase !== 'gameEnd') {
      const s = game.state;
      if (round !== null && s.roundIndex === round && s.turn === 0 && s.phase === 'draw') return JSON.parse(JSON.stringify(s));
      if (s.roundIndex === rounds.length - 1 && s.turn === 0 && s.phase === 'draw') near = JSON.stringify({ ...s, scores: WINNING.map((row) => [row[0], row[1], row[0] + 5, row[3]]) });
      game.dispatch(s.turn, s.phase === 'roundEnd' ? { type: 'nextRound' } : cpus[s.turn].next(game.view(s.turn)));
    }
    if (near && game.state.result.winner === 2) return JSON.parse(near);
  }
  throw new Error('No salió ninguna partida así');
}
/** Una partida recién repartida en esa ronda, para verla de ahí en adelante. */
function atRound({ rivals, scoring, round }) {
  const players = [ME, ...rivals.map((id) => ({ name: getCharacter(id, scoring).name, cpu: true, level: LEVEL, character: id }))];
  const game = Game.create({ players, rounds: [...GAME_ROUNDS], scoring, tally: CLASSIC, seed: 5 }), rng = createRng(5), cpus = players.map(() => new Cpu(LEVEL, rng));
  while (!(game.state.roundIndex === round && game.state.turn === 0 && game.state.phase === 'draw')) game.dispatch(game.state.turn, game.state.phase === 'roundEnd' ? { type: 'nextRound' } : cpus[game.state.turn].next(game.view(game.state.turn)));
  return JSON.parse(JSON.stringify(game.state));
}
/** Un minievento. make(semilla): la partida nueva. ending: en el último turno de la persona antes de ganar; si no, recién repartida la última ronda. */
function eventGame(make, ending, winner = 0) {
  for (let seed = 1; seed < 900; seed++) {
    const game = make(seed), rng = createRng(seed), cpus = game.state.players.map(() => new Cpu(LEVEL, rng)), last = game.state.rounds.length - 1;
    let near = null, drawn = null;
    while (game.state.phase !== 'gameEnd') {
      const s = game.state;
      const move = s.phase === 'roundEnd' ? { type: 'nextRound' } : cpus[s.turn].next(game.view(s.turn));
      if (s.roundIndex === last && s.phase === 'draw' && (ending ? s.turn === 0 : !near)) { near = JSON.stringify(s); drawn = move.type; }
      game.dispatch(s.turn, move);
    }
    const { scores, rounds } = game.state;
    if (!near || game.state.result.winner !== 0 || (rounds.length < GAME_ROUNDS.length && game.state.players.length === 2 && !game.winners.includes(winner)) || scores[last][0] !== 0 || (ending && drawn !== 'drawStock') || (!ending && new Set(scores.slice(0, last).map((row) => row.indexOf(0))).size < Math.min(3, last))) continue;
    const ui = { order: [], slots: getRound(rounds[last]).needs.map(() => []), downs: [], round: last, spun: last };
    return { event: 0, state: JSON.parse(near), ...(ending && { ui }) };
  }
  throw new Error('No salió ninguna partida así');
}
/** Diecinueve partidas anteriores parecidas entre sí. */
const before = (mode, tally, size, { points, closed }) => ({ [`${mode}.${tally}.${size}`]: Array.from({ length: 19 }, (_, i) => [1e12 + i, points + (i * 37) % 90, null, closed, 5, 3, LEVEL]) });

const LOSING = [[62, 0, 35, 41], [70, 18, 0, 22], [0, 30, 41, 16], [85, 0, 21, 60], [0, 12, 38, 55], [55, 0, 64, 30], [0, 51, 12, 28]], WINNING = LOSING.map(([, a, b, c], i) => [i % 2 ? 0 : 12, a + 30, b + 35, c + 35]);

export function endings(save) {
  const single = (scores, past) => ({
    [gameKey(INDIVIDUAL)]: { state: nearEnd({ rivals: ['arthur', 'vivian', 'scarlett'], scoring: INDIVIDUAL, tally: CLASSIC, rounds: GAME_ROUNDS, scores }) },
    [MARKS]: before(INDIVIDUAL, CLASSIC, 4, past), [ENCOUNTERS]: null,
  });

  let league = createLeague({ ...poolOf(TOUR), level: LEVEL, tally: CLASSIC, seed: 7 });
  for (const place of [1, 2, 1, 3, 1, 2, 1, 2, 3, 1, 2, 1, 3, 1]) {
    const places = [[1, 2, 3], [2, 1, 3], [3, 2, 1]][place - 1];
    league = settleDate(league, { places, marks: places.map((x) => 90 + x * 90) });
  }
  if (dateOf(league) !== DATES - 1) throw new Error('Tiene que faltar una fecha');
  const date = nearEnd({ rivals: rivalsOf(league), scoring: TOUR, tally: CLASSIC, rounds: GAME_ROUNDS, scores: LOSING.map(([me, a, b]) => [me, a, b]) });

  let tournament = { was: 2, ...createTournament({ ids: poolOf(TOURNAMENT).ids, level: LEVEL, tally: MODERN, seed: 11 }) };
  for (const theirs of [0, 1]) tournament = settleDuel(tournament, 2, theirs);
  const duel = nearEnd({ rivals: [myDuel(tournament).rival], scoring: TOURNAMENT, tally: MODERN, rounds: STAGES[stageOf(tournament)].rounds, scores: [[0, 34], [41, 0]] });

  // Un tour con unas fechas jugadas y la siguiente por empezar, para oír a los rivales antes y durante la partida
  let half = createLeague({ ...poolOf(TOUR), level: LEVEL, tally: MODERN, seed: 21 });
  for (const places of [[1, 2, 3], [2, 1, 3], [1, 3, 2], [1, 2, 3]]) half = settleDate(half, { places, marks: places.map((x) => 90 + x * 90) });

  /** Un tour desde el segundo: before, cuántos ya se jugaron; dates, cuántas fechas van de éste; step, en qué pantalla (js/modes/tour/run.js), o la última partida a punto de ganarse. */
  const later = (before, dates, step) => {
    const rng = createRng(before * 7 + 3), hop = (l) => { const place = 1 + Math.floor(rng() * 2.4), rest = [1, 2, 3].filter((x) => x !== place), places = [place, ...rest]; return settleDate(l, { places, marks: places.map((x) => 90 + x * 90) }); };
    let l = null, album = [];
    for (let n = 0; n <= before; n++) {
      l = newLeague({ level: LEVEL, tally: CLASSIC }, l, 40 + n, ME.name, poolOf(TOUR), album);
      while (dateOf(l) < (n < before ? DATES : dates)) { l = hop(l); album = recall(album, l); }
    }
    return { [gameKey(TOUR)]: { league: l, ...(step ? { step } : { state: nearEnd({ rivals: rivalsOf(l), scoring: TOUR, tally: CLASSIC, rounds: GAME_ROUNDS, scores: LOSING.map(([me, a, b]) => [me, a, b]) }) }) }, [ALBUM]: album };
  };

  const feats = save[FEATS];
  const far = gameKey(`${PAIRS}-llamada`);
  const seat = { name: ME.name, character: ME.character }, wheel = (seed) => newWheel({ me: seat, cast: ['daisy', 'grace'], seed }), stairs = (seed) => newTrios({ me: seat, cast: ['oliver', 'vivian'], seed });
  const event = (id, make, ending) => ({ [gameKey(`${INDIVIDUAL}-${id}`)]: eventGame(make, ending) });
  /** El Gran Torneo en esa fase, en el último turno del duelo. winner: 1 si, aunque se cierre esa ronda, lo gana el rival. */
  const cup = (stage, winner) => {
    let t = newGran({ ids: poolOf(TOURNAMENT).ids, seed: 11 });
    for (let f = 0; f < stage; f++) t = settleDuel(t, 9 + f * 8, 41 + f * 13);
    const { rival } = myDuel(t), duel = (seed) => Game.create({ players: [{ ...ME }, { name: getCharacter(rival, TOURNAMENT).name, cpu: true, level: t.level, character: rival }], rounds: [...roundsIn(STAGES[stage], CLASSIC)], scoring: TOURNAMENT, tally: CLASSIC, seed });
    return { [gameKey(`${TOURNAMENT}-gran`)]: { tournament: t, ...eventGame(duel, true, winner) } };
  };
  /** De cada historia desde la cuarta vuelta: el comienzo, la ciudad donde algo cambia y la última partida. */
  const tales = Object.fromEntries(TALES.flatMap(([id, turn]) => { const n = 1 + STORIES.findIndex((s) => s.id === id); return [[`${id}-1`, later(n, 0, 'cover')], [`${id}-2`, later(n, turn - 1, 'arrive')], [`${id}-3`, later(n, DATES - 1)]]; }));
  return {
    ...tales, despues: later(STORIES.length + 1, 0, 'cover'),
    duelo: cup(0), copa: cup(STAGES.length - 1), fuera: cup(1, 1),
    giro: event('ruleta', wheel, false), ruleta: event('ruleta', wheel, true), trios: event('trios', stairs, true), cuatro: event('trios', stairs, false),
    lejos: { [far]: { state: farGame(), pairs: true } }, mitad: { [far]: { state: farGame(3), pairs: true } },
    charla: { [far]: { state: farGame(1), pairs: true } }, pareja: { [gameKey(PAIRS)]: { state: atRound({ rivals: ['scarlett', TESSA_ID, 'vivian'], scoring: PAIRS, round: 1 }), pairs: true } }, vecina: { [gameKey(INDIVIDUAL)]: { state: atRound({ rivals: ['arthur', 'vivian', 'scarlett'], scoring: INDIVIDUAL, round: 1 }) } },
    pierde: single(LOSING, { points: 330, closed: 1 }),
    gana: single(WINNING, { points: 240, closed: 2 }),
    segundo: later(1, 0, 'cover'), volar: later(1, 4, 'arrive'), letraT: later(1, 12, 'arrive'), lista: later(1, DATES - 1), tercero: later(2, 0, 'cover'), corazones: later(2, 6, 'arrive'), bolso: later(2, DATES - 1), carta: later(1, 5, 'next'), callada: later(1, 5, 'next'),
    rivales: { [gameKey(TOUR)]: { league: half } },
    tour: { [gameKey(TOUR)]: { league, state: date }, [FEATS]: { ...feats, league: { ...feats.league, dates: DATES, best: { ...feats.league.best, [LEVEL]: 21 } } }, [MARKS]: null },
    torneo: { [gameKey(TOURNAMENT)]: { tournament, state: duel }, [starsKey(TOURNAMENT)]: { ...save[starsKey(TOURNAMENT)], [LEVEL]: 2 } },
  };
}

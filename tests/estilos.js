// Mira jugar a los diez estilos entre sí y anota lo que se les nota en la mesa. Lo usan las pruebas y tests/torneo.js.
import { Game } from '../js/engine/game.js';
import { Cpu } from '../js/ai/cpu.js';
import { STYLES } from '../js/ai/styles.js';
import { fits } from '../js/ai/layoff.js';
import { wanted } from '../js/ai/reader.js';
import { cardPoints } from '../js/engine/scoring.js';
import { createRng, shuffle } from '../js/engine/rng.js';
import { gameRounds, STAGES } from '../js/engine/rules.js';

/** Lo que se nota, en este orden: { etiqueta: [se cuenta, de un total de] }; con % salvo los que son promedios. */
export const SIGNS = {
  pozo: ['takes', 'draws'],              // antes de bajarse, veces que toma del pozo
  primero: ['opens', 'rounds'],          // es quien abre la mesa
  espera: ['holds', 'rounds', 1],        // turnos con la jugada lista y sin mostrarla
  bota: ['calmPoints', 'calm', 1],       // puntos de lo que bota mientras nadie se ha bajado
  apuro: ['rushPoints', 'rush', 1],      // y cuando ya hay alguien abajo
  regala: ['gifts', 'tempted'],          // bota algo parecido a lo que recogió el siguiente, pudiendo no hacerlo
  guarda: ['keeps', 'downTurns'],        // ya bajado, se queda con cartas que calzan
  pillado: ['caught', 'losses', 1],      // puntos que le quedan cuando cierra otro
  gana: ['wins', 'games'],
};

/** Partidas entre estilos distintos, sentados al azar: { estilo: { señal: valor } }. */
export function watchStyles({ level, games, players = 4, scoring = 'clasica', seed = 1 }) {
  const notes = Object.fromEntries(Object.keys(STYLES).map((id) => [id, {}])), draw = createRng(seed * 31 + 7);
  const duel = scoring === 'eliminatoria', n = duel ? 2 : players;
  for (let g = 0; g < games; g++) {
    const seats = shuffle(Object.keys(STYLES), draw).slice(0, n), rng = createRng(seed * 977 + g), cpus = seats.map((id) => new Cpu(level, rng, id));
    const rounds = duel ? [...STAGES[g % STAGES.length].rounds] : gameRounds('normal', scoring);
    const game = Game.create({ players: seats.map(() => ({})), rounds, scoring, seed: seed * 100003 + g }), s = game.state;
    while (s.phase !== 'gameEnd') {
      if (s.phase === 'roundEnd') { game.dispatch(0, { type: 'nextRound' }); continue; }
      const p = s.turn, v = game.view(p), a = cpus[p].next(v), add = (what, much = 1) => { notes[seats[p]][what] = (notes[seats[p]][what] ?? 0) + much; };
      const open = v.players.some((x) => x.down);
      if (v.phase === 'draw' && !v.down) { add('draws'); if (a.type === 'drawDiscard') add('takes'); }
      if (a.type === 'layDown' && !open) add('opens');
      if (a.type === 'discard') {
        const card = v.hand.find((c) => c.id === a.card), next = v.players[(p + 1) % n];
        if (v.canLayOff) { add('downTurns'); if (v.hand.some((c) => fits(c, v))) add('keeps'); }
        if (!v.down) {
          if (cpus[p].holding) add('holds');
          if (!card.joker) { add(open ? 'rush' : 'calm'); add(open ? 'rushPoints' : 'calmPoints', cardPoints(card)); }
          const hot = v.hand.map((c) => wanted(c, v) >= 10);
          if (!next.down && hot.includes(true) && hot.includes(false)) { add('tempted'); if (wanted(card, v) >= 10) add('gifts'); }
        }
      }
      const res = game.dispatch(p, a), end = res.events.at(-1);
      if (!res.ok) throw new Error(`${seats[p]}: ${res.error}`);
      if (end.points) seats.forEach((id, i) => {
        const t = notes[id];
        t.rounds = (t.rounds ?? 0) + 1;
        if (end.points[i]) { t.losses = (t.losses ?? 0) + 1; t.caught = (t.caught ?? 0) + end.points[i]; }
      });
    }
    const { winners } = game;
    seats.forEach((id, i) => { const t = notes[id]; t.games = (t.games ?? 0) + 1; if (winners.includes(i)) t.wins = (t.wins ?? 0) + 1 / winners.length; });
  }
  return Object.fromEntries(Object.entries(notes).map(([id, t]) => [id, Object.fromEntries(Object.entries(SIGNS).map(([sign, [a, b, mean]]) => [sign, (mean ? 1 : 100) * (t[a] ?? 0) / t[b]]))]));
}

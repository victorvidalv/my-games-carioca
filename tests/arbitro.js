// Árbitro independiente: reglas escritas de nuevo, sin usar melds.js, rules.js, scoring.js ni solver.js.
// Vigila cada jugada de partidas completas y además intenta trampas. Uso: node tests/arbitro.js [partidas] [semilla]
import { fileURLToPath } from 'node:url';
import { Game } from '../js/engine/game.js';
import { Cpu } from '../js/ai/cpu.js';
import { STYLES } from '../js/ai/styles.js';

const STYLE_IDS = Object.keys(STYLES);

const PIDE = { '2t': 'TT', '1t1e': 'TE', '2e': 'EE', '3t': 'TTT', '2t1e': 'TTE', '1t2e': 'TEE', '3e': 'EEE', '4t': 'TTTT', sucia: 'S', real: 'R' };
const RONDAS = Object.keys(PIDE);
const must = (ok, why) => { if (!ok) throw new Error(why); };
const next = (r) => (r === 13 ? 1 : r + 1);
const pts = (c) => (c.joker ? 30 : c.rank === 1 ? 20 : c.rank > 10 ? 10 : c.rank);

/** ¿Es válida, en este orden, la combinación que se ve en la mesa? */
export function legal(kind, cards) {
  const jokers = cards.filter((c) => c.joker).length, real = cards.filter((c) => !c.joker);
  if (kind === 'T') return cards.length >= 3 && jokers <= 1 && real.every((c) => c.rank === real[0].rank);
  if (kind === 'E') {
    if (cards.length < 4 || cards.length > 13 || jokers > 1 || real.some((c) => c.suit !== real[0].suit)) return false;
    const i0 = cards.findIndex((c) => !c.joker);
    let r = cards[i0].rank;
    for (let i = i0 + 1; i < cards.length; i++) { r = next(r); if (!cards[i].joker && cards[i].rank !== r) return false; }
    return true;
  }
  if (cards.length !== 13 || jokers > (kind === 'S' ? 1 : 0)) return false;
  if (kind === 'R' && real.some((c) => c.suit !== real[0].suit)) return false;
  return cards.every((c, i) => c.joker || c.rank === i + 1);
}
const kindOf = { trio: 'T', escala: 'E', sucia: 'S', real: 'R' };
const ids = (cs) => cs.map((c) => c.id).sort((a, b) => a - b).join();

export function watch(n, seed0 = 1) {
  const log = { partidas: 0, jugadas: 0, bajadas: 0, agregadas: 0, trampas: 0, cierres: 0, cierreAlBajar: {}, agotadas: 0 };
  for (let g = 0; g < n; g++) {
    const levels = ['experto', 'facil', 'dificil', 'normal'].slice(0, 2 + (g % 3));
    const game = Game.create({ players: levels.map((name) => ({ name })), rounds: RONDAS, seed: seed0 + g });
    let k = seed0 + g; const rnd = () => ((k = (k * 48271) % 2147483647) / 2147483647);
    const cpus = levels.map((l, i) => new Cpu(l, rnd, STYLE_IDS[(g + i) % STYLE_IDS.length])), N = levels.length;
    let down = Array(N).fill(-1), turn = 0, ronda = 0, drew = false, who = 0;
    const suma = Array(N).fill(0);
    const start = () => {
      const s = game.state;
      must(s.hands.every((h) => h.length === 12), 'se reparten 12');
      must(s.discard.length === 1 && !s.melds.length, 'una carta en el pozo y mesa vacía');
      who = ronda % N; must(s.turn === who, 'comienza quien corresponde');
      down = Array(N).fill(-1); turn = 0; drew = false;
    };
    start();
    while (game.state.phase !== 'gameEnd') {
      const s = game.state;
      if (s.phase === 'roundEnd') { must(game.dispatch(0, { type: 'nextRound' }).ok, 'pasa de ronda'); ronda++; start(); continue; }
      const before = structuredClone(s), p = who, hand = before.hands[p];
      must(s.turn === p, 'orden de reloj');
      // Trampas: todas deben rechazarse sin tocar nada
      const cheats = [[(p + 1) % N, { type: drew ? 'discard' : 'drawStock', card: before.hands[(p + 1) % N][0].id }]];
      if (!drew) cheats.push([p, { type: 'discard', card: hand[0].id }]);
      else {
        cheats.push([p, { type: 'drawStock' }], [p, { type: 'drawDiscard' }], [p, { type: 'discard', card: -1 }]);
        const any = before.melds[Math.floor(rnd() * before.melds.length)];
        if (any) for (const c of hand) {
          const fits = [[...any.cards, c], [c, ...any.cards]].some((x) => 'TE'.includes(kindOf[any.type]) && legal(kindOf[any.type], x));
          if (down[p] < 0 || down[p] === turn || !fits) cheats.push([p, { type: 'layOff', card: c.id, meld: any.id }]);
        }
      }
      const action = cpus[p].next(game.view(p));
      if (action.type === 'layDown') {
        const spare = hand.find((c) => !action.groups.flat().includes(c.id));
        if (spare) {
          const twin = action.groups.map((x) => [...x]); twin[0].push(spare.id); cheats.push([p, { type: 'layDown', groups: twin }]);
          // También una carta de más que sí calza
          action.groups.forEach((x, i) => hand.filter((c) => !action.groups.flat().includes(c.id)).forEach((c) => {
            const more = action.groups.map((y) => [...y]); more[i].push(c.id); cheats.push([p, { type: 'layDown', groups: more }]);
          }));
        }
        cheats.push([p, { type: 'layDown', groups: action.groups.slice(1) }]);
      }
      for (const [q, a] of cheats) { must(!game.dispatch(q, a).ok, `aceptó una trampa: ${JSON.stringify(a)}`); log.trampas++; }
      must(JSON.stringify(game.state) === JSON.stringify(before), 'una trampa rechazada cambió la partida');

      const res = game.dispatch(p, action), a = game.state, now = a.hands[p];
      must(res.ok, `rechazó una jugada: ${res.error}`); log.jugadas++;
      const all = [...a.hands.flat(), ...a.stock, ...a.discard, ...a.melds.flatMap((m) => m.cards)];
      must(all.length === 108 && new Set(all.map((c) => c.id)).size === 108, '108 cartas');
      must(a.melds.every((m) => legal(kindOf[m.type], m.cards)), 'mesa inválida');
      const out = !now.length;
      if (action.type.startsWith('draw')) { must(!drew && now.length === hand.length + 1, 'roba una'); drew = true; }
      if (action.type === 'layDown') {
        const mine = a.melds.slice(before.melds.length), want = PIDE[RONDAS[ronda]];
        must(down[p] < 0 && drew, 'se baja una vez y después de robar');
        must(mine.map((m) => kindOf[m.type]).join('') === want, 'baja lo que pide la ronda');
        must(mine.every((m) => m.cards.length === { T: 3, E: 4, S: 13, R: 13 }[kindOf[m.type]]), 'cartas justas');
        must(ids([...now, ...mine.flatMap((m) => m.cards)]) === ids(hand), 'salen de su mano');
        down[p] = turn; log.bajadas++;
      }
      if (action.type === 'layOff') {
        must(down[p] >= 0 && down[p] < turn, 'agrega sólo desde el turno siguiente'); must(now.length === hand.length - 1, 'agrega una'); log.agregadas++;
      }
      let closed = out;
      if (action.type === 'discard') {
        must(now.length === hand.length - 1, 'bota una');
        if (!out && a.phase !== 'draw') { closed = true; log.agotadas++; }
      }
      if (closed) {
        must(a.phase === (ronda === 9 ? 'gameEnd' : 'roundEnd'), 'cierra la ronda');
        must(a.result.winner === (out ? p : null), 'gana quien queda sin cartas');
        a.scores[ronda].forEach((x, i) => { must(x === a.hands[i].reduce((t, c) => t + pts(c), 0), 'puntaje'); suma[i] += x; });
        must(suma.join() === game.totals.join(), 'total');
        log.cierres++;
        if (out && down[p] === turn) log.cierreAlBajar[RONDAS[ronda]] = (log.cierreAlBajar[RONDAS[ronda]] ?? 0) + 1;
      } else if (action.type === 'discard') { who = (p + 1) % N; turn++; drew = false; }
    }
    must(ronda === 9 && game.state.scores.length === 10, '10 rondas');
    must(game.winners.every((w) => suma[w] === Math.min(...suma)), 'gana el menor total');
    log.partidas++;
  }
  return log;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(watch(+(process.argv[2] ?? 20), +(process.argv[3] ?? 1))));

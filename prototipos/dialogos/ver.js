// Lee una partida como un guion, con lo que dice cada motor y por qué: node prototipos/dialogos/ver.js [semilla]
import { playMatch } from './partida.js';
import { today } from './hoy.js';
import { Dialogue } from './motor.js';
import { TRIO } from './medir.js';
import { createRng } from '../../js/engine/rng.js';

const seed = Number(process.argv[2]) || 2512, now = today({ rng: createRng(seed + 1) }), next = new Dialogue({ rng: createRng(seed + 2) }), log = [];
const { game } = playMatch({ cast: TRIO, scoring: 'torneo', seed, name: 'Victor' }, (e, s, t) => {
  now.on(e, s, t); next.on(e, s, t);
  const who = s.players[e.player ?? e.winner]?.name;
  if (e.type === 'deal') log.push([t, `\n── Ronda ${s.roundIndex + 1} ──`]);
  if (e.type === 'laidDown') log.push([t, `[${who} se baja]`]);
  if (/End$/.test(e.type)) log.push([t, `[${who ? `cierra ${who}` : 'nadie cierra'}]`]);
});
const name = (i) => game.state.players[i].name;
for (const x of now.said) log.push([x.at, `hoy         ${name(x.seat)}: ${x.text}  (${x.id})`]);
for (const x of next.said) log.push([x.at, `propuesta   ${x.re !== null ? '  ↳ ' : ''}${name(x.seat)}: ${x.text}  (${x.scene})`]);
for (const [t, text] of log.sort((a, b) => a[0] - b[0])) console.log(`${String(Math.floor(t / 60000)).padStart(3)}:${String(Math.floor(t / 1000) % 60).padStart(2, '0')}  ${text}`);

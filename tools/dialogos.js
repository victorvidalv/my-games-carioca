// Para revisar los diálogos de los rivales al agregar o cambiar frases.
//   node tools/dialogos.js [semilla] [modo] [personajes]   lee una partida como un guion: conviene leer varias, porque ninguna prueba sabe si algo suena bien
//   node tools/dialogos.js medir [partidas] [parejas]      cuánto se habla, en mesas variadas de los cuatro modos o sólo en las de a dos
// El modo «parejas» juega de a dos; sus personajes son rival, pareja y rival.
import { follow, mixed, pairPlay, pairTalk, pairs } from '../tests/partida.js';
import { Dialogue } from '../js/talk/dialogue.js';
import { createRng } from '../js/engine/rng.js';

/** Suma lo que se oyó en varias partidas. table(g): la partida número g. options(): cómo se conversa en cada una (Dialogue). */
export function measure(games, table = mixed, options = () => ({})) {
  const m = { rondas: 0, jugando: 0, segundos: 0, entradas: 0, respuestas: 0, cierres: 0, cerradas: 0, tuBajada: 0, bajadas: 0, globos: 0, tuTurno: 0 };
  for (let g = 0; g < games; g++) {
    const d = new Dialogue({ rng: createRng(1900 + g), today: () => new Date(2026, 3, 1, 17), ...options() }), ends = [], mine = [], turns = [];
    follow(d, table(g), (e, s, t) => {
      if (e.type === 'deal') m.rondas++;
      if (e.type === 'turn') turns.push([t, e.player]);
      if (e.type === 'roundEnd') { ends.push(t); turns.push([t, -1]); }
      if (e.type === 'laidDown' && !e.player && !e.over) mine.push(t);
    });
    m.cerradas += ends.length; m.bajadas += mine.length; m.globos += d.said.length;
    m.cierres += ends.filter((t) => d.said.some((x) => x.at >= t && x.at < t + 7000)).length;
    m.tuBajada += mine.filter((t) => d.said.some((x) => x.family === 'yourDown' && x.at >= t && x.at < t + 4500)).length;
    for (const x of d.said) {
      const turn = turns.findLast(([t]) => t <= x.at)?.[1];
      if (x.re === null) m.entradas++; else m.respuestas++;
      if (turn === -1) continue;
      m.jugando++; m.segundos += (x.to - x.at) / 1000;
      if (turn === 0) m.tuTurno++;
    }
  }
  return {
    'globos por ronda mientras se juega': m.jugando / m.rondas, 'segundos con un globo a la vista, por ronda': m.segundos / m.rondas, 'veces que alguien rompe el silencio, por ronda': m.entradas / m.rondas,
    'parte que es respuesta a otro': m.respuestas / m.globos, 'cierres de ronda comentados': m.cierres / m.cerradas, 'bajadas de la persona comentadas': m.tuBajada / m.bajadas, 'parte que sale en el turno de la persona': m.tuTurno / m.globos,
  };
}

if (process.argv[1]?.endsWith('dialogos.js')) {
  if (process.argv[2] === 'medir') console.table(process.argv[4] === 'parejas' ? measure(Number(process.argv[3]) || 240, pairs, pairTalk) : measure(Number(process.argv[3]) || 240));
  else {
    const seed = Number(process.argv[2]) || 2512, pair = process.argv[3] === 'parejas', scoring = pair ? 'torneo' : process.argv[3] ?? 'torneo', cast = process.argv[4]?.split(',') ?? (scoring === 'eliminatoria' ? ['ruby'] : ['scarlett', 'charlie', 'ruby']);
    const d = new Dialogue({ rng: createRng(seed + 2), ...(pair && pairTalk()) }), log = [];
    const { game } = follow(d, { cast, scoring, stage: seed % 4, seed, name: 'Victor', slow: true, ...(pair && { choose: pairPlay(seed) }) }, (e, s, t) => {
      const who = s.players[e.player]?.name;
      if (e.type === 'deal') log.push([t, `\n── Ronda ${s.roundIndex + 1} (${s.rounds[s.roundIndex]}) ──`]);
      if (e.type === 'waited') log.push([t, '[Victor le pide esperar]']);
      if (e.type === 'laidDown') log.push([t, `[${who} se baja]`]);
      if (/End$/.test(e.type)) log.push([t, `[${s.result.winner === null ? 'nadie cierra' : `gana la ronda ${s.players[s.result.winner].name}`}: ${s.result.points.join(' · ')}]`]);
    });
    for (const x of d.said) log.push([x.at, `${x.re !== null ? '  ↳ ' : ''}${pair && x.seat === 2 ? '♥ ' : ''}${game.state.players[x.seat].name}: ${x.text}  (${x.scene})`]);
    for (const [t, text] of log.sort((a, b) => a[0] - b[0])) console.log(`${String(Math.floor(t / 60000)).padStart(3)}:${String(Math.floor(t / 1000) % 60).padStart(2, '0')}  ${text}`);
  }
}

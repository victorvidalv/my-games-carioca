// Pone a los dos motores a comentar las mismas partidas y compara: node prototipos/dialogos/medir.js [partidas]
import { playMatch } from './partida.js';
import { today } from './hoy.js';
import { Dialogue } from './motor.js';
import { SCENES } from './escenas.js';
import { CHATS } from './voces.js';
import { createRng } from '../../js/engine/rng.js';
import { CHARACTERS } from '../../js/app/characters.js';

export const TRIO = ['scarlett', 'charlie', 'ruby'];
const MODES = ['clasica', 'torneo', 'invertido'];
/** Mesas variadas: de 1 a 3 rivales, los cuatro modos y los 18 personajes. */
export const mixed = (g) => ({ cast: Array.from({ length: 1 + g % 3 }, (_, i) => CHARACTERS[(g * 5 + i * 7) % CHARACTERS.length].id), scoring: g % 3 ? MODES[Math.floor(g / 3) % 3] : 'eliminatoria', seed: 4000 + g });
/** La mesa de la Copa que tiene voces propias. */
export const trio = (g) => ({ cast: TRIO, scoring: 'torneo', seed: 9000 + g });

// Hacen falta recuerdos de la partida para decirlas: algo anterior a la jugada que se comenta.
const OLD_NOW = /^(youWonRound|meWonRound|youLead|meLead|theyLead|youStreak|youHardRound|youLate)$/;
const memoryScenes = new Set([...SCENES, ...CHATS].filter(({ when: w }) => w.times?.[0] >= 2 || w.waits?.[0] >= 2 || w.streak || w.fed || w.boasted || w.meNear || w.youNear || w.late?.[0] >= 2 || (w.on === 'start' && w.won)).map((x) => x.id));

export function measure(games, table) {
  const make = () => ({ globos: 0, entradas: 0, segundos: 0, respuestas: 0, conLuisa: 0, tuTurno: 0, tuTurnoAjenas: 0, recuerdan: 0, cierres: 0, tuBajada: 0, espera: [], silencio: [], primeras: 0 });
  const hoy = make(), nuevo = make(), base = { partidas: games, rondas: 0, minutos: 0, voces: 0, bajadasTuyas: 0 };
  for (let g = 0; g < games; g++) {
    const setup = table(g), T = today({ rng: createRng(900 + g) }), D = new Dialogue({ rng: createRng(1900 + g) });
    const turns = [], voice = [], ends = [], mine = [], first = [];
    const { ms } = playMatch(setup, (e, s, t) => {
      T.on(e, s, t); D.on(e, s, t);
      if (e.type === 'turn') turns.push([t, e.player]);
      if (e.type === 'luisa') voice.push([t, e.until]);
      if (e.type === 'laidDown' && !e.over && s.downTurn.filter((x) => x !== null).length === 1) first.push(voice.at(-1));
      if (e.type === 'roundEnd' || e.type === 'gameEnd') { turns.push([t, -1]); base.rondas++; if (e.type === 'roundEnd') ends.push(t); }
      if (e.type === 'laidDown' && !e.player && !e.over) mine.push(t);
    });
    base.minutos += ms / 60000; base.voces += first.length; base.bajadasTuyas += mine.length; base.finales = (base.finales ?? 0) + ends.length;
    for (const [m, said, old, about] of [[hoy, T.said, (x) => OLD_NOW.test(x.id), (x) => /^you|Yours$|^slow/.test(x.id)], [nuevo, D.said, (x) => memoryScenes.has(x.scene.replace(':re', '')), (x) => /you|slow|late/i.test(x.scene) || /\{tu\}/.test(x.line)]]) {
      said.forEach((x, i) => {
        m.globos++; m.segundos += (x.to - x.at) / 1000;
        if (x.re !== undefined && x.re !== null) m.respuestas++; else m.entradas++;
        if (i) m.silencio.push((x.at - said[i - 1].to) / 1000);
        if (x.re === undefined || x.re === null) m.espera.push(x.at - x.asked);
        if (old(x)) m.recuerdan++;
        const turn = turns.findLast(([t]) => t <= x.at)?.[1];
        if (turn === 0) { m.tuTurno++; if (!about(x)) m.tuTurnoAjenas++; }
      });
      m.conLuisa += first.filter(([a, b]) => said.some((x) => x.at < b && x.to > a + 100)).length;
      m.cierres += ends.filter((t) => said.some((x) => x.at >= t && x.at < t + 6000)).length;
      m.tuBajada += mine.filter((t) => said.some((x) => x.at >= t && x.at < t + 4500 && /down/i.test(x.id ?? x.scene))).length;
    }
  }
  const pct = (a, b) => `${Math.round(100 * a / b)} %`, mid = (l, p) => l.sort((a, b) => a - b)[Math.floor(l.length * p)] ?? 0;
  const show = (m) => ({
    'globos por ronda': (m.globos / base.rondas).toFixed(1), 'veces que se abre la boca, por ronda': (m.entradas / base.rondas).toFixed(1),
    'segundos con un globo a la vista, por ronda': (m.segundos / base.rondas).toFixed(1),
    'son respuesta a otro': pct(m.respuestas, m.globos), 'recuerdan algo de la partida': pct(m.recuerdan, m.globos),
    'Luisa anuncia la primera bajada con un globo encima': pct(m.conLuisa, base.voces), 'cierres de ronda con comentario': pct(m.cierres, base.finales), 'tus bajadas comentadas': pct(m.tuBajada, base.bajadasTuyas),
    'salen en tu turno': pct(m.tuTurno, m.globos), 'salen en tu turno y no van contigo': pct(m.tuTurnoAjenas, m.globos),
    'silencio entre globos, s (10 %, mitad, 90 %)': [.1, .5, .9].map((p) => mid(m.silencio, p).toFixed(0)).join(' · '),
    'demora en reaccionar, s (mitad, máximo)': [.5, .9999].map((p) => (mid(m.espera, p) / 1000).toFixed(1)).join(' · '),
  });
  return { base, hoy: show(hoy), nuevo: show(nuevo) };
}

if (process.argv[1]?.endsWith('medir.js')) {
  const games = Number(process.argv[2]) || 240;
  for (const [name, table] of [['Mesas variadas (sólo frases de cualquiera)', mixed], ['Copa con Edmund, Toby y Hattie (con voz propia)', trio]]) {
    const { base, hoy, nuevo } = measure(games, table);
    console.log(`\n${name}: ${base.partidas} partidas, ${base.rondas} rondas, ${base.minutos.toFixed(0)} minutos simulados`);
    console.table(Object.fromEntries(Object.keys(hoy).map((k) => [k, { hoy: hoy[k], propuesta: nuevo[k] }])));
  }
}

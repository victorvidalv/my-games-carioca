// Cuándo hablan los rivales: sin atropellarse, sin tapar a Luisa, sin estorbar a quien juega y sin repetirse.
import test from 'node:test';
import assert from 'node:assert/strict';
import { follow, mixed } from './partida.js';
import { measure } from '../tools/dialogos.js';
import { Dialogue } from '../js/talk/dialogue.js';
import { Director, CADENCE } from '../js/talk/director.js';
import { SCENES } from '../js/talk/scenes.js';
import { addGame } from '../js/save/history.js';
import { createRng } from '../js/engine/rng.js';

const COPA = (g) => ({ cast: ['scarlett', 'charlie', 'ruby'], scoring: 'torneo', seed: 9000 + g });

const busyAt = (t) => t % 20000 < 6000; // a ratos la persona tiene una carta en el aire
test('un globo a la vez, nunca sobre la voz de Luisa ni con una carta en el aire, y sin llegar tarde', () => {
  for (let g = 0; g < 160; g++) {
    let now = 0;
    const d = new Dialogue({ rng: createRng(g), free: () => g % 2 === 0 || !busyAt(now) }), voice = [], tick = d.tick.bind(d), turns = [];
    d.tick = (t) => { now = t; return tick(t); };
    follow(d, g % 3 ? mixed(g) : COPA(g), (e, s, t) => {
      if (e.type === 'luisa') voice.push([t, e.until]);
      if (e.type === 'turn') turns.push([t, e.player]);
      if (e.type === 'deal') assert.ok(!d.director.waiting.length && !(d.said.at(-1)?.to > t), 'al repartir se hace silencio');
    });
    const opened = d.said.filter((x) => x.re === null);
    opened.forEach((x, i) => assert.ok(!(opened[i + 5]?.at - x.at < 60000), 'nadie habla sin parar: a lo más cinco comentarios en cualquier minuto'));
    d.said.forEach((x, i) => {
      if (i) assert.ok(x.at >= d.said[i - 1].to, `«${x.text}» tapa a «${d.said[i - 1].text}»`);
      assert.ok(!voice.some(([a, b]) => x.at < b && x.to > a), `«${x.text}» pisa a Luisa`);
      if (g % 2) assert.ok(!busyAt(x.at), `«${x.text}» sale con una carta en el aire`);
      if (x.re === null) assert.ok(x.at - x.asked <= CADENCE.closing + 250, `«${x.text}» llega ${x.at - x.asked} ms tarde`);
      const turn = turns.findLast(([t]) => t <= x.at);
      if (turn?.[1] === 0 && x.asked < turn[0]) assert.ok(x.at < turn[0] + 4000, 'lo de antes no se arrastra al turno de la persona');
    });
  }
});

test('Luisa: se la espera lo justo, y si no suena no se espera', () => {
  const book = (d, t = 0) => d.book([{ seat: 1, text: 'Hola', re: null }], t, 500);
  let d = new Director(); d.luisa(2000, 0); book(d);
  assert.equal(d.waiting[0].at, 2000 + CADENCE.luisa);
  d.luisa(-Infinity, 100); // no había audio
  assert.equal(d.waiting[0].at, 500);
  d = new Director(); d.luisa(2000, 0); book(d); d.luisa(2900, 100);
  assert.equal(d.waiting[0].at, 2900 + CADENCE.luisa, 'dura más de lo que se creía');
  d = new Director(); d.luisa(2000, 0); book(d); d.luisa(9000, 100);
  assert.equal(d.waiting.length, 0, 'demasiado: ya no viene al caso');
  d = new Director(); d.luisa(9000, 0);
  assert.equal(book(d), false);
  d = new Director(); book(d); d.tick(500); d.luisa(3000, 900);
  assert.equal(d.said[0].to, 900, 'el que hablaba le cede la palabra');
});

test('lo que no se alcanzó a mostrar no cuenta como dicho', () => {
  const s = { players: [{ name: 'Ana' }, { name: 'Ruby', character: 'ruby' }], scoring: 'clasica', rounds: ['2t', '3t', '4t'], roundIndex: 1, scores: [[20, 30]], downTurn: [null, null], hands: [[1], [1]], rules: {}, history: [] };
  let open = false, saved = null;
  const boast = SCENES.filter((x) => x.id === 'boast'), d = new Dialogue({ rng: createRng(1), scenes: boast, free: () => open, onUse: (u) => { saved = u; } });
  d.on({ type: 'deal' }, s, 0); d.on({ type: 'start' }, s, 1000);
  for (let t = 1000; t < 9000; t += 100) assert.deepEqual(d.tick(t), []);
  assert.ok(!d.director.waiting.length && saved === null && !d.memory.seenBy(1, { seats: {}, down: [] }).boasted, 'nadie prometió nada');
  open = true;
  d.on({ type: 'start' }, s, 10000);
  assert.equal(d.tick(12000).length, 1);
  assert.ok(saved.length === 1 && d.memory.seenBy(1, { seats: {}, down: [] }).boasted);
});

test('la cadencia: se habla cuando pasa algo y casi todo el rato se juega callado', () => {
  for (const [name, table] of [['mesas variadas', mixed], ['tres rivales con voz propia', COPA]]) {
    const m = measure(80, table), say = `${name}: ${JSON.stringify(m)}`;
    // Con el motor anterior eran 3,5 a 3,9 globos y 12 a 13,5 segundos por ronda, todos mientras se jugaba.
    assert.ok(m['globos por ronda mientras se juega'] < 3.8 && m['globos por ronda mientras se juega'] > 2, say);
    assert.ok(m['segundos con un globo a la vista, por ronda'] < 11, say);
    assert.ok(m['cierres de ronda comentados'] > .65 && m['bajadas de la persona comentadas'] > .7, say);
  }
  assert.ok(measure(40, COPA)['parte que es respuesta a otro'] > .15, 'se contestan');
});

test('con la misma semilla, la misma conversación', () => {
  const run = () => { const d = new Dialogue({ rng: createRng(8), today: () => new Date(2026, 3, 1, 17) }); follow(d, COPA(4)); return d.said.map((x) => `${x.at} ${x.text}`); };
  assert.deepEqual(run(), run());
});

test('una escena o un personaje nuevos funcionan sin tocar el motor', () => {
  const extra = { id: 'prueba', weight: 200, max: 99, when: { on: 'laidDown', actor: 'you' }, lines: ['Frase nueva'] };
  const d = new Dialogue({ rng: createRng(3), scenes: [extra], base: {}, voices: { torneo: { cast: { oliver: { lines: { prueba: ['Frase de Theo'] } } } } } });
  follow(d, { cast: ['oliver', 'grace'], scoring: 'torneo', seed: 77 });
  assert.deepEqual(new Set(d.said.map((x) => x.line)), new Set(['Frase nueva', 'Frase de Theo']));
});

test('quien juega seguido oye frases nuevas: nada se repite antes de unas cuatro partidas', () => {
  // Doce partidas con los mismos rivales, el caso más difícil: la memoria pasa de una a otra.
  for (const table of [COPA, (g) => ({ cast: ['winston', 'daisy'], scoring: 'clasica', seed: 700 + g })]) {
    let used = [], past = [];
    const heard = [];
    for (let g = 0; g < 12; g++) {
      const d = new Dialogue({ rng: createRng(21 + g), past, today: () => new Date(2026, 3, 1 + g, 17), used, onUse: (u) => { used = JSON.parse(JSON.stringify(u)); } });
      const { game } = follow(d, table(g));
      heard.push(...d.said.map((x) => x.line));
      past = addGame(past, game.state, game.ranking);
    }
    assert.ok(heard.length > 150, `${heard.length} frases`);
    heard.forEach((t, i) => assert.ok(!heard.slice(Math.max(0, i - 120), i).includes(t), `«${t}» se oyó hace poco`));
    assert.ok(new Set(heard).size / heard.length > .8, `${new Set(heard).size} distintas de ${heard.length}`);
  }
});

// El paso de un tema a otro (audio/music.js), con un reloj de audio de mentira.
import test from 'node:test';
import assert from 'node:assert/strict';
import { audible, Player } from '../js/audio/music.js';

const RATE = 1000;
/** Un tema de `seconds` que se oye sólo entre `from` y `to`. */
function bufferOf({ seconds, from = 0, to = seconds }) {
  const d = new Float32Array(seconds * RATE).map((_, i) => (i >= from * RATE && i < to * RATE ? .3 : 0));
  return { sampleRate: RATE, length: d.length, duration: seconds, getChannelData: () => d };
}

class Param {
  marks = [];
  setValueAtTime(v, t) { this.marks.push({ v, t }); }
  linearRampToValueAtTime(v, t) { this.marks.push({ v, t, ramp: true }); }
  setTargetAtTime(v, t) { this.marks.push({ v, t }); }
  cancelScheduledValues(t) { this.marks = this.marks.filter((m) => m.t < t); }
  at(t) {
    const past = this.marks.findLast((m) => m.t <= t), next = this.marks.find((m) => m.t > t);
    if (!past) return next && !next.ramp ? 1 : next?.v ?? 1;
    return next?.ramp ? past.v + (next.v - past.v) * (t - past.t) / (next.t - past.t) : past.v;
  }
}

/** Deja correr el tiempo de a 50 ms: reloj de audio, temporizadores y lo que cargue. */
function stage(t, themes, { loop = () => false, slow = [], broken = [] } = {}) {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const nodes = [], log = [];
  const ctx = {
    currentTime: 0,
    createGain() { return { gain: new Param(), connect(to) { this.to = to; return to; }, disconnect() {} }; },
    createBufferSource() {
      const node = { connect(to) { this.to = to; return to; }, start(at, from) { Object.assign(this, { at, from, end: at + this.buffer.duration - from }); nodes.push(this); }, stop(at) { this.end = Math.min(this.end, at); } };
      return node;
    },
    decodeAudioData: async (theme) => { log.push(theme.id); return bufferOf(theme); },
  };
  let i = 0;
  const player = new Player(ctx, {}, {
    load: async (theme) => { if (broken.includes(theme.id)) throw new Error('red'); if (slow.includes(theme.id)) await new Promise(() => {}); return theme; },
    loop, onStart() {}, onMissing: () => log.push('falta'), next: () => themes[i + 1],
    onEnd: () => player.play(themes[++i]),
  });
  const heard = () => nodes.filter((n) => !n.done && n.at <= ctx.currentTime).map((n) => {
    const now = ctx.currentTime - n.at + n.from, d = n.buffer.getChannelData(0);
    return (d[Math.floor(now * RATE)] ? 1 : 0) * n.to.gain.at(ctx.currentTime) * n.to.to.gain.at(ctx.currentTime);
  });
  const run = async (seconds, each = () => {}) => {
    for (let k = 0; k < Math.round(seconds * 20); k++) {
      ctx.currentTime += .05;
      for (const n of nodes) if (!n.done && n.end <= ctx.currentTime) { n.done = true; n.onended(); }
      t.mock.timers.tick(50);
      for (let j = 0; j < 6; j++) await null;
      each(heard());
    }
  };
  return { player, ctx, nodes, log, run, heard };
}
const power = (list) => Math.sqrt(list.reduce((sum, v) => sum + v * v, 0));
const A = { id: 'a', seconds: 40 }, B = { id: 'b', seconds: 40, from: 1, to: 34 }, C = { id: 'c', seconds: 40 };

test('se encuentra dónde empieza y dónde termina lo que se oye', () => {
  const { from, to } = audible(bufferOf(B));
  assert.ok(Math.abs(from - 1) < .11 && Math.abs(to - 34) < .11, `${from} ${to}`);
  assert.deepEqual(audible(bufferOf({ seconds: 5, from: 9 })), { from: 0, to: 5 });
});

test('un tema se mezcla con el siguiente sin quedar en silencio, aunque la grabación traiga silencio al final', async (t) => {
  const s = stage(t, [A, B, C]);
  s.player.play(A);
  await s.run(1);
  let least = 9, together = 0;
  await s.run(75, (list) => { least = Math.min(least, power(list)); if (list.filter((v) => v > .05).length > 1) together += .05; });
  assert.equal(s.player.theme, C);
  assert.ok(least > .9, `bajó a ${least}`);
  assert.ok(together > 5 && together < 12, `${together} s juntos`);
  assert.deepEqual(s.log, ['a', 'b', 'c']); // cada uno se decodifica una vez, y no antes de que haga falta
  assert.equal(s.nodes.filter((n) => !n.done).length, 1);
});

test('hasta poco antes del final hay un solo tema en memoria', async (t) => {
  const s = stage(t, [A, B]);
  s.player.play(A);
  await s.run(26);
  assert.deepEqual(s.log, ['a']);
  await s.run(4);
  assert.deepEqual(s.log, ['a', 'b']);
});

test('al saltar de tema, el que sonaba se va de a poco', async (t) => {
  const s = stage(t, [A, B, C]);
  s.player.play(A);
  await s.run(10);
  s.player.play(C);
  let least = 9;
  await s.run(3, (list) => { least = Math.min(least, power(list)); });
  assert.ok(least > .9, `bajó a ${least}`);
  assert.deepEqual([s.player.theme, s.nodes.filter((n) => !n.done).length], [C, 1]);
});

test('en pausa callan los dos, y al seguir vuelve sólo el nuevo donde iba', async (t) => {
  const s = stage(t, [A, B]);
  s.player.play(A);
  await s.run(37);
  assert.equal(s.player.theme, B);
  s.player.pause();
  const { position } = s.player;
  await s.run(2);
  assert.ok(s.nodes.every((n) => n.done));
  s.player.play(B);
  await s.run(1);
  assert.ok(Math.abs(s.player.position - position - .95) < .11);
  assert.equal(s.heard().length, 1);
});

test('repetir un tema también lo mezcla consigo mismo', async (t) => {
  const s = stage(t, [A], { loop: () => true });
  s.player.play(A);
  await s.run(1);
  let least = 9;
  await s.run(80, (list) => { least = Math.min(least, power(list)); });
  assert.ok(least > .9 && s.nodes.length === 3 && s.log.length === 1, `${least} ${s.nodes.length}`);
});

test('si el siguiente no está listo, el actual suena entero; si falta, se avisa al terminar', async (t) => {
  const late = stage(t, [A, B], { slow: ['b'] });
  late.player.play(A);
  await late.run(39);
  assert.deepEqual([late.player.theme, late.heard()], [A, [1]]);
  t.mock.timers.reset();
  const gone = stage(t, [A, B], { broken: ['b'] });
  gone.player.play(A);
  await gone.run(39);
  assert.deepEqual(gone.log, ['a']);
  await gone.run(3);
  assert.deepEqual(gone.log, ['a', 'falta']);
});

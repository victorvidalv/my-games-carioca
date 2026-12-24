import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, parseBar, parseChord, barEvents } from '../js/audio/themes.js';
import { renderNote, isSampled } from '../js/audio/instruments.js';

test('diez temas bien escritos: compases completos y acordes conocidos', () => {
  assert.equal(THEMES.length, 10);
  assert.equal(new Set(THEMES.map((t) => t.id)).size, 10);
  assert.ok(THEMES.filter((t) => t.kind.startsWith('Bossa')).length >= 4);
  for (const t of THEMES) for (const part of [t.A, t.B]) {
    assert.equal(part.melody.length, 8, t.id);
    part.melody.forEach((bar, i) => assert.equal(parseBar(bar).beats, t.beats, `${t.id} compás ${i + 1}`));
    const chords = part.chords.split(' ');
    assert.equal(chords.length, 8, t.id);
    chords.forEach((c) => assert.ok(parseChord(c).tones, `${t.id}: ${c}`));
  }
});

test('las notas largas de la melodía calzan con el acorde que suena', () => {
  const bad = [];
  for (const t of THEMES) for (const s of ['A', 'B']) {
    const chords = t[s].chords.split(' ');
    t[s].melody.forEach((bar, i) => {
      const { root, scale } = parseChord(chords[i]);
      for (const n of parseBar(bar).notes)
        if (n.beats >= 1 && !scale.includes((n.midi - root + 120) % 12)) bad.push(`${t.id} ${s}${i + 1} ${chords[i]}: ${bar} (${n.midi})`);
    });
  }
  assert.deepEqual(bad, []);
});

test('todas las notas caen dentro del compás y en un registro agradable', () => {
  const range = { bass: [28, 43], comp: [43, 69], lead: [67, 84] };
  for (const t of THEMES) for (let i = 0; i < 96; i++) for (const e of barEvents(t, i)) {
    assert.ok(e.at >= 0 && e.at < t.beats, t.id);
    if (!e.midi) continue;
    const kind = e.lead ? 'lead' : e.voice === 'bass' ? 'bass' : 'comp', [low, high] = range[kind];
    assert.ok(e.midi >= low && e.midi <= high, `${t.id} ${kind} ${e.midi}`);
  }
});

test('las tres vueltas de un tema suenan distinto', () => {
  for (const t of THEMES) {
    const voices = [0, 32, 64].map((bar) => barEvents(t, bar + 1).find((e) => e.lead)?.voice);
    assert.deepEqual(voices, [t.lead, t.reply, undefined], t.id);
  }
});

test('cada instrumento queda afinado y no se satura', () => {
  const sr = 44100;
  for (const name of ['guitar', 'bass', 'piano', 'rhodes', 'vibes']) for (const midi of name === 'bass' ? [28, 36, 43] : [47, 60, 72, 84]) {
    assert.ok(isSampled(name));
    const d = renderNote(name, midi, sr), f = 440 * 2 ** ((midi - 69) / 12);
    assert.ok(d.every((v) => Math.abs(v) <= 1.0001), name);
    // Busca el tono real cerca del esperado, en medio segundo de sonido.
    const power = (freq) => { let a = 0, b = 0; for (let i = 0; i < sr * .8; i++) { const w = 2 * Math.PI * freq * i / sr, v = d[i + 2000] * (.5 - .5 * Math.cos(2 * Math.PI * i / (sr * .8))); a += v * Math.cos(w); b += v * Math.sin(w); } return a * a + b * b; };
    let best = 0, cents = 0;
    for (let c = -40; c <= 40; c += 2) { const p = power(f * 2 ** (c / 1200)); if (p > best) { best = p; cents = c; } }
    assert.ok(Math.abs(cents) <= 6, `${name} ${midi}: ${cents} centésimas`);
  }
});

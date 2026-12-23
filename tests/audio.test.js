import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, parseBar, parseChord, barEvents } from '../js/audio/themes.js';

test('cinco temas bien escritos: compases completos y acordes conocidos', () => {
  assert.equal(THEMES.length, 5);
  for (const t of THEMES) for (const part of [t.A, t.B]) {
    assert.equal(part.melody.length, 8, t.id);
    part.melody.forEach((bar, i) => assert.equal(parseBar(bar).beats, t.beats, `${t.id} compás ${i + 1}`));
    const chords = part.chords.split(' ');
    assert.equal(chords.length, 8, t.id);
    chords.forEach((c) => assert.ok(parseChord(c).tones, `${t.id}: ${c}`));
  }
});

test('todas las notas caen dentro del compás y en un registro agradable', () => {
  for (const t of THEMES) for (let i = 0; i < 96; i++) for (const e of barEvents(t, i)) {
    assert.ok(e.at >= 0 && e.at < t.beats, t.id);
    if (e.voice === 'bass') assert.ok(e.midi >= 26 && e.midi <= 58, `${t.id} bajo ${e.midi}`);
    if (e.voice === 'comp') assert.ok(e.midi >= 55 && e.midi < 67, `${t.id} acorde ${e.midi}`);
    if (e.voice === 'lead') assert.ok(e.midi >= 67 && e.midi <= 86, `${t.id} melodía ${e.midi}`);
  }
});

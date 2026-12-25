import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanSetups, firstRival, keepSetup, setupOf } from '../js/app/setups.js';
import { SCORING } from '../js/engine/scoring.js';

const settings = (more) => ({ scoring: 'clasica', cast: ['ruby', null, null], level: 'normal', length: 'corta', ...more });
const go = (s, scoring) => { Object.assign(s, setupOf(s, scoring)); keepSetup(s); };

test('cada modo recuerda sus rivales, su nivel y su largo', () => {
  const s = settings();
  cleanSetups(s);
  Object.assign(s, { level: 'experto', length: 'larga', cast: ['grace', 'oliver', null] });
  keepSetup(s);
  go(s, 'torneo');
  assert.deepEqual([s.scoring, s.level, s.length, s.cast], ['torneo', 'normal', 'corta', ['ruby', null, null]]);
  Object.assign(s, { level: 'facil' });
  keepSetup(s);
  go(s, 'clasica');
  assert.deepEqual([s.level, s.length, s.cast], ['experto', 'larga', ['grace', 'oliver', null]]);
  go(s, 'torneo');
  assert.equal(s.level, 'facil');
});

test('los ajustes de antes valen para todos los modos, y lo guardado que no sirve se corrige', () => {
  const old = settings({ level: 'dificil' });
  cleanSetups(old);
  for (const id of Object.keys(SCORING)) assert.deepEqual(old.modes[id], { cast: old.cast, level: 'dificil', length: 'corta' });
  const odd = settings({ modes: { torneo: { cast: ['nadie', 'ruby', 'ruby'], level: 'imposible', length: 'eterna' }, otro: {} } });
  cleanSetups(odd);
  assert.deepEqual(Object.keys(odd.modes), Object.keys(SCORING));
  assert.deepEqual(odd.modes.torneo, { cast: [null, 'ruby', null], level: 'normal', length: 'corta' });
});

test('el torneo parte con el primer rival elegido, sin tocar a los de los otros modos', () => {
  const s = settings({ cast: ['ruby', 'oliver', null] });
  cleanSetups(s);
  go(s, 'eliminatoria');
  assert.equal(firstRival(s), 'ruby');
  Object.assign(s, { cast: ['grace', null, null] });
  keepSetup(s);
  go(s, 'invertido');
  assert.deepEqual(s.cast, ['ruby', 'oliver', null]);
  go(s, 'eliminatoria');
  assert.equal(firstRival(s), 'grace');
});

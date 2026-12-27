import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanSetups, keepSetup, setupOf } from '../js/app/setups.js';
import { SCORING, tallyOf } from '../js/engine/scoring.js';

const settings = (more) => ({ scoring: 'clasica', cast: ['ruby', null, null], level: 'normal', ...more });
const go = (s, scoring) => { Object.assign(s, setupOf(s, scoring)); keepSetup(s); };

test('cada modo recuerda sus rivales y su nivel', () => {
  const s = settings();
  cleanSetups(s);
  Object.assign(s, { level: 'experto', cast: ['grace', 'oliver', null] });
  keepSetup(s);
  go(s, 'torneo');
  assert.deepEqual([s.scoring, s.level, s.cast], ['torneo', 'normal', ['ruby', null, null]]);
  Object.assign(s, { level: 'facil' });
  keepSetup(s);
  go(s, 'clasica');
  assert.deepEqual([s.level, s.cast], ['experto', ['grace', 'oliver', null]]);
  go(s, 'torneo');
  assert.equal(s.level, 'facil');
});

test('los ajustes de antes valen para todos los modos, y lo guardado que no sirve se corrige', () => {
  const old = settings({ level: 'dificil' });
  cleanSetups(old);
  for (const id of Object.keys(SCORING)) assert.deepEqual(old.modes[id], { cast: old.cast, level: 'dificil', tally: tallyOf({ scoring: id }) });
  const odd = settings({ modes: { torneo: { cast: ['nadie', 'ruby', 'ruby'], level: 'imposible' }, otro: {} } });
  cleanSetups(odd);
  assert.deepEqual(Object.keys(odd.modes), Object.keys(SCORING));
  assert.deepEqual(odd.modes.torneo, { cast: [null, 'ruby', null], level: 'normal', tally: 'copa' });
});

test('el largo que se elegía hasta la 1.51 se olvida, sin tocar lo demás', () => {
  const modes = Object.fromEntries(Object.keys(SCORING).map((id) => [id, { cast: ['ruby', 'grace', null], level: 'experto', length: 'larga' }])), s = settings({ cast: ['ruby', 'grace', null], level: 'experto', length: 'larga', modes });
  cleanSetups(s);
  for (const id of Object.keys(SCORING)) assert.deepEqual(s.modes[id], { cast: ['ruby', 'grace', null], level: 'experto', tally: tallyOf({ scoring: id }) });
});

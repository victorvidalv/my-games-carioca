import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame, saveGame, clearGame, sortSavedGame } from '../js/save/storage.js';
import { scoringOf } from '../js/engine/scoring.js';

const data = new Map();
globalThis.localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: (k) => data.delete(k) };
beforeEach(() => data.clear());
const game = (scoring, n = 0) => ({ state: { scoring, roundIndex: n } });

test('cada modo guarda su partida sin tocar las otras', () => {
  const modes = ['clasica', 'torneo', 'invertido', 'eliminatoria'];
  modes.forEach((id, i) => saveGame(id, game(id, i)));
  modes.forEach((id, i) => assert.deepEqual(loadGame(id), game(id, i)));
  clearGame('torneo');
  assert.deepEqual(modes.map((id) => !!loadGame(id)), [true, false, true, true]);
});

test('la partida guardada antes de separar los modos pasa al suyo', () => {
  for (const id of ['torneo', 'invertido']) {
    data.clear();
    data.set('carioca.partida', JSON.stringify(game(id, 3)));
    sortSavedGame(scoringOf);
    assert.deepEqual([loadGame('clasica'), loadGame(id)], [null, game(id, 3)]);
  }
  for (const old of [game('clasica', 2), game(undefined, 2)]) {
    data.clear();
    data.set('carioca.partida', JSON.stringify(old));
    sortSavedGame(scoringOf);
    assert.equal(loadGame('clasica').state.roundIndex, 2);
    assert.equal(data.size, 1);
  }
  data.clear();
  sortSavedGame(scoringOf);
  assert.equal(data.size, 0);
});

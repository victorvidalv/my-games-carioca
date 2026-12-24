import test from 'node:test';
import { watch } from './arbitro.js';

test('un árbitro independiente aprueba cada jugada y ninguna trampa pasa', () => { watch(9, 500); });

import test from 'node:test';
import assert from 'node:assert/strict';
import { DECKS, isOpen, newDecks, openDeck } from '../js/app/decks.js';
import { existsSync } from 'node:fs';
import { SPECIAL } from '../js/ui/deck-styles.js';
import { BACKS, cardImage, FIGURES, setBack } from '../js/ui/deck.js';
import { cardKey, createDeck } from '../js/engine/cards.js';
import { cleanFeats } from '../js/app/feats.js';
import { cleanStars, totalStars } from '../js/app/stars.js';
import { CHARACTERS } from '../js/app/characters.js';
import { LEVELS } from '../js/ai/levels.js';

const LEVEL_IDS = Object.keys(LEVELS);
const faces = createDeck(1, 1);

test('son nueve mazos: el clásico viene abierto y los demás piden cada vez más estrellas, sin pasarse de las que existen', () => {
  assert.equal(DECKS.length, 9);
  assert.deepEqual([DECKS[0].id, DECKS[0].stars], ['clasico', 0]);
  DECKS.slice(1).forEach((d, i) => assert.ok(d.stars > DECKS[i].stars, d.id));
  const all = cleanStars(Object.fromEntries(CHARACTERS.map((c) => [c.id, LEVEL_IDS])));
  const most = totalStars({ clasica: all, torneo: all, invertido: all }, cleanFeats({ wins: { facil: 1, normal: 1, dificil: 1, experto: 3 }, pure: Object.fromEntries(LEVEL_IDS.map((l) => [l, 1])), sweeps: { facil: 1, normal: 1, dificil: 1, experto: 1 } }, {}));
  assert.ok(DECKS.at(-1).stars <= most / 2, `${DECKS.at(-1).stars} de ${most}`);
  assert.deepEqual(DECKS.slice(1).map((d) => d.id), SPECIAL);
});

test('un mazo se abre justo al llegar a sus estrellas, vengan del modo que vengan', () => {
  for (const d of DECKS.slice(1)) {
    assert.equal(isOpen(d, d.stars - 1), false);
    assert.equal(isOpen(d, d.stars), true);
    assert.equal(openDeck(d.id, d.stars).id, d.id);
    assert.equal(openDeck(d.id, d.stars - 1).id, 'clasico', 'sin las estrellas se juega con el clásico');
    assert.deepEqual(newDecks(d.stars - 1, d.stars), [d]);
    assert.deepEqual(newDecks(d.stars, d.stars + 1), []);
  }
  assert.deepEqual(newDecks(0, 1000).map((d) => d.id), SPECIAL);
  for (const odd of [undefined, null, 'otro', 7]) assert.equal(openDeck(odd, 1000).id, 'clasico');
  const some = cleanStars({ vincent: LEVEL_IDS, ruby: LEVEL_IDS.slice(0, 2) }), one = cleanStars({ grace: LEVEL_IDS.slice(0, 1) });
  assert.equal(openDeck('caballeros', totalStars({ clasica: some, torneo: cleanStars(null), invertido: one }, cleanFeats({ wins: { facil: 5 } }, {}))).id, 'caballeros');
});

test('cada mazo tiene sus figuras y su reverso; ninguno se repite', () => {
  assert.equal(FIGURES.length, 13);
  const seen = new Map();
  for (const { id } of DECKS) for (const card of [null, ...FIGURES]) {
    const src = cardImage(card, id), name = `${id} ${card ? cardKey(card) : 'reverso'}`;
    assert.ok(!seen.has(src), `${name} es igual a ${seen.get(src)}`);
    seen.set(src, name);
    if (src.startsWith('img/')) assert.ok(existsSync(src), src);
    else assert.ok(!decodeURIComponent(src).match(/undefined|NaN/), name);
  }
});

test('sumar mazos no cambió lo que piden los cuatro primeros ni cierra los que ya se abrieron', () => {
  const needs = Object.fromEntries(DECKS.map((d) => [d.id, d.stars]));
  assert.deepEqual(['caballeros', 'nordicos', 'samurai', 'faraones'].map((id) => needs[id]), [8, 20, 40, 100]);
  for (const id of ['caballeros', 'nordicos', 'samurai', 'faraones']) assert.equal(openDeck(id, 0, ['clasico', 'caballeros', 'nordicos', 'samurai', 'faraones']).id, id);
});

test('del as al 10 las cartas son iguales en todos los mazos', () => {
  for (const card of faces.filter((c) => !c.joker && c.rank <= 10)) for (const id of SPECIAL) assert.equal(cardImage(card, id), cardImage(card, 'clasico'));
});

test('el reverso de todos los mazos toma el color del modo', () => {
  for (const { id } of DECKS) for (const mode of Object.keys(BACKS)) {
    setBack(mode);
    assert.ok(cardImage(null, id).includes(encodeURIComponent(BACKS[mode])), `${id} ${mode}`);
  }
  setBack('clasica');
});

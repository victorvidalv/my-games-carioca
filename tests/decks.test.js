import test from 'node:test';
import assert from 'node:assert/strict';
import { DECKS, isOpen, newDecks, openDeck } from '../js/app/decks.js';
import { STYLES } from '../js/ui/deck-styles.js';
import { BACKS, cardImage, setBack } from '../js/ui/deck.js';
import { cardKey, createDeck } from '../js/engine/cards.js';
import { cleanReach, cleanStars, totalStars, WON } from '../js/app/stars.js';
import { CHARACTERS } from '../js/app/characters.js';
import { LEVELS } from '../js/ai/levels.js';

const LEVEL_IDS = Object.keys(LEVELS);
const faces = createDeck(1, 1);
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4));
  return .2126 * r + .7152 * g + .0722 * b;
};
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + .05) / (lo + .05); };

test('son cinco mazos: el clásico viene abierto y los demás piden cada vez más estrellas, sin pasarse de las que existen', () => {
  assert.equal(DECKS.length, 5);
  assert.deepEqual([DECKS[0].id, DECKS[0].stars], ['clasico', 0]);
  DECKS.slice(1).forEach((d, i) => assert.ok(d.stars > DECKS[i].stars, d.id));
  const all = cleanStars(Object.fromEntries(CHARACTERS.map((c) => [c.id, LEVEL_IDS])));
  const most = totalStars({ clasica: all, torneo: all, invertido: all }, cleanReach(Object.fromEntries(LEVEL_IDS.map((l) => [l, WON]))));
  assert.ok(DECKS.at(-1).stars <= most / 2, `${DECKS.at(-1).stars} de ${most}`);
  assert.deepEqual(DECKS.slice(1).map((d) => d.id), Object.keys(STYLES));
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
  assert.deepEqual(newDecks(0, 1000).map((d) => d.id), Object.keys(STYLES));
  for (const odd of [undefined, null, 'otro', 7]) assert.equal(openDeck(odd, 1000).id, 'clasico');
  const some = cleanStars({ vincent: LEVEL_IDS, ruby: LEVEL_IDS.slice(0, 2) }), one = cleanStars({ grace: LEVEL_IDS.slice(0, 1) });
  assert.equal(openDeck('marfil', totalStars({ clasica: some, torneo: cleanStars(null), invertido: one }, cleanReach({ facil: WON }))).id, 'marfil');
});

test('en cada mazo hay una imagen distinta por carta, y ninguna se repite entre mazos', () => {
  const seen = new Map();
  for (const { id } of DECKS) for (const card of [null, ...faces]) {
    const src = cardImage(card, id), name = `${id} ${card ? cardKey(card) : 'reverso'}`;
    assert.ok(!seen.has(src), `${name} es igual a ${seen.get(src)}`);
    seen.set(src, name);
    assert.ok(!decodeURIComponent(src).match(/undefined|NaN/), name);
  }
  assert.equal(seen.size, 5 * 54);
});

test('las tintas se leen bien sobre el papel de cada mazo, y las rojas no se confunden con las negras', () => {
  for (const [id, s] of Object.entries(STYLES)) {
    for (const ink of ['red', 'black']) assert.ok(contrast(s[ink], s.paper) >= 6, `${id} ${ink}: ${contrast(s[ink], s.paper).toFixed(1)}`);
    assert.ok(contrast(s.red, s.black) >= 1.6, `${id}: ${contrast(s.red, s.black).toFixed(1)}`);
  }
});

test('el reverso clásico sigue al modo y al nivel; el de los mazos especiales es siempre el suyo', () => {
  setBack('facil', 'clasica');
  const classic = cardImage(null, 'clasico'), onix = cardImage(null, 'onix');
  setBack('experto', 'torneo');
  assert.ok(cardImage(null, 'clasico').includes(encodeURIComponent(BACKS.torneo.experto)));
  assert.notEqual(cardImage(null, 'clasico'), classic);
  assert.equal(cardImage(null, 'onix'), onix);
  setBack('normal', 'clasica');
});

test('los mazos especiales conservan el dibujo del clásico: sólo cambian los colores y se suman el borde y el anillo de los ases', () => {
  const bare = (card, id) => decodeURIComponent(cardImage(card, id)).replace(/<g class="trim">.*?<\/g>/, '').replace(/#[0-9a-f]{6}/g, '#');
  for (const id of Object.keys(STYLES)) for (const card of faces) assert.equal(bare(card, id), bare(card, 'clasico'), `${id} ${cardKey(card)}`);
});

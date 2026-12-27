// Los diez estilos: que cada uno haga lo que promete, en todos los niveles, y que ninguno sea mejor rival que otro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../js/engine/rng.js';
import { FULL_GAME } from '../js/engine/rules.js';
import { SCORING } from '../js/engine/scoring.js';
import { getCharacter, rosterOf } from '../js/people/characters.js';
import { Cpu } from '../js/ai/cpu.js';
import { LEVELS } from '../js/ai/levels.js';
import { STYLES } from '../js/ai/styles.js';
import { watchStyles } from './estilos.js';
import { deck, down, hand, meld, steady, up, view } from './mano.js';
import { playGame } from './simulate.js';

test('en cada modo están los diez estilos, con sus rivales repartidos parejo, y ninguna mesa se queda pegada', () => {
  const ids = Object.keys(STYLES);
  assert.equal(ids.length, 10);
  assert.equal(new Set(ids.map((id) => STYLES[id].name)).size, 10);
  for (const mode of Object.keys(SCORING)) {
    const plays = rosterOf(mode).map((id) => getCharacter(id, mode).plays), many = { eliminatoria: [3, 4], invertido: [3, 4] }[mode] ?? [1, 2];
    for (const id of ids) assert.ok(many.includes(plays.filter((x) => x === id).length), `${id} en ${mode}`);
    assert.ok(plays.every((x) => ids.includes(x)), mode);
  }
  for (const level of Object.keys(LEVELS))
    for (const id of ids) {
      const { info } = playGame({ levels: Array(3).fill(level), styles: Array(3).fill(id), rounds: FULL_GAME, seed: 5,
        onStep: (g) => assert.ok(g.state.turnCount < 1500, `${id} ${level}: ronda eterna`) });
      assert.equal(info.turns.length, FULL_GAME.length);
    }
});

for (const [level, games] of [['facil', 500], ['normal', 500], ['dificil', 220], ['experto', 220]]) test(`en ${LEVELS[level].name} cada estilo se nota en la mesa y ninguno manda`, () => {
  const seen = watchStyles({ level, games });
  for (const t of Object.values(seen)) t.vuelco = t.apuro - t.bota; // cuánto cambia lo que bota cuando alguien se baja
  // Lo que promete cada estilo: es quien más (o menos) lo hace. but: los que en eso juegan parecido.
  const rest = (id, sign, but) => Object.keys(seen).filter((x) => x !== id && x !== 'improvisa' && !but.includes(x)).map((x) => seen[x][sign]);
  const most = (id, sign, ...but) => assert.ok(seen[id][sign] > Math.max(...rest(id, sign, but)), `${id}, ${sign}: ${seen[id][sign]} contra ${rest(id, sign, but)}`);
  const least = (id, sign, ...but) => assert.ok(seen[id][sign] < Math.min(...rest(id, sign, but)), `${id}, ${sign}: ${seen[id][sign]} contra ${rest(id, sign, but)}`);
  least('bloquea', 'regala');
  least('arriesga', 'bota'); most('arriesga', 'pillado');
  most('espera', 'espera'); least('espera', 'primero');
  least('corre', 'espera'); most('corre', 'primero', 'arriesga');
  most('curiosea', 'pozo', 'corre');
  most('calcula', 'vuelco', 'arriesga');
  most('aligera', 'bota');
  least('disimula', 'pozo');
  most('remata', 'guarda');
  for (const id of Object.keys(seen)) assert.ok(seen[id].gana > 11 && seen[id].gana < 40, `${id} gana ${seen[id].gana.toFixed(0)} %`);
});

test('quien remata se guarda lo que calza y lo suelta junto; si a otro le queda una carta, no espera', () => {
  const melds = [meld('trio', '9s 9h 9c', 1), meld('trio', '4s 4h 4c', 2)], after = { down: true, canLayOff: true, melds };
  const at = (cards, count) => view(cards, { ...after, players: [{ count: 4, down: true }, down(count), up] });
  const play = (cards, count) => new Cpu('dificil', steady, 'remata').next(at(cards, count));
  assert.equal(play('9d 4d Ks Qh', 5).type, 'discard', 'todavía no alcanza a cerrar');
  assert.ok([12, 13].includes(deck[play('9d 4d Ks Qh', 5).card].rank), 'no bota lo que calza');
  assert.equal(play('9d 4d Ks', 5).type, 'layOff', 'suelta todo y cierra');
  assert.equal(play('9d 4d Ks Qh', 1).type, 'layOff', 'hay apuro');
  assert.equal(new Cpu('dificil', steady).next(at('9d 4d Ks Qh', 5)).type, 'layOff', 'los demás agregan altiro');
  // Una vez que empieza no se detiene a medio camino.
  const cpu = new Cpu('dificil', steady, 'remata');
  assert.equal(cpu.next(at('9d 4d Ks', 5)).type, 'layOff');
  assert.equal(cpu.next(at('4d Ks', 5)).type, 'layOff');
});

test('quien disimula deja pasar del pozo lo que lo delataría, pero no lo que lo deja bajarse', () => {
  const draw = (style, cards, top) => new Cpu('dificil', steady, style).next(view(cards, { phase: 'draw', discardTop: hand(top)[0] })).type;
  const far = '9s 9h 2c 3d 7c 8d Js Qd Kc Ah 5s 6h', near = '9s 9h 9c 5s 5h 3d 7c 8d Js Qd Kc Ah';
  assert.equal(draw('disimula', far, '9d'), 'drawStock');
  assert.equal(draw(null, far, '9d'), 'drawDiscard');
  assert.equal(draw('disimula', near, '5d'), 'drawDiscard');
});

test('quien improvisa cambia de estilo en cada ronda, y dentro de la ronda no', () => {
  for (const level of Object.keys(LEVELS)) {
    const cpu = new Cpu(level, createRng(3), 'improvisa'), worn = [];
    for (let r = 0; r < 12; r++) {
      const v = view('5s 5h 9c 9d 2d 3h 7s 8d Js Qd Kc Ah 4c', { history: [{ type: 'discard', player: -1, card: deck[r] }] });
      cpu.next(v); worn.push(cpu.mask);
      cpu.next(v); assert.equal(cpu.mask, worn[r]);
    }
    worn.forEach((x, i) => { assert.ok(STYLES[x] && x !== 'improvisa'); if (i) assert.notEqual(x, worn[i - 1]); });
    assert.ok(new Set(worn).size > 2);
  }
});

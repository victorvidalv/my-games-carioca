// Deja guardada una situación de prueba. En la consola del navegador:
//   (await import('/tests/escenario.js')).prepare('bajarse' | 'llena' | 'sucia')
import { Game } from '../js/engine/game.js';
import { createDeck, cardKey } from '../js/engine/cards.js';

const key = (t) => (t === '*' ? 52 : 'shcd'.indexOf(t.at(-1)) * 13 + ({ A: 1, J: 11, Q: 12, K: 13 }[t.slice(0, -1)] ?? +t.slice(0, -1)) - 1);

export function build(kind) {
  const deck = createDeck();
  const take = (text) => text.split(' ').map((t) => deck.splice(deck.findIndex((c) => cardKey(c) === key(t)), 1)[0]);
  const rounds = kind === 'sucia' ? ['sucia'] : kind === 'llena' ? ['1t2e'] : ['1t1e', '2t'];
  const rivals = kind === 'llena' ? 3 : 2;
  const g = Game.create({ players: [{ name: 'Tú' }, ...['Scarlett', 'Winston', 'Charlie'].slice(0, rivals).map((name) => ({ name, cpu: true, level: 'normal', character: name.toLowerCase() }))], rounds, seed: 5 });
  const s = g.state;
  s.turn = 0; s.starter = 0; s.phase = 'play'; s.turnCount = 9;
  if (kind === 'sucia') s.hands[0] = take('Ah 2s 3c 4d 5h 6s 7c 8d 9h 10s Jc Qd *');
  else if (kind === 'llena') {
    s.hands[0] = take('9h 2d *');
    const runs = [['5h 5s 5c', '5h 6h 7h 8h', '10s Js Qs Ks As'], ['Kh Kd *', 'As 2s 3s 4s 5s 6s', '6c 7c 8c 9c'], ['9d 9s 9c', 'Jd Qd Kd Ad', '3c 4c 5c 6c 7c'], ['8d 8s 8c 8h', '2h 3h 4h *', '3d 4d 5d 6d']];
    s.melds = runs.flatMap((r, owner) => r.map((t, i) => ({ type: i ? 'escala' : 'trio', cards: take(t), owner, ...(i ? {} : { rank: +t[0] || 13 }) })))
      .map((m, i) => { const f = m.cards[0]; return { ...m, id: i + 1, ...(m.type === 'escala' ? { suit: f.suit, start: f.rank } : {}) }; });
    s.nextMeldId = 20; s.downTurn = [1, 2, 3, 4];
  } else s.hands[0] = take('5h 5s 5c 7d 8d 9d 10d Jd');
  for (let i = 1; i <= rivals; i++) s.hands[i] = deck.splice(0, kind === 'llena' ? 3 : 12);
  s.discard = deck.splice(0, 3); s.stock = deck;
  return g;
}
export function prepare(kind) {
  localStorage.setItem('carioca.partida', JSON.stringify({ state: build(kind).state }));
  location.reload();
}

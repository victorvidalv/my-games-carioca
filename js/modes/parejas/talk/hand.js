// Lo que Tessa sabe de su propia mano, para contarlo como lo contaría cualquiera: cuánto le falta para bajarse, qué espera, qué le salió y qué cartas pasan por la mesa.
// Sólo mira lo suyo, lo que está a la vista de todos y, como toda pareja, cuánto le falta a la suya (js/pairs/ai/mate.js); nunca la mano de un rival. Las CPU no la escuchan: lo que cuenta no les sirve de nada.
import { keyToCard, cardKey } from '../../../engine/cards.js';
import { getRound } from '../../../engine/rules.js';
import { mates } from '../../../pairs/teams.js';
import { lacks } from '../../../pairs/ai/mate.js';

const ROOM = { near: 1 }, FACE = 11, LOTS = 6; // jota, reina y rey; cuántas de una pinta son muchas
const same = (list) => (list.length && list.every((x) => x === list[0]) ? list[0] : null);

export class Hand {
  #wants = new Set(); // las cartas con que se baja, si le falta una sola

  /** e: la jugada. me: su puesto; you: el de la persona. Devuelve los hechos, que se suman a los de siempre (chronicle.js). */
  facts(e, s, me, you) {
    const hand = s.hands[me], round = { needs: getRound(s.rounds[s.roundIndex]).needs, rules: s.rules }, down = s.downTurn[me] !== null, mine = e.player === me, seen = e.type === 'discarded' || (e.type === 'drew' && (mine || e.from === 'discard')) || e.type === 'laidOff';
    const card = !seen ? null : e.type === 'discarded' ? s.discard.at(-1) : e.card;
    // El joker tiene sus propias escenas.
    const f = card && !card.joker ? { rank: card.rank, suit: card.suit } : {};
    f.up = card ? cardKey(card) : null;
    if (['start', 'drew', 'discarded'].includes(e.type) && (mine || e.type === 'start') && !down) {
      f.near = lacks(hand, round);
      f.jokers = hand.filter((c) => c.joker).length;
      f.faces = hand.filter((c) => c.rank >= FACE).length;
      f.lots = [0, 1, 2, 3].find((p) => hand.filter((c) => !c.joker && c.suit === p).length >= LOTS) ?? null; // la pinta que le sobra
      f.twin = new Set(hand.filter((c) => !c.joker).map(cardKey)).size < hand.length - f.jokers; // dos cartas iguales, una de cada baraja
      if (e.type === 'drew') f.gained = lacks(hand.filter((c) => c !== card && c.id !== card.id), round) - f.near;
      else {
        this.#wants = new Set(f.near === ROOM.near ? Array.from({ length: 52 }, (_, k) => k).filter((k) => !lacks([...hand, keyToCard(k)], round)) : []);
        const cards = [...this.#wants].map(keyToCard);
        Object.assign(f, { needRank: same(cards.map((c) => c.rank)), needSuit: same(cards.map((c) => c.suit)) });
        // Dos iguales esperando a la tercera, cuando se juntan tríos.
        const count = (r) => hand.filter((c) => c.rank === r).length;
        f.pair = round.needs.includes('trio') ? hand.map((c) => c.rank).find((r) => r && count(r) === 2) ?? null : null;
      }
    }
    if (down) this.#wants.clear();
    // Lo que ella esperaba, en manos de otro: lo botó quien no juega antes que ella, o se lo llevaron. Y lo que se botó justo antes de su turno no se comenta: ya lo va a tomar.
    const wanted = f.up !== null && !mine && this.#wants.has(f.up);
    f.missed = wanted && e.type === 'discarded' && (e.player + 1) % s.players.length !== me;
    f.snatched = wanted && e.type === 'drew' && !mates(e.player, me);
    // A su pareja le falta una: lo dice, y nunca cuál.
    if (e.type === 'discarded' && e.player === you && s.downTurn[you] === null) f.youNear1 = lacks(s.hands[you], round) === 1;
    return f;
  }
}

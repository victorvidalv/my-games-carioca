// La partida como la ve un puesto: lo suyo, lo que está sobre la mesa y cuántas cartas tienen los demás, nunca cuáles.
// Quien mira queda siempre en el puesto 0 y los demás siguen en orden de turno, así que las pantallas son las mismas que contra la CPU.
// El resultado se abre con Game.restore para mirar (posiciones, metas, si puede agregar); las jugadas las aplica quien tiene la partida entera.

const VISIBLE = ['version', 'rounds', 'scoring', 'tally', 'goal', 'rules', 'roundIndex', 'turnCount', 'phase', 'reshuffles', 'discard', 'nextMeldId'];
/** Una carta que no se puede ver: sin número ni pinta, y con un id que no es el de ninguna. */
const covered = (n) => Array.from({ length: n }, (_, i) => ({ id: -1 - i, rank: 0, suit: -1, joker: false, hidden: true }));

/** De puesto en la partida a puesto en la pantalla de p. -1 (nadie) y null quedan igual. */
export const seatFrom = (p, n) => (i) => (i === null || i === undefined || i < 0 ? i : (i - p + n) % n);

export function seatState(s, p) {
  const n = s.players.length, at = seatFrom(p, n), turned = (list) => list?.map((_, i) => list[(i + p) % n]);
  const over = s.phase === 'roundEnd' || s.phase === 'gameEnd'; // ahí se cuentan las cartas de todos
  return structuredClone({
    ...Object.fromEntries(VISIBLE.filter((k) => s[k] !== undefined).map((k) => [k, s[k]])),
    players: turned(s.players),
    scores: s.scores.map(turned),
    hands: turned(s.hands).map((hand, i) => (i === 0 || over ? hand : covered(hand.length))),
    stock: covered(s.stock.length),
    melds: s.melds.map((m) => ({ ...m, owner: at(m.owner) })),
    downTurn: turned(s.downTurn),
    turn: at(s.turn),
    starter: at(s.starter),
    history: s.history.map((x) => ('player' in x ? { ...x, player: at(x.player) } : x)),
    result: s.result && { ...s.result, winner: at(s.result.winner), points: turned(s.result.points) },
    ...(s.jokers && { jokers: turned(s.jokers) }),
  });
}

/** Lo mismo con lo que devuelve dispatch: la carta que otro sacó del mazo no se dice. */
export function seatEvent(e, p, n) {
  const at = seatFrom(p, n), out = { ...e };
  if ('player' in e) out.player = at(e.player);
  if ('winner' in e) out.winner = at(e.winner);
  if (e.points) out.points = e.points.map((_, i) => e.points[(i + p) % n]);
  if (e.type === 'drew' && e.from === 'stock' && e.player !== p) out.card = null;
  return out;
}

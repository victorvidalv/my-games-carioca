// Lo que se pone en la mesa, para que la pareja también pueda agregar.
import { bestLayOffs, fits } from '../../ai/layoff.js';
import { extendMeld } from '../../engine/melds.js';
import { cardPoints } from '../../engine/scoring.js';

/** Al elegir con qué bajarse: cuánto suma que ahí calcen cartas que a su pareja, ya bajada, le quedan en la mano. null si no hay a quién ayudar. */
export function favors(view, mate) {
  const stuck = mate.down ? mate.hand.filter((c) => !fits(c, view)) : [];
  return stuck.length ? (melds) => stuck.reduce((sum, c) => sum + (melds.some((m) => extendMeld(m, c, view.rules)) ? cardPoints(c) + 2 : 0), 0) : null;
}

/** La misma carta, en el lugar de la mesa que le deja agregar más a su pareja; siempre que la CPU no pierda ninguna de las suyas. */
export function place(view, action, mate) {
  if (!mate.down) return action;
  const card = view.hand.find((c) => c.id === action.card), rest = view.hand.filter((c) => c !== card);
  const spots = view.melds.flatMap((m) => (card.joker && m.type === 'escala' ? ['end', 'start'] : ['end']).map((side) => ({ meld: m.id, side, bigger: extendMeld(m, card, view.rules, side) }))).filter((x) => x.bigger);
  if (spots.length < 2) return action;
  const rate = ({ meld, bigger }) => {
    const table = { ...view, melds: view.melds.map((m) => (m.id === meld ? bigger : m)) };
    return { own: bestLayOffs(rest, table).cards, mate: bestLayOffs(mate.hand, table).cards };
  };
  const side = action.side ?? 'end', now = rate(spots.find((x) => x.meld === action.meld && x.side === side) ?? spots.find((x) => x.meld === action.meld));
  let best = action, most = now.mate;
  for (const spot of spots) {
    const r = rate(spot);
    if (r.own >= now.own && r.mate > most) { most = r.mate; best = { ...action, meld: spot.meld, side: spot.side }; }
  }
  return best;
}

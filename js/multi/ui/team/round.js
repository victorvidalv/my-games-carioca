// Cierre de ronda por equipos: quién cerró, qué les quedó a los cuatro y cómo van los dos equipos.
// Se cuenta igual que en js/ui/round-end.js y con su mismo estilo, pero cada fila junta las dos manos de un equipo.
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { avatar, picture } from '../../../ui/card-view.js';
import { confetti } from '../../../ui/finale.js';
import { cup, signed } from '../../../ui/points.js';
import { winnerPanel } from '../../../ui/round-end.js';
import { sortCards } from '../../../engine/cards.js';
import { cardPoints } from '../../../engine/scoring.js';
import { getCharacter } from '../../../app/characters.js';
import { mates, sidesOf } from '../../teams.js';
import { isOurs, outcome, teamName } from './words.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const START_MS = 1650, CARD_MS = 120, TOTAL_MS = 700, EASE = 'cubic-bezier(.2,.8,.25,1)';
const hundreds = (n) => Math.floor(n / 100);

/** Una fila: lo que se ve de un equipo y cómo se mueve. now, before: su fila en la tabla, con esta ronda y sin ella. part: puntos → ancho de barra. */
function teamRow(state, now, before, part) {
  const { players, hands, result: { winner } } = state, isCup = now.cup !== null, gained = now.total - before.total, closed = winner !== null && mates(now.players[0], winner);
  const held = now.players.map((i) => sortCards(hands[i])), cards = held.map((hand) => hand.map((c) => h('i', {}, picture(c)))), worth = held.flat().map(cardPoints), flat = cards.flat();
  const place = h('b.place'), sum = h('span.sum', {}, '0'), total = h('span.total', {}, isCup ? '' : String(before.total)), tag = h('small'), added = h('i.added', { style: 'width:0' });
  const badge = isCup && cup(before.cup), small = isCup && h('small', {}, `${before.total} pts`);
  if (isCup) total.append(badge, small);
  const el = h('li', { class: `${closed ? 'closed' : ''} ${isOurs(now) ? 'you' : ''}`, style: `--c:${getCharacter(players[now.players[0]].character).color}` }, place,
    h('div.who-leads', {}, icon('crown'), h('div.duo', {}, now.players.map((i) => avatar(players[i])))),
    h('div.name', {}, h('strong', {}, teamName(players, now.players)), tag),
    h('div.meter', { 'aria-hidden': 'true' }, h('div.sum-cards', {}, cards.map((hand, k) => h('div.hand', {}, avatar(players[now.players[k]]), hand.length ? hand : h('b', {}, 'Cerró')))),
      h('div.bar-line', { class: isCup ? 'hundreds' : '', style: isCup ? `--hundred:${part(100)}` : '' }, h('i.old', { style: `width:${part(before.total)}` }), added)), sum, total);
  /** Muestra el total t; en la copa mueve también sus puntos. */
  const show = (t) => {
    added.style.width = part(t - before.total);
    if (!isCup) { total.textContent = String(t); return; }
    small.textContent = `${t} pts`;
    const value = badge.lastChild, text = signed(before.cup + (closed ? 1 : 0) - (hundreds(t) - hundreds(before.total)));
    if (value.textContent === text) return;
    value.textContent = text;
    badge.animate?.([{}, { transform: 'scale(1.35)' }, {}], { duration: 350, easing: 'ease-out' });
  };
  let counted = 0;
  return {
    el, total, cards: worth.length, gained, show, before: before.total,
    /** Suma la carta k. */
    count(k) { if (k < worth.length) { counted += worth[k]; flat[k].className = 'in'; sum.textContent = `+${counted}`; } },
    counted() { for (const c of flat) c.className = 'in'; sum.textContent = gained ? `+${gained}` : '0'; },
    /** Su lugar y por qué. how: outcome de la partida hasta aquí. */
    settle({ how, tiebreak }) {
      const lost = isCup ? hundreds(now.total) - hundreds(before.total) : 0, first = now.place === 1;
      place.textContent = `${now.place}º`;
      el.classList.toggle('first', first);
      if (tiebreak) small.classList.add('breaks');
      const change = [closed && '+1 por ganar', lost && `−${lost} por los ${hundreds(now.total) * 100}`].filter(Boolean).join(', ');
      tag.textContent = first && tiebreak ? 'Por menos puntos' : (isCup && change) || (!first ? '' : how === 'tie' ? 'Van empatados' : 'Va ganando');
    },
  };
}

/** Lo que dice el cartel cuando cierra alguien que no es la persona: de qué equipo es la ronda. */
function panel(game) {
  const { players, result: { winner } } = game.state;
  return winnerPanel(game, winner > 0 ? { title: mates(winner, 0) ? `¡${players[winner].name} cerró para tu equipo!` : `${players[winner].name} cerró para su equipo` } : {});
}

/** sound(nombre, opciones) suena si el sonido está activo. Se resuelve al pasar a la ronda siguiente. */
export function showRoundEnd(game, sound) {
  const { state } = game, { scores, result: { winner } } = state, table = sidesOf(state), past = sidesOf(state, scores.length - 1), isCup = table[0].cup !== null;
  const longest = Math.max(...table.map((x) => x.total), isCup ? 100 : 1), part = (n) => `${(n / longest * 100).toFixed(2)}%`;
  const rows = past.map((before) => teamRow(state, table.find((x) => x.players[0] === before.players[0]), before, part)); // en el orden en que venían
  const list = h('ol.tally.sides', {}, rows.map((r) => r.el));
  return new Promise((resolve) => {
    let skipped = calm.matches || document.hidden, wake = null, open = true;
    const wait = (ms) => (skipped || !open ? null : new Promise((r) => { wake = r; setTimeout(r, ms); }));
    const next = h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, 'Siguiente ronda');
    const dlg = h('dialog.round-end.team-round', { 'aria-label': 'Fin de la ronda' }, panel(game),
      h('div.tally-box', {}, h('div.tally-head', {}, h('strong', {}, isCup ? 'Gana el equipo con más copas' : 'Gana el equipo con menos puntos'), h('span', {}, 'Esta ronda'), h('span', {}, isCup ? 'Copa' : 'Total')), list, next));
    dlg.addEventListener('click', (e) => { if (e.target !== next) { skipped = true; wake?.(); } }); // un toque adelanta todo
    dlg.addEventListener('close', () => { open = false; wake?.(); dlg.remove(); resolve(); });
    if (winner !== null && !skipped) dlg.prepend(confetti(mates(winner, 0) ? 40 : 14));
    document.body.append(dlg);
    dlg.showModal();
    run();

    async function run() {
      await wait(START_MS - 350);
      dlg.classList.add('counting');
      await wait(350);
      // 1. Cada carta que quedó en la mano suma lo suyo, los dos equipos a la vez.
      for (let k = 0, most = Math.max(...rows.map((r) => r.cards)); k < most && !skipped && open; k++) {
        for (const r of rows) r.count(k);
        sound('count', { step: k });
        await wait(CARD_MS);
      }
      for (const r of rows) r.counted();
      dlg.classList.add('summed');
      await wait(650);
      // 2. Lo que sumó pasa al total, y la barra crece con él.
      dlg.classList.add('charting');
      await wait(350);
      for (const r of rows) if (r.gained && !skipped) r.total.classList.add('growing');
      for (let start = performance.now(), k = 0; k < 1 && !skipped && open;) {
        k = Math.min(1, (performance.now() - start) / TOTAL_MS);
        for (const r of rows) r.show(Math.round(r.before + r.gained * k));
        await wait(30);
      }
      if (!open) return;
      // 3. Quedan los totales y cada equipo pasa a su lugar.
      const from = rows.map((r) => r.el.getBoundingClientRect().top), how = outcome(table);
      for (const r of rows) { r.show(r.before + r.gained); r.total.classList.remove('growing'); r.settle(how); }
      list.append(...table.map((x) => rows[past.findIndex((p) => p.players[0] === x.players[0])].el));
      dlg.classList.add('settled');
      if (skipped) return;
      sound('settle');
      rows.forEach((r, i) => {
        const dy = from[i] - r.el.getBoundingClientRect().top;
        if (Math.abs(dy) > 1) r.el.animate([{ transform: `translateY(${dy}px)` }, {}], { duration: 520, easing: EASE });
      });
    }
  });
}

// Cierre de ronda: quién la ganó, cuánto sumó cada uno y cómo van. Nada más.
// La suma se cuenta carta por carta y después pasa al total y a su barra: la más corta va ganando.
// En Moderna la barra lleva una marca cada 100 puntos: al cruzarla se pierde uno, y quien cerró gana uno.
// El cartel es de quien ganó la ronda; la corona, de quien va ganando la partida. La fila propia va en claro. Un toque adelanta todo.
import { h } from './dom.js';
import { icon } from './icons.js';
import { picture, avatar } from './card-view.js';
import { confetti } from './finale.js';
import { sortCards } from '../engine/cards.js';
import { cardPoints, tableOf } from '../engine/scoring.js';
import { cup, evened, roundsOf, signed, tied } from './points.js';
import { getRound } from '../engine/rules.js';
import { getCharacter, portrait } from '../people/characters.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const WINNER_MS = 1300;
const CARD_MS = 120;
const TOTAL_MS = 700;
const EASE = 'cubic-bezier(.2,.8,.25,1)';

const initial = (p) => p.name.trim().charAt(0).toUpperCase();

/** title y line: lo que dice el cartel, si no es lo de siempre. star: una estrella sobre quien ganó. winner: de quién es el cartel, si no es de quien ganó la ronda. */
export function winnerPanel(game, { title, line, star = false, winner = game.state.result.winner } = {}) {
  const { players, roundIndex, rounds } = game.state;
  const p = players[winner], c = p && getCharacter(p.character);
  const face = !p ? h('div.no-winner', {}, picture(null)) : c ? h('img', { src: portrait(c.id), alt: '' }) : h('span.medal', { 'aria-hidden': 'true' }, initial(p));
  return h('div.closer', { style: `--c:${c?.color ?? '#b98a1d'}` },
    h('div.bust', {}, p && star && icon('star'), face),
    h('div.closer-name', {},
      h('h2', {}, title ?? (!p ? 'Nadie cerró' : winner === 0 ? '¡Ganaste la ronda!' : `${p.name} ganó la ronda`)),
      h('p', {}, line ?? (!p ? 'Se acabó el mazo: todos suman' : `Ronda ${roundIndex + 1} de ${rounds.length}: ${getRound(rounds[roundIndex]).name}`))),
    h('div.remarks')); // lo que comentan los rivales (speech.js)
}

/** sound(nombre, opciones) suena si el sonido está activo. title, line y next: el cartel y el botón, si no son los de siempre; won: quién celebra, si no es quien ganó la ronda. Se resuelve al pasar a la ronda siguiente. */
export function showRoundEnd(game, sound, { title, line, next: go = 'Siguiente ronda', won } = {}) {
  const { players, hands, scores, result: { winner, points } } = game.state;
  const now = game.totals, before = now.map((t, i) => t - points[i]);
  const table = game.ranking, leaders = table.filter((x) => x.place === 1), past = tableOf(game.state, scores.slice(0, -1));
  const isCup = table[0].cup !== null;
  // Puntos de Moderna de cada uno cuando su total va en t: quien cerró ya sumó el suyo.
  const cupAt = (i, t) => past.find((x) => x.player === i).cup + (i === winner ? 1 : 0) - (Math.floor(t / 100) - Math.floor(before[i] / 100));
  const longest = Math.max(...now, isCup ? 100 : 1), part = (n) => `${(n / longest * 100).toFixed(2)}%`;
  const rows = players.map((p, i) => {
    const cards = sortCards(hands[i]);
    const el = {
      place: h('b.place', {}), sum: h('span.sum', {}, '0'), total: h('span.total', {}, isCup ? '' : String(before[i])),
      cards: cards.map((c) => h('i', {}, picture(c))), tag: h('small', {}),
      old: h('i.old', { style: `width:${part(before[i])}` }), added: h('i.added', { style: 'width:0' }),
    };
    if (isCup) el.total.append(el.cup = cup(past.find((x) => x.player === i).cup), el.small = h('small', {}, `${before[i]} pts`));
    /** Muestra el total t; en Moderna mueve también lo que lleva. */
    el.show = (t) => {
      if (!isCup) { el.total.textContent = String(t); return; }
      el.small.textContent = `${t} pts`;
      const value = el.cup.lastChild, text = signed(cupAt(i, t));
      if (value.textContent === text) return;
      value.textContent = text;
      el.cup.animate?.([{}, { transform: 'scale(1.35)' }, {}], { duration: 350, easing: 'ease-out' });
    };
    el.row = h('li', { class: `${i === winner ? 'closed' : ''} ${i === 0 ? 'you' : ''}`, style: `--c:${getCharacter(p.character)?.color ?? '#d9a93a'}` }, el.place,
      h('div.who-leads', {}, icon('crown'), avatar(p) ?? h('span.avatar.initial', { 'aria-hidden': 'true' }, initial(p))),
      h('div.name', {}, h('strong', {}, p.name), el.tag),
      h('div.meter', { 'aria-hidden': 'true' }, h('div.sum-cards', {}, el.cards), h('div.bar-line', { class: isCup ? 'hundreds' : '', style: isCup ? `--hundred:${part(100)}` : '' }, el.old, el.added)), el.sum, el.total);
    return { ...el, worth: cards.map(cardPoints), player: i };
  });
  const list = h('ol.tally', {}, past.map((x) => rows[x.player].row));

  return new Promise((resolve) => {
    let skipped = calm.matches || document.hidden, wake = null, open = true;
    const wait = (ms) => (skipped || !open ? null : new Promise((r) => { wake = r; setTimeout(r, ms); }));
    const skip = () => { skipped = true; wake?.(); };
    const next = h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, go);
    const dlg = h('dialog.round-end', { 'aria-label': 'Fin de la ronda' },
      winnerPanel(game, { title, line, star: won !== undefined, winner: won }),
      h('div.tally-box', {}, h('div.tally-head', {}, h('strong', {}, isCup ? 'Gana quien suma más por rondas' : 'Gana quien tiene menos puntos'), h('span', {}, 'Esta ronda'), h('span', {}, isCup ? 'Moderna' : 'Total')), list, next));
    dlg.addEventListener('click', (e) => { if (e.target !== next) skip(); });
    dlg.addEventListener('close', () => { open = false; wake?.(); dlg.remove(); resolve(); });
    const party = won ?? winner;
    if (party !== null && !skipped) dlg.prepend(confetti(party ? 14 : won === 0 ? 70 : 40));
    document.body.append(dlg);
    dlg.showModal();
    run();

    async function run() {
      await wait(WINNER_MS);
      dlg.classList.add('counting');
      await wait(350);
      // 1. Cada carta que quedó en la mano suma lo suyo, todos a la vez.
      const most = Math.max(...rows.map((r) => r.worth.length));
      const sums = rows.map(() => 0);
      for (let k = 0; k < most && !skipped && open; k++) {
        rows.forEach((r, i) => {
          if (k >= r.worth.length) return;
          sums[i] += r.worth[k];
          r.cards[k].className = 'in';
          r.sum.textContent = `+${sums[i]}`;
        });
        sound('count', { step: k });
        await wait(CARD_MS);
      }
      rows.forEach((r, i) => { r.cards.forEach((c) => { c.className = 'in'; }); r.sum.textContent = points[i] ? `+${points[i]}` : '0'; });
      dlg.classList.add('summed');
      await wait(650);
      // 2. Lo que sumó pasa al total, y la barra crece con él.
      dlg.classList.add('charting');
      await wait(350);
      if (!skipped && open) {
        rows.forEach((r, i) => { if (points[i]) r.total.classList.add('growing'); });
        const start = performance.now();
        for (let k = 0; k < 1 && !skipped && open;) {
          k = Math.min(1, (performance.now() - start) / TOTAL_MS);
          rows.forEach((r, i) => { r.show(Math.round(before[i] + points[i] * k)); r.added.style.width = part(points[i] * k); });
          await wait(30);
        }
      }
      if (!open) return;
      // 3. Quedan los totales y cada uno pasa a su lugar.
      const from = rows.map((r) => r.row.getBoundingClientRect().top);
      rows.forEach((r, i) => { r.show(now[i]); r.total.classList.remove('growing'); r.added.style.width = part(points[i]); });
      for (const x of table) {
        const r = rows[x.player];
        r.place.textContent = `${x.place}º`;
        r.row.classList.toggle('first', x.place === 1);
        const lost = isCup ? Math.floor(now[x.player] / 100) - Math.floor(before[x.player] / 100) : 0;
        const change = !isCup ? '' : x.player === winner ? '+1 por ganar' : lost ? `−${lost} por los ${Math.floor(now[x.player] / 100) * 100}` : '';
        if (tied(x, table)) r.small.classList.add('breaks');
        r.tag.textContent = evened(x, table) ? (x.place === 1 && leaders.length === 1 ? `Por ${roundsOf(x.won)}` : roundsOf(x.won)) : x.place === 1 && leaders.length === 1 && tied(x, table) ? 'Por menos puntos' : change || (x.place > 1 ? '' : leaders.length > 1 ? 'Van empatados' : won !== undefined ? (x.player ? 'Ganó' : '¡Ganaste!') : x.player === 0 ? 'Vas ganando' : 'Va ganando');
        list.append(r.row);
      }
      dlg.classList.add('settled');
      if (skipped) return;
      sound('settle');
      rows.forEach((r, i) => {
        const dy = from[i] - r.row.getBoundingClientRect().top;
        if (Math.abs(dy) > 1) r.row.animate([{ transform: `translateY(${dy}px)` }, {}], { duration: 520, easing: EASE });
      });
    }
  });
}

// Cierre de ronda: quién la ganó, cuánto sumó cada uno y cómo van. Nada más.
// La suma se cuenta carta por carta. En Clásica pasa al total y a su barra: la más corta va ganando.
// En Moderna no hay barra: se dice qué le pasó a cada uno y cuánto ganó o perdió por eso.
// El cartel es de quien ganó la ronda; en la tabla, la corona es de quien va ganando la partida. La fila propia va en claro. Un toque adelanta todo.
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

/** title y line: lo que dice el cartel, si no es lo de siempre. crown: una corona sobre quien ganó. winner: de quién es el cartel, si no es de quien ganó la ronda. */
export function winnerPanel(game, { title, line, crown = false, winner = game.state.result.winner } = {}) {
  const { players, roundIndex, rounds } = game.state;
  const p = players[winner], c = p && getCharacter(p.character);
  const face = !p ? h('div.no-winner', {}, picture(null)) : c ? h('img', { src: portrait(c.id), alt: '' }) : h('span.medal', { 'aria-hidden': 'true' }, initial(p));
  return h('div.closer', { style: `--c:${c?.color ?? '#b98a1d'}` },
    h('div.bust', {}, p && crown && icon('crown'), face),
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
  const gain = (i) => table.find((x) => x.player === i).cup - past.find((x) => x.player === i).cup;
  const longest = Math.max(...now, 1), part = (n) => `${(n / longest * 100).toFixed(2)}%`;
  const rows = players.map((p, i) => {
    const cards = sortCards(hands[i]);
    const el = {
      place: h('b.place', {}), sum: h('span.sum', {}, '0'), total: h('span.total', {}, isCup ? '' : String(before[i])),
      cards: cards.map((c) => h('i', {}, picture(c))), tag: h('small', {}),
    };
    const strip = h('div.sum-cards', { 'aria-hidden': 'true' }, el.cards);
    if (isCup) {
      const badge = cup(past.find((x) => x.player === i).cup), more = gain(i), hundreds = Math.floor(now[i] / 100), crossed = hundreds > Math.floor(before[i] / 100);
      el.total.append(badge);
      /** Lo que pasó, lo que eso vale y con cuánto queda. */
      el.tell = () => {
        el.tag.textContent = i === winner ? (i ? 'Ganó la ronda' : 'Ganaste la ronda') : `${points[i]} en cartas${crossed ? `: ${i ? 'pasó' : 'pasaste'} los ${hundreds * 100}` : ''}`;
        el.sum.textContent = more ? (more > 0 ? `+${more}` : signed(more)) : 'igual';
        el.sum.classList.add(more > 0 ? 'up' : more ? 'down' : 'even');
        badge.lastChild.textContent = signed(table.find((x) => x.player === i).cup);
        if (more) badge.animate?.([{}, { transform: 'scale(1.35)' }, {}], { duration: 350, easing: 'ease-out' });
      };
    } else {
      el.old = h('i.old', { style: `width:${part(before[i])}` });
      el.added = h('i.added', { style: 'width:0' });
    }
    el.row = h('li', { class: `${i === winner ? 'closed' : ''} ${i === 0 ? 'you' : ''}`, style: `--c:${getCharacter(p.character)?.color ?? '#d9a93a'}` }, el.place,
      h('div.who-leads', {}, icon('crown'), avatar(p) ?? h('span.avatar.initial', { 'aria-hidden': 'true' }, initial(p))),
      h('div.name', {}, h('strong', {}, p.name), el.tag, isCup && strip),
      !isCup && h('div.meter', { 'aria-hidden': 'true' }, strip, h('div.bar-line', {}, el.old, el.added)), el.sum, el.total);
    return { ...el, worth: cards.map(cardPoints), player: i };
  });
  const list = h('ol.tally', { class: isCup ? 'modern' : '' }, past.map((x) => rows[x.player].row));

  return new Promise((resolve) => {
    let skipped = calm.matches || document.hidden, wake = null, open = true;
    const wait = (ms) => (skipped || !open ? null : new Promise((r) => { wake = r; setTimeout(r, ms); }));
    const skip = () => { skipped = true; wake?.(); };
    const next = h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, go);
    const dlg = h('dialog.round-end', { 'aria-label': 'Fin de la ronda' },
      winnerPanel(game, { title, line, crown: won !== undefined, winner: won }),
      h('div.tally-box', {}, h('div.tally-head', {}, h('strong', {}, isCup ? 'Así quedó la ronda' : 'Gana quien tiene menos puntos'), h('span', {}, 'Esta ronda'), h('span', {}, isCup ? 'Puntaje' : 'Total')), list,
        isCup && h('p.tally-rule', {}, '+1 por ganar la ronda. −1 cada vez que tus cartas suman otros 100. Gana quien tenga más.'), next));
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
      // 2. Lo que sumó pasa al total, y la barra crece con él; en Moderna, lo que ganó o perdió.
      dlg.classList.add('charting');
      if (isCup) { for (const r of rows) r.tell(); await wait(TOTAL_MS); } else await wait(350);
      if (!isCup && !skipped && open) {
        rows.forEach((r, i) => { if (points[i]) r.total.classList.add('growing'); });
        const start = performance.now();
        for (let k = 0; k < 1 && !skipped && open;) {
          k = Math.min(1, (performance.now() - start) / TOTAL_MS);
          rows.forEach((r, i) => { r.total.textContent = String(Math.round(before[i] + points[i] * k)); r.added.style.width = part(points[i] * k); });
          await wait(30);
        }
      }
      if (!open) return;
      // 3. Quedan los totales y cada uno pasa a su lugar.
      const from = rows.map((r) => r.row.getBoundingClientRect().top);
      if (!isCup) rows.forEach((r, i) => { r.total.textContent = String(now[i]); r.total.classList.remove('growing'); r.added.style.width = part(points[i]); });
      for (const x of table) {
        const r = rows[x.player];
        r.place.textContent = `${x.place}º`;
        r.row.classList.toggle('first', x.place === 1);
        // Con el mismo puntaje deciden las cartas: sólo entonces se dice cuánto suman.
        if (tied(x, table)) r.total.append(h('small.breaks', {}, `${x.total} en cartas`));
        if (!isCup) r.tag.textContent = evened(x, table) ? (x.place === 1 && leaders.length === 1 ? `Por ${roundsOf(x.won)}` : roundsOf(x.won)) : x.place > 1 ? '' : leaders.length > 1 ? 'Van empatados' : won !== undefined ? (x.player ? 'Ganó' : '¡Ganaste!') : x.player === 0 ? 'Vas ganando' : 'Va ganando';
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

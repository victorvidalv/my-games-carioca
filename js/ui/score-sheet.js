// La ventana de puntajes: quién va primero y por qué, en una frase, y una sola tabla con las columnas en el orden en que van.
// La usan las partidas de cada uno por su lado (dialogs.js) y las de a dos (js/pairs/ui/scores.js); cada una dice cómo se llaman sus lados.
import { h } from './dom.js';
import { getRound } from '../engine/rules.js';
import { icon } from './icons.js';
import { sortCards } from '../engine/cards.js';
import { picture, avatar } from './card-view.js';
import { count, cup, evened, signed, tied } from './points.js';

/** Cómo se habla de cada lado. leads y won: la frase entera. alike: «empata». has: «tiene». got: «ganó». with: «contigo». */
export const YOU = { name: 'tú', leads: 'Vas ganando', won: 'Ganaste la partida', alike: 'empatas', has: 'tienes', got: 'ganaste', with: 'contigo' };
export const someone = (name) => ({ name, leads: `${name} va ganando`, won: `${name} ganó la partida`, alike: 'empata', has: 'tiene', got: 'ganó', with: `con ${name}` });

/** table: las filas de la clasificación, la primera adelante. say(fila): cómo se habla de ella. */
function whoLeads(table, say, over) {
  const firsts = table.filter((x) => x.place === 1), [first, second] = table, main = (x) => (x.cup === null ? count(x.total) : count(x.cup));
  if (firsts.length > 1) return [h('b', {}, over ? 'Empate' : 'Van empatados'), firsts.length < table.length && `: ${new Intl.ListFormat('es').format(firsts.map((x) => say(x).name))}`, `, con ${main(first)}`];
  const a = say(first), b = say(second), lead = h('b', {}, over ? a.won : a.leads);
  if (tied(first, table)) return [lead, `: ${a.alike} a ${signed(first.cup)} ${b.with} y ${a.has} menos puntos en cartas, ${first.total} contra ${second.total}`];
  if (evened(first, table)) return [lead, `: ${a.alike} a ${first.total} ${b.with} y ${a.got} más rondas, ${first.won} contra ${second.won}`];
  return [lead, `, con ${main(first)}`];
}

/** table: las filas, en orden; title, si juntan a más de uno. of(fila): los puestos que junta. hands: lo que le quedó a cada uno, si se muestra. known: cuántas rondas ya se sabe cuáles son. */
export function scoreSheet(state, table, { say, of = (x) => [x.player], hands = null, known = Infinity }) {
  const { players, scores, rounds, phase } = state, last = scores.length - 1, over = phase === 'gameEnd', isCup = table[0].cup !== null, pairs = of(table[0]).length > 1;
  const cells = table.flatMap(of), first = (x) => last >= 0 && x.place === 1, edge = (i) => (pairs && i === of(table[0]).length ? 'edge' : '');
  const line = (label, cls, value) => h('tr', { class: cls }, h('th', {}, label), table.map((x, i) => h('td', { colspan: pairs ? of(x).length : null, class: `${first(x) ? 'best' : ''} ${pairs && i ? 'edge' : ''}` }, value(x))));
  const won = table.some((x) => evened(x, table));
  return h('div', {},
    h('p.leads', {}, last < 0 ? 'Todavía no termina ninguna ronda' : whoLeads(table, say, over)),
    h('div.scroll', {}, h('table.scores', { class: pairs ? 'by-two' : '' },
      h('thead', {},
        h('tr', {}, h('td'), table.map((x, i) => h('th', { colspan: pairs ? of(x).length : null, class: `${pairs && i ? 'edge' : ''}` },
          h('div.col', {}, last >= 0 && h('b.place', {}, `${x.place}º`), pairs ? h('strong', {}, x.title) : [avatar(players[x.player]), h('strong', {}, players[x.player].name)])))),
        line(isCup ? 'Puntaje' : 'Total', 'main', (x) => [first(x) && icon('crown'), isCup ? cup(x.cup) : String(x.total)]),
        isCup && line('Cartas', 'also', (x) => h('span', { class: tied(x, table) ? 'breaks' : '' }, String(x.total))),
        won && line('Rondas ganadas', 'also', (x) => h('span', { class: evened(x, table) ? 'breaks' : '' }, String(x.won))),
        pairs && h('tr.each', {}, h('th', {}, 'Ronda'), cells.map((p, i) => h('th', { class: edge(i) }, avatar(players[p]), h('span', {}, players[p].name))))),
      h('tbody', {}, rounds.map((id, r) => h('tr', { class: r === last ? 'last' : scores[r] ? '' : 'pending' }, h('th', {}, r < known ? getRound(id).name : 'Por salir', r === last && h('em', {}, 'Última')),
        cells.map((p, i) => h('td', { class: `${scores[r]?.[p] === 0 ? 'zero' : ''} ${edge(i)}` }, scores[r]?.[p] === 0 && icon('crown'), scores[r] ? String(scores[r][p]) : '–'))))))),
    hands && h('section.held', { 'aria-label': 'Lo que quedó en la mano' }, cells.filter((p) => hands[p].length).map((p) => h('div', {}, avatar(players[p]), h('div.left-cards', {}, sortCards(hands[p]).map((c) => picture(c)))))));
}

/** cls: 'dlg-scores' desde la mesa o 'dlg-round' al final. */
export function scoreDialog(cls, title, body, button) {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: cls, 'aria-label': title },
      h('h2', {}, title), h('div.dlg-body', {}, body),
      h('form', { method: 'dialog' }, h('button.btn.solid.big', { autofocus: true }, button)));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

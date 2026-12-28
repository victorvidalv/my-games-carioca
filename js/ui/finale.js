// Final de la partida: podio, celebración y qué hacer después.
import { h } from './dom.js';
import { icon } from './icons.js';
import { rivalBye } from './goodbye.js';
import { ownMark } from './own-mark.js';
import { showFinalScores } from './dialogs.js';
import { count, cup, evened, shortRounds, spoken, tied, signed } from './points.js';
import { farewellLine } from '../tessa/ui/friend.js';
import { getRound } from '../engine/rules.js';
import { getCharacter, portrait } from '../people/characters.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const SUITS = ['♠', '♥', '♣', '♦'];
export const REVEAL_MS = 1500; // el primer lugar aparece al final

export function confetti(amount) {
  return h('div.confetti', { 'aria-hidden': 'true' }, Array.from({ length: amount }, (_, i) => {
    const r = Math.random;
    return h('i', { class: i % 3 ? (i % 2 ? 'red' : 'white') : 'gold',
      style: `left:${(r() * 100).toFixed(1)}%;--s:${(16 + r() * 22).toFixed(0)}px;--d:${(r() * 2.2).toFixed(2)}s;--t:${(2.8 + r() * 2.4).toFixed(2)}s;--x:${(r() * 160 - 80).toFixed(0)}px;--r:${(r() * 900 - 450).toFixed(0)}deg` },
    `${SUITS[i % 4]}\uFE0E`);
  }));
}

/** Las estrellas recién ganadas, con a quién y en qué nivel, o por qué logro. */
export const wonStars = (stars) => stars.length > 0 && h('p.won-stars', {}, h('b', {}, stars.length > 1 ? 'Estrellas nuevas' : 'Estrella nueva'), stars.map((w) => h('span', {}, icon('star'), `${w.name} ${w.levelName ?? ''}`)));

function step(row, players, table) {
  const { player, total, place } = row;
  const p = players[player], c = getCharacter(p.character);
  return h('li', { class: `p${place}`, style: `--c:${c?.color ?? '#b98a1d'}`, 'aria-label': `${place}º lugar: ${p.name}, ${spoken(row)}` },
    h('div.bust', {}, place === 1 && icon('crown'),
      c ? h('img', { src: portrait(c.id), alt: '' }) : h('span.medal', { 'aria-hidden': 'true' }, p.name.trim().charAt(0).toUpperCase())),
    h('div.plinth', {}, h('b', {}, `${place}º`), h('strong', {}, p.name), row.cup !== null && cup(row.cup), h('span', { class: tied(row, table) ? 'breaks' : '' }, `${total} pts`), table.some((x) => evened(x, table)) && h('span', { class: evened(row, table) ? 'breaks' : '' }, shortRounds(row.won))));
}

/** stars: estrellas recién ganadas. league: { city, points } si es una fecha del tour: se ve la ciudad de fondo y se sigue a los resultados. said: algo bueno de cómo jugó la persona (rewards/marks.js); si no hay, se cuenta la última ronda. tessa: con qué se despide ella, { text, pose } o null. bye: y si no está ella, con qué se despide un rival. again: si se puede pedir la revancha. title: el título, si no es el de siempre. Devuelve 'rematch', 'home' o 'next'. onReveal se llama cuando aparece el primer lugar. */
export function showFinale(game, stars, onReveal, { league = null, said = null, tessa = null, bye = null, again = true, title: own = null } = {}) {
  const { players, rounds, scores } = game.state;
  const table = game.ranking, mine = table.find((x) => x.player === 0);
  const winners = game.winners, won = winners.includes(0), tie = winners.length > 1;
  const title = own ?? (league ? (won ? `¡${tie ? 'Empataste' : 'Ganaste'} en ${league.city.name}!` : `${mine.place === 2 ? 'Segundo' : 'Tercer'} lugar en ${league.city.name}`) : tie ? '¡Empate!' : won ? '¡Ganaste la partida!' : `Gana ${players[winners[0]].name}`);
  const names = winners.map((i) => players[i].name);
  const second = table.find((x) => x.place > 1);
  // En Moderna la distancia se mide en sus puntos; si ahí van iguales, decidieron los de cartas.
  const gap = (x) => (table[0].cup > x.cup ? count(table[0].cup - x.cup) : count(x.total - table[0].total));
  const byCards = (rival, verb, x) => `Empate a ${signed(x.cup)} con ${players[rival].name}. ${verb} por las cartas: ${table[0].total} contra ${count(x.total)}`;
  const level = (x) => x.cup !== null && x.cup === table[0].cup;
  // En un tour clásico, con los mismos puntos decide quien ganó más rondas.
  const same = (x, y) => evened(x, table) && x.total === y.total, byWon = (x, y) => `por rondas ganadas: ${x.won} contra ${y.won}`;
  const byRounds = (rival, x) => `Empate a ${count(x.total)} con ${players[rival].name}${won ? '. Ganas' : ', que gana'} ${byWon(table[0], x)}`;
  /** Si la persona no ganó y empató con quien tampoco, por qué quedó antes o después. */
  const also = () => {
    const x = table.find((r) => r !== mine && same(r, mine)), name = x && players[x.player].name;
    return !x ? '' : x.place === mine.place ? `. Compartes el lugar con ${name}` : x.place > mine.place ? `. Empataste con ${name} y quedas antes ${byWon(mine, x)}` : `. Empataste con ${name}, que queda antes ${byWon(x, mine)}`;
  };
  const line = tie ? `${names.slice(0, -1).join(', ')} y ${names.at(-1)} comparten el primer lugar`
    : won ? (level(second) ? byCards(second.player, 'Ganas', second) : same(table[0], second) ? byRounds(second.player, second) : `Le sacaste ${gap(second)} de ventaja a ${players[second.player].name}`)
      : level(mine) ? byCards(winners[0], 'Gana', mine) : same(table[0], mine) ? byRounds(winners[0], mine) : league ? `Gana ${names[0]}. Quedaste a ${gap(mine)}${also()}` : `Quedaste en ${mine.place}º lugar, a ${gap(mine)}`;
  const closer = scores.at(-1).indexOf(0);
  const last = `Última ronda, ${getRound(rounds.at(-1)).name.toLowerCase()}: ${closer < 0 ? 'nadie cerró' : closer ? `cerró ${players[closer].name}` : 'cerraste tú'}`;
  // En el podio el primero va al centro: 2º, 1º, 3º y 4º.
  const [first, next, ...rest] = table;
  return new Promise((resolve) => {
    let choice = league ? 'next' : 'home';
    const pick = (what) => () => { choice = what; dlg.close(); };
    const dlg = h('dialog.finale', { 'aria-label': title, class: `${won ? 'won' : ''} ${calm.matches ? 'shown' : ''} ${league ? 'in-city' : ''}`, style: league ? `--city:url(../img/tour/${league.city.id}.webp)` : '' },
      h('div.finale-head', {}, h('h2', {}, title), h('p', {}, line),
        league && h('p.league-points', {}, h('b', {}, league.points ? `+${league.points}` : '0'), ` ${league.points === 1 ? 'punto' : 'puntos'} en el tour`),
        wonStars(stars)),
      h('ol.podium', {}, [next, first, ...rest].map((x) => step(x, players, table))),
      ownMark(said, '.finale-last') || (!tessa && !bye && h('p.finale-last', {}, last)),
      farewellLine(tessa) || rivalBye(bye),
      h('div.finale-actions', {},
        (league || again) && h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: pick(league ? 'next' : 'rematch') } }, league ? 'Ver resultados' : 'Revancha'),
        h('button.btn.soft.big', { type: 'button', on: { click: () => showFinalScores(game) } }, icon('scores'), 'Ver puntajes'),
        !league && h('button.btn.big', { type: 'button', class: again ? 'soft' : 'solid', on: { click: pick('home') } }, icon('home'), 'Inicio')));
    dlg.addEventListener('cancel', (e) => e.preventDefault()); // se sale eligiendo, no por accidente
    const reveal = setTimeout(() => {
      dlg.classList.add('shown');
      if (!calm.matches) dlg.prepend(confetti(won ? 70 : 22));
      onReveal();
    }, calm.matches ? 0 : REVEAL_MS);
    dlg.addEventListener('close', () => { clearTimeout(reveal); dlg.remove(); resolve(choice); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

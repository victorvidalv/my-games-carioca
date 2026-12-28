// El final por equipos: un podio de dos, cada uno con sus dos jugadores. Mismo estilo que js/ui/finale.js.
import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { rivalBye } from '../../ui/goodbye.js';
import { ownMark } from '../../ui/own-mark.js';
import { confetti, REVEAL_MS, wonStars } from '../../ui/finale.js';
import { cup } from '../../ui/points.js';
import { getRound } from '../../engine/rules.js';
import { getCharacter, portrait } from '../../people/characters.js';
import { sidesOf } from '../teams.js';
import { isOurs, outcome, teamName, verdict } from './words.js';
import { showFinalScores } from './scores.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

const step = (side, players, tiebreak) => h('li', { class: `p${side.place}`, style: `--c:${getCharacter(players[side.players[0]].character).color}` },
  h('div.bust', {}, side.place === 1 && icon('crown'), h('div.dupla', {}, side.players.map((i) => h('img', { src: portrait(players[i].character), alt: '' })))),
  h('div.plinth', {}, h('b', {}, `${side.place}º`), h('strong', {}, teamName(players, side.players)), side.cup !== null && cup(side.cup), h('span', { class: tiebreak ? 'breaks' : '' }, `${side.total} pts`)));

/** stars: estrellas recién ganadas, si las hay. said: algo bueno de cómo jugó la persona (rewards/marks.js). Devuelve 'rematch' o 'home'. onReveal se llama cuando aparece el primer lugar. again: false si no hay revancha. home: qué dice el botón para salir. note: algo más que mostrar. bye: con qué se despide un rival. */
export function showFinale(game, onReveal, stars = [], said = null, { again = true, home = [icon('home'), 'Inicio'], note = null, bye = null } = {}) {
  const { players, rounds, scores } = game.state, sides = sidesOf(game.state), { title, line } = verdict(players, sides), { won, tiebreak } = outcome(sides);
  const closer = scores.at(-1).indexOf(0), last = `Última ronda, ${getRound(rounds.at(-1)).name.toLowerCase()}: ${closer < 0 ? 'nadie cerró' : closer ? `cerró ${players[closer].name}` : 'cerraste tú'}`;
  return new Promise((resolve) => {
    let choice = 'home';
    const pick = (what) => () => { choice = what; dlg.close(); };
    const dlg = h('dialog.finale.team-finale', { 'aria-label': title, class: `${won ? 'won' : ''} ${calm.matches ? 'shown' : ''}` },
      h('div.finale-head', {}, h('h2', {}, title), h('p', {}, line), wonStars(stars)),
      h('ol.podium', {}, sides.toSorted((a, b) => isOurs(b) - isOurs(a)).map((x) => step(x, players, tiebreak))), // el propio, siempre a la izquierda
      ownMark(said, '.finale-last') || (!bye && h('p.finale-last', {}, last)),
      rivalBye(bye),
      note,
      h('div.finale-actions', {},
        again && h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: pick('rematch') } }, 'Revancha'),
        h('button.btn.soft.big', { type: 'button', on: { click: () => showFinalScores(game) } }, icon('scores'), 'Ver puntajes'),
        h('button.btn.big', { type: 'button', class: again ? 'soft' : 'solid', autofocus: !again, on: { click: pick('home') } }, home)));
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

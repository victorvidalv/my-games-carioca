import { h } from './dom.js';
import { getRound } from '../engine/rules.js';
import { soundControls } from './sound-controls.js';
import { icon } from './icons.js';
import { sortCards } from '../engine/cards.js';
import { standings } from '../engine/scoring.js';
import { picture, avatar } from './card-view.js';

function open(cls, title, body, button) {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: cls, 'aria-label': title },
      h('h2', {}, title), h('div.dlg-body', {}, body),
      h('form', { method: 'dialog' }, h('button.btn.solid', { autofocus: true }, button)));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

/** Última ronda, posiciones de todos y la tabla de rondas. La persona es siempre el jugador 0. */
function scoreTable(game, hands = null) {
  const { players, scores, rounds, phase } = game.state;
  const total = game.totals, best = scores.length ? game.winners : [];
  const last = scores.length - 1, closer = scores[last]?.indexOf(0) ?? -1, over = phase === 'gameEnd';
  const tag = best.length > 1 ? (over ? 'Empate' : 'Van empatados') : best[0] === 0 ? (over ? '¡Ganaste!' : 'Vas ganando') : over ? 'Ganó la partida' : 'Va ganando';
  const summary = last >= 0 && h('div.summary', {},
    h('p.last-round', {}, h('span', {}, `Última ronda: ${getRound(rounds[last]).name}`),
      closer < 0 ? h('strong', {}, 'Nadie cerró') : h('strong', {}, icon('crown'), closer ? `${players[closer].name} cerró` : 'Cerraste tú')),
    h('ol.standings', {}, standings(total).map(({ player: i, total: t, place }) => h('li', { class: `${place === 1 ? 'first' : ''} ${over ? 'final' : ''}` },
      h('b.place', {}, `${place}º`),
      avatar(players[i]) ?? h('span.avatar.initial', { 'aria-hidden': 'true' }, players[i].name.trim().charAt(0).toUpperCase()),
      h('div.name', {}, h('strong', {}, players[i].name), place === 1 && h('small', {}, tag)),
      h('div.left-cards', {}, hands?.[i].length ? sortCards(hands[i]).map((c) => picture(c)) : ''),
      h('span.round-points', {}, `+${scores[last][i]}`, h('small', {}, 'esta ronda')),
      h('span.total', {}, String(t), h('small', {}, 'en total'))))));
  return h('div', {}, summary, h('div.scroll', {}, h('table.scores', {},
    h('thead', {}, h('tr', {}, h('th', {}, 'Ronda'), players.map((p) => h('th', {}, avatar(p), p.name)))),
    h('tbody', {}, rounds.map((id, r) => h('tr', { class: r === last ? 'last' : scores[r] ? '' : 'pending' },
      h('th', {}, getRound(id).name, r === last && h('em', {}, 'Última')), players.map((_, p) => h('td', { class: scores[r]?.[p] === 0 ? 'zero' : '' }, scores[r]?.[p] === 0 && icon('crown'), scores[r] ? String(scores[r][p]) : '–'))))),
    h('tfoot', {}, h('tr', {}, h('th', {}, 'Total'), total.map((t, p) => h('td', { class: best.includes(p) ? 'best' : '' }, best.includes(p) && icon('crown'), String(t))))))));
}

export const showScores = (game) => open('dlg-scores', 'Puntajes', [scoreTable(game), h('p.note', {}, 'Gana quien termina con menos puntos.')], 'Volver a la mesa');

export const showFinalScores = (game) => open('dlg-round', 'Puntajes de la partida', scoreTable(game, game.state.hands), 'Volver');

export function showRoundEnd(game) {
  const s = game.state;
  const { winner } = s.result;
  const name = (i) => s.players[i].name;
  const title = winner === null ? 'Se acabaron las cartas' : winner === 0 ? '¡Cerraste la ronda!' : `${name(winner)} cerró la ronda`;
  return open('dlg-round', title, scoreTable(game, s.hands), 'Siguiente ronda');
}

/** Antes de borrar una partida guardada. Devuelve 'resume', 'new' o null si se arrepiente. */
export function askNewGame(game) {
  const { roundIndex, rounds } = game.state;
  const mine = standings(game.totals).find((x) => x.player === 0);
  const progress = game.state.scores.length ? `vas ${mine.place}º con ${mine.total} ${mine.total === 1 ? 'punto' : 'puntos'}` : 'recién empezando';
  return new Promise((resolve) => {
    let choice = null;
    const pick = (what) => () => { choice = what; dlg.close(); };
    const dlg = h('dialog.dlg-ask', { 'aria-label': '¿Borrar la partida guardada?' },
      h('h2', {}, '¿Borrar la partida guardada?'),
      h('p', {}, `Estás en la ronda ${roundIndex + 1} de ${rounds.length}, ${progress}. Si empiezas otra, esta se pierde.`),
      h('div.ask-actions', {},
        h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: pick('resume') } }, 'Seguir la guardada'),
        h('button.btn.danger.big', { type: 'button', on: { click: pick('new') } }, 'Borrar y empezar otra')));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { dlg.remove(); resolve(choice); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

export function showHelp(rules) {
  const li = (...items) => h('ul', {}, items.map((t) => h('li', {}, t)));
  return open('dlg-help', 'Cómo se juega', h('div.help', {},
    h('section', {}, h('h3', {}, 'Tu turno'), li(
      'Saca una carta: arrastra desde el mazo o el pozo hasta tu atril.',
      'Arma las combinaciones que pide la ronda en la zona del centro. Puedes hacerlo incluso cuando no es tu turno.',
      'Cuando estén todas listas, toca Bajarme o arrástralo a la mesa.',
      'Mientras armas, toca el comodín para cambiarlo de lugar, o arrástralo: antes, después o donde falte un número.',
      'Te bajas con las cartas justas: 3 por trío y 4 por escala.',
      'Las que sobren las agregas a cualquier combinación de la mesa, pero recién desde tu turno siguiente.',
      'Para terminar, arrastra una carta al pozo, o tócala y elige Botar.',
      'También puedes tocar una o varias cartas y luego tocar el destino.')),
    h('section', {}, h('h3', {}, 'Combinaciones'), li(
      'Trío: 3 cartas del mismo número. En la mesa puede crecer.',
      `Escala: 4 cartas seguidas de la misma pinta. En la mesa puede crecer. ${rules.wrapRuns ? 'Puede dar la vuelta: Q‑K‑A‑2.' : 'El as va antes del 2 o después del rey.'}`,
      'Un comodín como máximo por trío o escala.',
      'Escala sucia: del as al rey, de cualquier pinta, con un comodín como máximo.',
      'Escala color: del as al rey, todas rojas o todas negras.',
      `Escala real: del as al rey de la misma pinta, ${rules.fullJokers.real ? 'con comodines permitidos' : 'sin comodines'}.`)),
    h('section', {}, h('h3', {}, 'Puntaje'), li(
      'Quien se queda sin cartas cierra la ronda con 0. Los demás suman lo que les quedó en la mano.',
      '2 al 10: su número. J, Q y K: 10. As: 20. Comodín: 30.',
      'Gana quien termina con menos puntos.',
      `Si el mazo se agota ${rules.maxReshuffles + 1} veces, la ronda se cierra y todos suman.`))), 'Entendido');
}

/** Hoja lateral con las opciones de la partida. */
export function showMenu(game, settings, { onChange, onExit }) {
  const dlg = h('dialog.sheet', { 'aria-label': 'Menú' });
  const close = () => dlg.close();
  const row = (ic, label, fn) => h('button.row', { type: 'button', on: { click: fn } }, icon(ic), h('span', {}, label));
  const toggle = (ic, label, key) => h('label.row', {}, icon(ic), h('span', {}, label),
    h('input.switch', { type: 'checkbox', role: 'switch', checked: settings[key], on: { change: (e) => { settings[key] = e.target.checked; onChange(settings); } } }));
  const fullscreen = () => { close(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); };
  dlg.append(
    h('div.sheet-head', {}, h('h2', {}, 'Menú'), h('button.btn.round-btn', { type: 'button', 'aria-label': 'Cerrar', on: { click: close } }, icon('close'))),
    row('scores', 'Puntajes', () => { close(); showScores(game); }),
    row('help', 'Cómo se juega', () => { close(); showHelp(game.state.rules); }),
    toggle('fast', 'Rivales rápidos', 'fast'),
    toggle('talk', 'Frases de los rivales', 'talk'),
    document.fullscreenEnabled ? row('full', 'Pantalla completa', fullscreen) : '',
    soundControls(settings, onChange),
    row('home', 'Guardar y salir', () => { close(); onExit(); }));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

/** Hoja de sonido para la pantalla de inicio. */
export function showSound(settings, onChange) {
  const dlg = h('dialog.sheet', { 'aria-label': 'Música y sonido' },
    h('div.sheet-head', {}, h('h2', {}, 'Sonido'), h('button.btn.round-btn', { type: 'button', 'aria-label': 'Cerrar', on: { click: () => dlg.close() } }, icon('close'))),
    soundControls(settings, onChange));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

// Las ventanas de la mesa: cómo salió, qué hacer si se acabó lo que había y las opciones a media partida.
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { confetti, wonStars } from '../../../ui/finale.js';
import { dateOf } from '../daily.js';
import { dareText } from '../dares.js';
import { LEVELS, MODES } from '../levels.js';
import { clock, moves } from '../words.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const nameOf = (game) => (game.day ? `Solitario del día, ${dateOf(game.day)}` : `${MODES[game.mode].name}, ${LEVELS[game.level].name}`);

/** Una pregunta con botones: [{ id, label, mark, cls }]. Devuelve el que se tocó, o back si se cierra. */
function ask(cls, title, body, buttons, back) {
  return new Promise((resolve) => {
    let picked = back;
    const dlg = h(`dialog.dlg-options.${cls}`, { 'aria-label': title }, h('h2', {}, title), body,
      h('div.soli-choices', {}, buttons.map(({ id, label, mark, cls: look = 'soft' }, i) => h(`button.btn.${look}.big`, { type: 'button', autofocus: i === 0, on: { click: () => { picked = id; dlg.close(); } } }, mark && icon(mark), label))));
    if (!back) dlg.addEventListener('cancel', (e) => e.preventDefault()); // se sale eligiendo, no por accidente
    dlg.addEventListener('close', () => { dlg.remove(); resolve(picked); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

const TITLES = ['¡Solitario resuelto!', '¡Lo sacaste!', '¡Las cuatro casas!', '¡Muy bien jugado!'];
/** how: { record: { time, moves }, best, gains: los logros que avanzaron, run: si era el del día, cuántos días seguidos van, tessa: lo que dice ella, ya dibujado, o null }. Devuelve 'other' o 'home'. */
export async function showWon(game, { record, best, gains, run, tessa }) {
  const fact = (mark, value, name, beat, old) => h('li', { class: beat ? 'beat' : '' }, icon(mark), h('b', {}, value), h('small', {}, beat ? '¡Récord!' : old ? `${name} · récord ${old}` : name));
  const done = gains.filter((x) => x.done), dare = game.dareState;
  const body = [
    h('p', {}, nameOf(game)),
    h('ul.soli-facts', {}, fact('clock', clock(game.time), 'Tiempo', record.time, best && clock(best.time)), fact('steps', String(game.made), 'Movimientos', record.moves, best?.moves)),
    h('p.soli-dare', { class: dare ? 'met' : '' }, icon(dare ? 'check' : 'flag'), h('span', {}, h('b', {}, dare ? 'Reto cumplido: ' : 'El reto era: '), dareText(game.dare))),
    run > 0 && h('p.soli-run', {}, icon('flame'), h('span', {}, h('b', {}, run > 1 ? `¡${run} días seguidos!` : 'Resuelto.'), ' Mañana hay otro.')),
    done.length ? wonStars(done) : gains.length > 0 && h('p.soli-near', {}, `Avanzaste en ${gains.length > 1 ? `${gains.length} logros` : `el logro «${gains[0].name}»`}`),
    tessa,
  ];
  const shown = ask('soli-won', TITLES[game.seed % TITLES.length], body, game.day ? [{ id: 'home', label: 'Listo', cls: 'solid' }] : [{ id: 'other', label: 'Otro solitario', cls: 'solid' }, { id: 'home', label: 'Inicio', mark: 'home' }]);
  if (!calm.matches) document.querySelector('.soli-won')?.prepend(confetti(40));
  return shown;
}

/** Se acabaron los movimientos o el tiempo. Devuelve 'free', 'again', 'other' o 'home'. */
export const showOut = (game) => ask('soli-out', game.mode === 'reloj' ? 'Se acabó el tiempo' : 'Se acabaron los movimientos',
  h('p', {}, `Alcanzaste a subir ${game.state.homes.reduce((a, b) => a + b, 0)} de 52 cartas. Puedes terminarlo sin límite: cuenta como Clásico.`),
  [{ id: 'free', label: 'Seguir sin límite', cls: 'solid' }, { id: 'again', label: 'Repetir este reparto', mark: 'again' }, { id: 'other', label: 'Otro solitario', mark: 'cards' }, { id: 'home', label: 'Inicio', mark: 'home' }]);

/** A media partida. Devuelve 'stay', 'again' o 'other'. */
export const showOptions = (game) => ask('soli-more', 'Ayuda y opciones', [
  h('p', {}, `${nameOf(game)}. Llevas ${moves(game.made)}.`),
  h('ul.soli-how', {}, ['Toca una carta y se mueve sola; tócala de nuevo para probar otro lugar. También puedes arrastrarla.', 'En las columnas se baja de rey a as, alternando rojo y negro. Una columna vacía sólo recibe un rey.', 'Cada pinta sube a su casa, del as al rey. Con las cuatro completas, ganas.'].map((x) => h('li', {}, x)))],
[{ id: 'stay', label: 'Seguir jugando', cls: 'solid' }, { id: 'again', label: 'Empezar este de nuevo', mark: 'again' }, ...(game.day ? [] : [{ id: 'other', label: 'Nuevo solitario', mark: 'cards' }])], 'stay');

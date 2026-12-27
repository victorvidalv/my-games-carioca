// El solitario del día, en el inicio: jugarlo, seguirlo o ver que ya está, y cuántos días seguidos van.
// Si se faltó un día no se reclama nada: se muestra la mejor racha, que nunca baja.
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { dateOf } from '../daily.js';
import { LEVELS } from '../levels.js';
import { moves } from '../words.js';

const inRow = (n) => `${n} ${n === 1 ? 'día' : 'días seguidos'}`;
function lineOf({ done, run, best, game, late }) {
  if (late) return 'Quedó a medias ayer';
  if (done) return run > 1 ? `${inRow(run)}. Mañana hay otro` : 'Mañana hay otro';
  if (game?.started) return `Llevas ${moves(game.made)}`;
  if (run) return run > 1 ? `Llevas ${inRow(run)}` : 'Ayer lo resolviste';
  return best > 1 ? `Tu mejor racha: ${best} días` : 'El mismo reparto para todos';
}

/** daily(): cómo va (index.js). play(late): jugar el de hoy, o terminar el de ayer. */
export function dailyCard(daily, play) {
  const el = h('div.soli-day', { role: 'group', 'aria-label': 'Solitario del día' });
  let shown;
  const paint = () => {
    const now = daily(), { day, level, done, run, game, late } = now, date = dateOf(late ? day - 1 : day, 'week');
    shown = day;
    el.classList.toggle('done', done);
    const button = (label, run_, look) => h(`button.btn.${look}`, { type: 'button', on: { click: () => play(run_) } }, label);
    el.replaceChildren(
      h('span.soli-day-mark', { 'aria-hidden': 'true' }, icon(done ? 'check' : 'calendar')),
      h('div', {}, h('strong', {}, done ? 'Resuelto el de hoy' : 'Solitario del día'), h('small', {}, `${date[0].toUpperCase()}${date.slice(1)}${done ? '' : `, ${LEVELS[late?.level ?? level].name}`}`), h('small.soli-day-run', {}, run > 1 && !late && !game?.started && icon('flame'), lineOf(now))),
      ...(done ? [] : late ? [h('div.soli-day-two', {}, button('Terminarlo', true, 'solid'), button('El de hoy', false, 'soft'))] : [button(game?.started ? 'Seguir' : 'Jugar', false, 'solid')]));
  };
  paint();
  // Se quedó abierto de un día para otro
  const wake = () => { if (!el.isConnected) return document.removeEventListener('visibilitychange', wake); if (!document.hidden && daily().day !== shown) paint(); };
  document.addEventListener('visibilitychange', wake);
  return el;
}

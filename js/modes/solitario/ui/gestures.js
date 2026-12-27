// El dedo, el lápiz o el mouse sobre la mesa: distingue tocar de arrastrar. No sabe de reglas.
const THRESHOLD = 7; // px: menos que esto es un toque, aunque el dedo tiemble
const TWICE_MS = 330, TWICE_PX = 34; // el segundo toque de un doble toque

/**
 * hooks:
 *   grab(el)      → lo que se tomaría desde esa carta, o null si no se puede arrastrar
 *   move(item, dx, dy, point), drop(item, dx, dy), back(item)
 *   tap(el)       → si hizo algo que no conviene repetir con un doble toque
 */
export function watchGestures(board, hooks) {
  let press = null, last = null;
  const finish = (e, act) => {
    if (!press || e.pointerId !== press.id) return;
    const { item, el, x, y } = press, dragged = press.dragged;
    press = null;
    if (dragged) return act === 'drop' ? hooks.drop(item, e.clientX - x, e.clientY - y) : hooks.back(item);
    if (act !== 'drop') return;
    // Quien toca dos veces espera lo mismo que con una: la segunda no mueve otra carta que haya quedado debajo.
    const again = last && e.timeStamp - last.at < TWICE_MS && Math.hypot(x - last.x, y - last.y) < TWICE_PX;
    last = null;
    if (!again && hooks.tap(el)) last = { at: e.timeStamp, x, y };
  };
  const down = (e) => {
    if (press || !e.isPrimary || e.button) return;
    const el = e.target.closest('[data-card], [data-slot]');
    if (!el) return;
    press = { id: e.pointerId, el, x: e.clientX, y: e.clientY, item: null, dragged: false };
    try { board.setPointerCapture(e.pointerId); } catch { /* el dedo ya se fue */ }
  };
  const move = (e) => {
    if (!press || e.pointerId !== press.id) return;
    const dx = e.clientX - press.x, dy = e.clientY - press.y;
    if (!press.dragged) {
      if (Math.hypot(dx, dy) < THRESHOLD || press.item === false) return;
      press.item = hooks.grab(press.el) ?? false;
      if (!press.item) return;
      press.dragged = true;
    }
    hooks.move(press.item, dx, dy);
  };
  board.addEventListener('pointerdown', down);
  board.addEventListener('pointermove', move);
  board.addEventListener('pointerup', (e) => finish(e, 'drop'));
  board.addEventListener('pointercancel', (e) => finish(e, 'back'));
  board.addEventListener('lostpointercapture', (e) => finish(e, 'back'));
  board.addEventListener('contextmenu', (e) => e.preventDefault());
  /** Suelta lo que se esté arrastrando: la mesa va a cambiar por otra razón. */
  return () => { if (press?.dragged) hooks.back(press.item); press = null; };
}

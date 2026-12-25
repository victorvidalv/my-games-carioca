// Arrastrar y soltar con Pointer Events (dedo, lápiz y mouse).
// No sabe de cartas: los orígenes llevan [data-drag] y los destinos [data-drop].
const THRESHOLD = 5;
const MAGNET = 18; // px alrededor de cada destino donde todavía cuenta
const COVER = .25; // cuánto de la carta tiene que estar sobre el destino, con ese margen
const buzz = (ms) => navigator.vibrate?.(ms);

/**
 * hooks:
 *  lift(el)                → { ghost, elements, ...datos } o null si no se puede arrastrar
 *  accepts(item, zone)     → bool, para iluminar destinos
 *  drop(item, zone, info)  info = { index, side, rects }  (debe repintar)
 *  enter(zone)             → la carta entró a un destino
 *  cancel()                → se soltó fuera; repintar
 */
export function createDnd(hooks) {
  let press = null, drag = null, swallow = false;

  const zoneAt = (x, y) => {
    for (const el of document.elementsFromPoint(x, y)) {
      const zone = el.closest('[data-drop]');
      if (zone && drag.zones.has(zone)) return zone;
    }
    return nearest(x, y);
  };

  /** Con el dedo fuera de todo destino manda lo que se ve: el que la carta cubre más. Tener el dedo casi encima también suma. */
  function nearest(x, y) {
    let best = null, most = COVER;
    const cards = [...drag.item.ghost.children].map((el) => el.getBoundingClientRect());
    const left = Math.min(...cards.map((r) => r.left)), right = Math.max(...cards.map((r) => r.right));
    const top = Math.min(...cards.map((r) => r.top)), bottom = Math.max(...cards.map((r) => r.bottom));
    for (const [zone, r] of drag.boxes) {
      const w = Math.min(right, r.right + MAGNET) - Math.max(left, r.left - MAGNET), t = Math.min(bottom, r.bottom + MAGNET) - Math.max(top, r.top - MAGNET);
      if (w <= 0 || t <= 0) continue;
      const close = x > r.left - MAGNET && x < r.right + MAGNET && y > r.top - MAGNET && y < r.bottom + MAGNET;
      const share = w * t / ((right - left) * (bottom - top)) + (close ? COVER : 0);
      if (share > most) { most = share; best = zone; }
    }
    return best;
  }

  function begin(e) {
    const item = hooks.lift(press.el);
    if (!item) { press = null; return; }
    const origin = press.el.getBoundingClientRect();
    drag = { item, origin, zones: new Set(), zone: null, index: null, lastX: e.clientX, tilt: 0 };
    for (const z of document.querySelectorAll('[data-drop]'))
      if (hooks.accepts(item, z)) { drag.zones.add(z); z.classList.add('can-drop'); }
    drag.boxes = [...drag.zones].map((z) => [z, z.getBoundingClientRect()]);
    item.elements.forEach((el) => el.classList.add('lifted'));
    // Posiciones fijas al partir: así el hueco que se abre no hace saltar el cálculo.
    drag.slots = [...document.querySelectorAll('[data-sortable] > [data-item]:not(.lifted)')].map((el) => {
      const box = el.getBoundingClientRect(), card = el.firstElementChild.getBoundingClientRect();
      return { el, mid: box.left + box.width / 2, top: box.top, bottom: box.top + card.height };
    });
    item.ghost.classList.add('ghost');
    if (e.pointerType !== 'mouse') item.ghost.classList.add('by-touch');
    document.body.append(item.ghost);
    // Una sola carta queda tomada desde el punto exacto que tocaste.
    if (item.ghost.childElementCount === 1) {
      const k = item.ghost.firstElementChild.offsetWidth / origin.width;
      item.ghost.style.setProperty('--gx', `${(origin.left + origin.width / 2 - press.x) * k}px`);
      item.ghost.style.setProperty('--gy', `${(origin.top + origin.height / 2 - press.y) * k}px`);
    }
    document.body.classList.add('dragging');
    buzz(8);
    move(e);
  }

  function move(e) {
    const { ghost } = drag.item;
    ghost.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    // La carta se inclina con la velocidad, como si pesara.
    drag.tilt = drag.tilt * .8 + Math.max(-14, Math.min(14, (e.clientX - drag.lastX) * .9)) * .2;
    drag.lastX = e.clientX;
    ghost.style.setProperty('--tilt', `${drag.tilt.toFixed(1)}deg`);

    const zone = zoneAt(e.clientX, e.clientY);
    if (zone !== drag.zone) {
      drag.zone?.classList.remove('over');
      zone?.classList.add('over');
      if (zone) { buzz(4); hooks.enter?.(zone); }
      drag.zone = zone;
    }
    const sortable = zone?.querySelector('[data-sortable]');
    let gap = null;
    drag.index = null;
    if (sortable) {
      const row = drag.slots.filter((s) => s.el.parentElement === sortable);
      const y = Math.min(Math.max(e.clientY, row[0]?.top ?? 0), (row.at(-1)?.bottom ?? 0) - 1); // por encima o por debajo de las filas cuenta la más cercana
      const i = row.findIndex((s) => (y < s.bottom && e.clientX < s.mid) || y < s.top);
      drag.index = i < 0 ? row.length : i;
      gap = row[i]?.el ?? null;
    }
    drag.slots.forEach((s) => s.el.classList.toggle('gap', s.el === gap));
  }

  async function end(commit, e) {
    if (!drag) { press = null; return; }
    const { item, zone, zones, index, origin } = drag;
    const { ghost } = item;
    zones.forEach((z) => z.classList.remove('can-drop', 'over'));
    document.body.classList.remove('dragging');
    drag = null;
    press = null;
    swallow = true;
    setTimeout(() => { swallow = false; }, 0);
    if (commit && zone) {
      const rects = [...ghost.children].map((c) => c.getBoundingClientRect());
      const box = zone.getBoundingClientRect();
      ghost.remove();
      buzz(12);
      hooks.drop(item, zone, { index, side: e.clientX < box.left + box.width / 2 ? 'start' : 'end', rects });
    } else {
      ghost.classList.add('returning');
      const gx = getComputedStyle(ghost).getPropertyValue('--gx') || '0px', gy = getComputedStyle(ghost).getPropertyValue('--gy') || '0px';
      ghost.style.transform = `translate3d(calc(${origin.left + origin.width / 2}px - ${gx}), calc(${origin.top + origin.height / 2}px - ${gy}), 0)`;
      await new Promise((r) => setTimeout(r, 190));
      ghost.remove();
      item.elements.forEach((el) => el.classList.remove('lifted'));
      document.querySelectorAll('.gap').forEach((el) => el.classList.remove('gap'));
      if (!drag) hooks.cancel();
    }
  }

  document.addEventListener('pointerdown', (e) => {
    if (press || drag || e.button !== 0) return;
    const el = e.target.closest('[data-drag]');
    if (el) press = { el, id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  document.addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.id) return;
    if (drag) move(e);
    else if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > THRESHOLD) begin(e);
  });
  document.addEventListener('pointerup', (e) => { if (press?.id === e.pointerId) end(true, e); });
  document.addEventListener('pointercancel', (e) => { if (press?.id === e.pointerId) end(false, e); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drag) end(false, e); });
  document.addEventListener('dragstart', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-drag]')) e.preventDefault(); });
  // Un arrastre no debe contar además como clic.
  document.addEventListener('click', (e) => { if (swallow) { e.stopPropagation(); e.preventDefault(); } }, true);

  return { get active() { return !!drag || !!press; }, get dragging() { return !!drag; } };
}

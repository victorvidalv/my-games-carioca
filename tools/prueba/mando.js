// Un control dibujado, para ver en la copia de prueba cómo se juega con uno sin tener que conectarlo: se toca en pantalla, o con el teclado. El juego lo recibe como si fuera de verdad (tests/mando.js).
// Con uno de verdad conectado, el dibujo no hace falta y se va.
{
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'A', ' ': 'A', Escape: 'B', Backspace: 'B', a: 'A', b: 'B', x: 'X', y: 'Y', q: 'LB', e: 'RB', 1: 'LT', 3: 'RT', m: 'Menu' };
  const HINT = { A: 'Enter', B: 'Esc', LB: 'Q', RB: 'E', LT: '1', RT: '3', Menu: 'M' };
  const PARTS = [[['LB'], ['LT']], [['left', '◀'], ['up', '▲'], ['down', '▼'], ['right', '▶']], [['Menu', '☰']], [['X'], ['Y'], ['A'], ['B']], [['RB'], ['RT']]];
  const real = Navigator.prototype.getGamepads, fake = navigator.getGamepads;
  const plugged = () => [...(real?.call(navigator) ?? [])].filter((p) => p?.connected);
  navigator.getGamepads = () => (plugged().length ? real.call(navigator) : fake());

  const box = Object.assign(document.createElement('div'), { id: 'mando', popover: 'manual' }), keys = {};
  for (const part of PARTS) {
    const group = document.createElement('div');
    for (const [name, text = name] of part) { const key = Object.assign(document.createElement('b'), { textContent: text }); key.dataset.boton = name; if (HINT[name]) key.dataset.tecla = HINT[name]; keys[name] = key; group.append(key); }
    box.append(group);
  }
  const set = (name, on) => { MANDO.set(name, on); keys[name].classList.toggle('abajo', on); };

  const typing = (e) => e.target.matches?.('input, textarea') && e.target.closest('#reloj');
  const byKey = (on) => (e) => {
    const name = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!name || !box.isConnected || typing(e) || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); e.stopPropagation();
    if (!e.repeat) set(name, on);
  };
  // Una ventana abierta no deja tocar lo que está fuera de ella: por eso se mira dónde cayó el dedo, y el juego no se entera de ese toque.
  const held = new Map();
  const under = (e) => Object.entries(keys).find(([, el]) => { const r = el.getBoundingClientRect(); return e.clientX >= r.left - 4 && e.clientX <= r.right + 4 && e.clientY >= r.top - 4 && e.clientY <= r.bottom + 4; })?.[0];
  const over = ({ clientX: x, clientY: y }) => { const r = box.getBoundingClientRect(); return box.isConnected && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
  const mine = (e) => e.isTrusted && (over(e) || held.has(e.pointerId));
  const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };

  function start() {
    if (box.isConnected) return;
    document.body.append(box);
    document.body.classList.add('con-mando');
    box.showPopover();
    for (const [type, on] of [['keydown', true], ['keyup', false]]) addEventListener(type, byKey(on), true);
    addEventListener('pointerdown', (e) => { if (!mine(e)) return; stop(e); const name = box.matches('.guardado') ? 'A' : under(e); if (name) { held.set(e.pointerId, name); set(name, true); } }, true);
    for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => { if (!mine(e)) return; stop(e); const name = held.get(e.pointerId); if (name) setTimeout(() => { set(name, false); held.delete(e.pointerId); }, 60); }, true);
    for (const type of ['pointermove', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend']) addEventListener(type, (e) => { if (e.isTrusted && over(e.changedTouches?.[0] ?? e)) stop(e); }, { capture: true, passive: false });
    // La ventana que se abre queda encima: el control vuelve a subir
    let top = null;
    setInterval(() => {
      if (plugged().length) { box.remove(); document.body.classList.remove('con-mando'); return; }
      const now = [...document.querySelectorAll('dialog[open]')].at(-1) ?? null, bar = document.querySelector('.franja');
      box.classList.toggle('guardado', !document.body.classList.contains('con-control')); // se usó el dedo o el mouse: queda una lengüeta para volver
      if (box.isConnected && (now !== top || bar !== start.bar)) { top = now; start.bar = bar; box.hidePopover(); box.showPopover(); }
    }, 150);
    if (!plugged().length) MANDO.connect();
  }
  PRUEBA.pad = start;
}

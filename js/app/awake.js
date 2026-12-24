// Mantiene la pantalla encendida durante la partida. Si nadie toca en un buen rato, la suelta:
// un iPad olvidado sobre la mesa no debería quedarse sin batería.
const IDLE_MS = 10 * 60 * 1000;
let playing = false, lock = null, asking = false, timer = null;

async function hold() {
  if (!playing || lock || asking || document.hidden || !navigator.wakeLock) return;
  asking = true;
  try {
    const got = await navigator.wakeLock.request('screen');
    if (!playing) got.release().catch(() => {});
    else {
      lock = got;
      got.addEventListener('release', () => { if (lock === got) lock = null; });
    }
  } catch { /* sin permiso o batería baja: se reintenta con el próximo toque */ }
  asking = false;
}

function letGo() {
  lock?.release().catch(() => {});
  lock = null;
}

function touched() {
  if (!playing) return;
  clearTimeout(timer);
  timer = setTimeout(letGo, IDLE_MS);
  hold();
}

export function stayAwake(on) {
  playing = on;
  clearTimeout(timer);
  on ? touched() : letGo();
}

if (typeof document !== 'undefined') {
  for (const ev of ['pointerdown', 'pointerup', 'keydown']) document.addEventListener(ev, touched, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) touched(); }); // al salir, el sistema la suelta solo
}

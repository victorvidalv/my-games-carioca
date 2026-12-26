// Sin conexión y actualizaciones. El service worker guarda el juego completo; aquí se
// busca una versión nueva y se cambia a ella sólo cuando no hay una partida en pantalla.
import { RELEASE } from './release.js';

const EVERY = 30 * 60 * 1000;
const AGAIN = [5, 15, 30, 60]; // segundos de espera cada vez que una descarga se corta
const NOTE = 'carioca.actualizado';

export function watchUpdates({ canReload, say }) {
  const idle = { apply() {}, retry() {} };
  if (!('serviceWorker' in navigator)) return idle;
  const sw = navigator.serviceWorker;
  let reg = null, changed = false, told = false, cuts = 0, soon = null;
  let installed = !!sw.controller; // la primera instalación no es una actualización

  /** Pasa a la versión nueva si hay una lista y nadie está jugando. */
  const apply = () => {
    if (!canReload()) {
      if (!told && (changed || reg?.waiting)) { told = true; say('Hay una versión nueva. Se instala al volver al inicio.'); }
      return;
    }
    if (changed) { sessionStorage.setItem(NOTE, '1'); location.reload(); }
    else if (installed) reg?.waiting?.postMessage('activar');
  };
  // Una descarga que se corta se retoma sola: pronto al principio, y después cada minuto.
  const later = () => { clearTimeout(soon); soon = setTimeout(check, AGAIN[Math.min(cuts++, AGAIN.length - 1)] * 1000); };
  const follow = (worker) => worker?.addEventListener('statechange', () => {
    if (worker.state === 'installed') { cuts = 0; apply(); }
    if (worker.state === 'redundant' && worker !== reg.active && !reg.waiting) later();
  });
  const register = () => sw.register('sw.js', { updateViaCache: 'none' }).then((r) => {
    if (r !== reg) {
      reg = r;
      follow(reg.installing);
      reg.addEventListener('updatefound', () => follow(reg.installing));
    }
    apply();
    (reg.installing ?? reg.waiting ?? reg.active)?.postMessage('avance'); // contesta offline.js
  }).catch(later);
  // Si la primera descarga se corta, el navegador olvida el registro: hay que hacerlo de nuevo. Sin conexión, se intenta más tarde.
  const check = () => (reg?.active || reg?.waiting || reg?.installing ? reg.update().catch(() => {}) : register());
  /** La persona pide seguir ahora: sin esperar el turno, y si falta algo de la versión en uso, también. */
  const retry = () => { cuts = 0; clearTimeout(soon); reg?.active?.postMessage('avance'); return check(); };

  if (sessionStorage.getItem(NOTE)) { sessionStorage.removeItem(NOTE); say(`Juego actualizado a la versión ${RELEASE}`); }

  sw.addEventListener('controllerchange', () => {
    if (!installed) { installed = true; return; } // el inicio dice cuándo está todo guardado (offline.js)
    changed = true;
    apply();
  });
  register().then(check);

  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  addEventListener('online', check);
  setInterval(check, EVERY);
  return { apply, retry };
}

// Sin conexión y actualizaciones. El service worker guarda el juego completo; aquí se
// busca una versión nueva y se cambia a ella sólo cuando no hay una partida en pantalla.
import { RELEASE } from './release.js';

const EVERY = 30 * 60 * 1000;
const AGAIN = 60 * 1000; // si la primera descarga se cortó
const NOTE = 'carioca.actualizado';

export function watchUpdates({ canReload, say }) {
  const idle = { apply() {} };
  if (!('serviceWorker' in navigator)) return idle;
  const sw = navigator.serviceWorker;
  let reg = null, changed = false, told = false;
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
  const follow = (worker) => worker?.addEventListener('statechange', () => { if (worker.state === 'installed') apply(); });
  const register = () => sw.register('sw.js', { updateViaCache: 'none' }).then((r) => {
    if (r === reg) return;
    reg = r;
    follow(reg.installing);
    reg.addEventListener('updatefound', () => follow(reg.installing));
    apply();
  }).catch(() => {});
  // Si la primera descarga se corta, el navegador olvida el registro: hay que hacerlo de nuevo. Sin conexión, se intenta más tarde.
  const check = () => (reg?.active || reg?.waiting || reg?.installing ? reg.update().catch(() => {}) : register());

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
  const first = setInterval(() => { if (reg?.active) clearInterval(first); else check(); }, AGAIN);
  return { apply };
}

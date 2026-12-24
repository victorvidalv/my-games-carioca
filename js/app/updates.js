// Sin conexión y actualizaciones. El service worker guarda el juego completo; aquí se
// busca una versión nueva y se cambia a ella sólo cuando no hay una partida en pantalla.
import { RELEASE } from './release.js';

const EVERY = 30 * 60 * 1000;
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
  const check = () => reg?.update().catch(() => {}); // sin conexión: se intenta más tarde

  if (sessionStorage.getItem(NOTE)) { sessionStorage.removeItem(NOTE); say(`Juego actualizado a la versión ${RELEASE}`); }

  sw.addEventListener('controllerchange', () => {
    if (!installed) { installed = true; say('Listo para jugar sin conexión'); return; }
    changed = true;
    apply();
  });
  sw.register('sw.js', { updateViaCache: 'none' }).then((r) => {
    reg = r;
    const follow = (worker) => worker?.addEventListener('statechange', () => { if (worker.state === 'installed') apply(); });
    follow(reg.installing);
    reg.addEventListener('updatefound', () => follow(reg.installing));
    apply();
    check();
  }).catch(() => {});

  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  addEventListener('online', check);
  setInterval(check, EVERY);
  return { apply };
}

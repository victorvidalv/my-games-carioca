// Sin conexión y actualizaciones. El service worker (sw.js) guarda el juego completo; aquí se busca una versión
// nueva, se le pide que la baje, y se cambia a ella sólo cuando está completa y no hay una partida en pantalla.
import { RELEASE } from './release.js';

const EVERY = 30 * 60 * 1000;
const AGAIN = [5, 15, 30, 60]; // segundos de espera cada vez que algo se corta
const DEAF = 20 * 1000;        // si el service worker no contesta en este tiempo, se busca sin él
const SETTLE = 4000;
const NOTE = 'carioca.actualizado';

/** Espera a que la versión nueva termine de tomar el mando: antes, Safari puede entregar archivos de las dos mezclados. */
const settled = (worker) => new Promise((ok) => {
  if (!worker || worker.state === 'activated') { ok(); return; }
  worker.addEventListener('statechange', () => { if (worker.state === 'activated') ok(); });
  setTimeout(ok, SETTLE);
});

export function watchUpdates({ canReload, say }) {
  const idle = { apply() {}, retry() {} };
  if (!('serviceWorker' in navigator)) return idle;
  const sw = navigator.serviceWorker;
  let reg = null, changed = false, told = false, cuts = 0, soon = null, deaf = null;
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
  // Lo que se corta se retoma solo: pronto al principio, y después cada minuto.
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
  }).catch(later);
  const update = () => { clearTimeout(deaf); return reg?.update().catch(() => {}); };
  // Con una versión en uso, ella baja la nueva primero (contesta con `busca`) y recién entonces se instala.
  const check = () => {
    if (!reg?.active) return register();
    reg.active.postMessage('buscar');
    clearTimeout(deaf);
    deaf = setTimeout(update, DEAF);
  };
  sw.addEventListener('message', ({ data }) => {
    if (data?.avance) { clearTimeout(deaf); if (data.avance.trouble) later(); }
    if (data?.busca === 'lista') update();
    if (data?.busca === 'falla') clearTimeout(deaf); // sin red, o avance ya dijo por qué
  });
  /** La persona pide seguir ahora, sin esperar el turno. */
  const retry = () => { cuts = 0; clearTimeout(soon); check(); };

  if (sessionStorage.getItem(NOTE)) { sessionStorage.removeItem(NOTE); say(`Juego actualizado a la versión ${RELEASE}`); }

  sw.addEventListener('controllerchange', () => {
    if (!installed) { installed = true; return; } // el inicio dice cuándo está todo guardado (offline.js)
    settled(sw.controller).then(() => { changed = true; apply(); });
  });
  register().then(check);

  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  addEventListener('online', check);
  setInterval(check, EVERY);
  return { apply, retry };
}

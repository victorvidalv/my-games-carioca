// Lo propio del navegador de la consola Xbox. Edge parte con el control moviendo un puntero, y así la página no lo recibe: hay que pasarlo a los controles de juego, manteniendo apretado Menú.
export const onXbox = /\bXbox\b/i.test(navigator.userAgent);
export const SWITCH = 'Para jugar con el control: mantén apretado ☰ y elige «Usar controles de juego»';

/** El Edge antiguo tenía una forma de pedirlo desde la página; donde no exista, esto no hace nada. */
export function askForPad() { if (onXbox) try { navigator.gamepadInputEmulation = 'gamepad'; } catch { /* se cambia a mano */ } }

/** En la consola, B también es «página anterior»: se deja una vuelta de más para no salir del juego sin querer. */
export function stayHere() {
  if (!onXbox || stayHere.done) return;
  stayHere.done = true;
  history.pushState(null, '');
  addEventListener('popstate', () => history.pushState(null, ''));
}

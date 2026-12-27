// El reloj de lo que se juega: corre mientras hay una mesa abierta y en pantalla, y alguien ahí.
// Con la app escondida o el iPad bloqueado se detiene. Si nadie toca la pantalla, también: un equipo olvidado sobre la mesa no está jugando.
const QUIET = 5 * 60 * 1000; // lo más que se cuenta sin que nadie toque: da para esperar el turno de los demás

export class Stopwatch {
  #now; #on = false; #shown = true; #from = 0; #touched = 0; #sum = 0;

  /** now(): ms que sólo avanzan. No es la hora, que la persona puede cambiar. */
  constructor(now = () => performance.now()) { this.#now = now; }

  /** Suma lo que pasó desde la última vez, si el reloj corría. */
  #count() {
    const now = this.#now();
    if (this.#on && this.#shown) this.#sum += Math.max(0, Math.min(now, this.#touched + QUIET) - this.#from);
    this.#from = now;
  }
  start() { if (!this.#on) { this.#count(); this.#on = true; this.#touched = this.#from; } }
  stop() { this.#count(); this.#on = false; }
  /** La persona tocó algo. */
  touch() { this.#count(); this.#touched = this.#from; }
  /** La pantalla del juego se ve, o dejó de verse. */
  show(shown) { this.touch(); this.#shown = shown; }
  /** Lo que se ha juntado desde la última vez que se pidió, en ms enteros. */
  take() {
    this.#count();
    const time = Math.floor(this.#sum);
    this.#sum -= time;
    return time;
  }

  /** Se entera solo de los toques y de si se ve. hidden(): se acaba de esconder, y puede que no vuelva. */
  follow(hidden) {
    for (const type of ['pointerdown', 'pointerup', 'keydown']) document.addEventListener(type, () => this.touch(), { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { this.show(!document.hidden); if (document.hidden) hidden(); });
    addEventListener('pagehide', hidden);
  }
}

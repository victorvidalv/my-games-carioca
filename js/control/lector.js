// Lee los controles conectados y dice qué se acaba de apretar. No sabe de pantallas ni del juego: se prueba solo.
/** Los botones del control de Xbox, en el orden que da el navegador (mapa «standard» de la Gamepad API). */
const BUTTONS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', 'up', 'down', 'left', 'right'];
const WAYS = ['up', 'down', 'left', 'right'];
const PUSH = .55, REST = .35; // la palanca: desde dónde cuenta y hasta dónde tiene que volver
const FIRST_MS = 340, NEXT_MS = 115; // con la cruceta apretada, cuánto espera para repetir y cada cuánto sigue
const HOLD_MS = 500; // Menú apretado más que esto es para el navegador de la Xbox, no para el juego

export class Reader {
  #held = null; #way = null; #since = 0; #next = 0; #menu = 0;

  /** Olvida lo que estaba apretado: lo que siga abajo no cuenta hasta soltarlo. */
  forget() { this.#held = null; this.#way = null; }

  /** pads: lo que da navigator.getGamepads(). Devuelve { pressed: lo recién apretado, scroll: palanca derecha (-1 a 1), stick: si la izquierda está movida }. */
  read(pads, now) {
    const down = new Set(), list = [...pads].filter((p) => p?.connected);
    let x = 0, y = 0, scroll = 0;
    for (const pad of list) {
      pad.buttons.forEach((b, i) => { if (BUTTONS[i] && (b.pressed || b.value > .5)) down.add(BUTTONS[i]); });
      const [ax = 0, ay = 0, , ry = 0] = pad.axes;
      if (Math.hypot(ax, ay) > Math.hypot(x, y)) [x, y] = [ax, ay];
      if (Math.abs(ry) > Math.abs(scroll)) scroll = ry;
    }
    const stick = Math.hypot(x, y) > REST, way = WAYS.find((w) => down.has(w)) ?? this.#lean(x, y);
    const pressed = this.#held ? [...down].filter((b) => !this.#held.has(b) && !WAYS.includes(b) && b !== 'Menu') : [];
    // Menú cuenta al soltarlo, y sólo si fue corto.
    if (down.has('Menu')) this.#menu ||= this.#held ? now : -1;
    else { if (this.#menu > 0 && now - this.#menu < HOLD_MS) pressed.push('Menu'); this.#menu = 0; }
    if (way !== this.#way) {
      if (way && this.#held) pressed.push(way);
      this.#way = way;
      this.#next = now + FIRST_MS;
    } else if (way && now >= this.#next) { pressed.push(way); this.#next = now + NEXT_MS; }
    this.#held = down;
    return { pressed, scroll: Math.abs(scroll) > .2 ? scroll : 0, stick };
  }

  /** Hacia dónde va la palanca. La que ya iba para un lado sigue contando hasta que vuelve al centro. */
  #lean(x, y) {
    const far = Math.max(Math.abs(x), Math.abs(y));
    if (far < (WAYS.includes(this.#way) ? REST : PUSH)) return null;
    return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
  }
}

// Un control de mentira para las pruebas y la copia de prueba: se ve igual que uno de verdad para el juego.
//   en la página: MANDO.connect(), await MANDO.press('A'), await MANDO.hold('right', 900), MANDO.tilt(x, y)
(() => {
  const NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', 'up', 'down', 'left', 'right', 'Xbox'];
  const pad = { id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', index: 0, mapping: 'standard', connected: false, timestamp: 0, axes: [0, 0, 0, 0], buttons: NAMES.map(() => ({ pressed: false, touched: false, value: 0 })) };
  navigator.getGamepads = () => (pad.connected ? [pad, null, null, null] : [null, null, null, null]);
  const tell = (type) => { const e = new Event(type); e.gamepad = pad; dispatchEvent(e); };
  const set = (name, on) => { const i = NAMES.indexOf(name); pad.buttons[i] = { pressed: on, touched: on, value: +on }; pad.timestamp++; };
  const frames = (n) => new Promise((done) => { const next = () => (n-- > 0 ? requestAnimationFrame(next) : done()); next(); });
  globalThis.MANDO = {
    connect() { pad.connected = true; tell('gamepadconnected'); }, disconnect() { pad.connected = false; tell('gamepaddisconnected'); }, set,
    tilt(x, y, ry = 0) { pad.axes = [x, y, 0, ry]; },
    async press(name) { set(name, true); await frames(2); set(name, false); await frames(2); },
    async hold(name, ms) { set(name, true); await new Promise((r) => setTimeout(r, ms)); set(name, false); await frames(2); },
  };
})();

// El reloj de la copia de prueba: el juego completo, a la hora que se quiera. Todo en el juego pregunta la hora con Date, así que basta con cambiarlo aquí: la visita, la llamada, las cartas, el solitario del día y los premios se mueven juntos.
// Vive sólo en tools/prueba: en el juego publicado no existe, y tests/reloj.test.js lo cuida.
{
  const RealDate = Date, DAY = 864e5, KEY = 'prueba.reloj';
  const CHILE = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Santiago', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });
  const partsOf = (ms) => Object.fromEntries(CHILE.formatToParts(ms).map((p) => [p.type, Number(p.value)]));
  /** El día en Chile, contado de corrido. */
  const dayOf = (ms) => { const { year, month, day } = partsOf(ms); return RealDate.UTC(year, month - 1, day) / DAY; };
  /** Ese día a esa hora de Chile, con su cambio de horario. */
  const at = (day, hour, minute = 0, second = 0) => { const utc = day * DAY + hour * 36e5 + minute * 6e4 + second * 1000; return [3, 4].map((h) => utc + h * 36e5).find((ms) => partsOf(ms).hour === hour) ?? utc + 3 * 36e5; };

  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], CALL = PRUEBA.callDay, CALLS = DAYS[CALL][0].toUpperCase() + DAYS[CALL].slice(1);

  let shift = Number(localStorage.getItem(KEY)) || 0;
  globalThis.Date = class extends RealDate {
    constructor(...args) { if (args.length) super(...args); else super(RealDate.now() + shift); }
    static now() { return RealDate.now() + shift; }
  };
  const now = () => RealDate.now() + shift;
  /** El próximo día así (0 el domingo, 6 el sábado) a esa hora; si ya pasó, el de la otra semana. */
  const next = (week, hour, minute = 0) => { const today = dayOf(now()), day = today + (week - new RealDate(today * DAY).getUTCDay() + 7) % 7, ms = at(day, hour, minute); return ms > now() ? ms : at(day + 7, hour, minute); };
  const set = (ms) => { shift = ms - RealDate.now(); localStorage.setItem(KEY, String(shift)); };

  const box = document.getElementById('reloj'), face = box.querySelector('summary'), day = box.querySelector('[type=date]'), hour = box.querySelector('[type=time]');
  const WORDS = new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', weekday: 'long', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' });
  const paint = () => {
    const x = Object.fromEntries(WORDS.formatToParts(now()).map((p) => [p.type, p.value]));
    face.replaceChildren(Object.assign(document.createElement('b'), { textContent: `${x.weekday} ${x.day} ${x.month}` }), ` ${x.hour}:${x.minute}`);
  };
  /** Cambia la hora con el juego abierto, y el juego la mira al tiro. Si hay una mesa abierta, se nota al volver al inicio, como pasaría de verdad. */
  const go = (ms) => { set(ms); paint(); box.open = false; document.dispatchEvent(new Event('visibilitychange')); };
  const STEPS = { '+10 min': () => now() + 6e5, '+1 hora': () => now() + 36e5, '+1 día': () => now() + DAY, 'Hoy, 8:00': () => at(dayOf(now()), 8), 'Hoy, 23:00': () => at(dayOf(now()), 23), 'Sábado, 7:59': () => next(6, 7, 59), 'Sábado, 22:59': () => next(6, 22, 59), 'Domingo, 10:00': () => next(0, 10), [`${CALLS}, 10:00`]: () => next(CALL, 10), [`${CALLS}, 22:59`]: () => next(CALL, 22, 59), 'Martes, 10:00': () => next(2, 10), 'Viernes, 10:00': () => next(5, 10) };
  for (const [label, when] of Object.entries(STEPS)) {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: label });
    button.addEventListener('click', () => go(when()));
    box.querySelector('.reloj-saltos').append(button);
  }
  box.addEventListener('toggle', () => { if (!box.open) return; const x = partsOf(now()), two = (n) => String(n).padStart(2, '0'); day.value = `${x.year}-${two(x.month)}-${two(x.day)}`; hour.value = `${two(x.hour)}:${two(x.minute)}`; });
  box.querySelector('.reloj-ir').addEventListener('click', () => {
    const [y, m, d] = day.value.split('-').map(Number), [h, min] = hour.value.split(':').map(Number);
    if (y && Number.isInteger(h)) go(at(RealDate.UTC(y, m - 1, d) / DAY, h, min));
  });
  setInterval(paint, 5000);
  paint();

  PRUEBA.clock = { at, set, paint, dayOf, today: dayOf(RealDate.now()), real: () => RealDate.now(), box, DAYS };
}

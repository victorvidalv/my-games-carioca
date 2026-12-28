// La puerta de la copia de prueba: qué probar y qué día es. Se elige antes de abrir el juego; «Volver a elegir» vuelve aquí.
{
  const DAY = 864e5, NOON = 12, RealDate = Date, now = new RealDate();
  /** El próximo sábado a mediodía (o hoy, si ya es sábado), más esos días. */
  const at = (days) => new RealDate(now.getFullYear(), now.getMonth(), now.getDate() + (6 - now.getDay()) + days, NOON).getTime();
  const number = (ms) => { const d = new RealDate(ms); return RealDate.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };
  const SAT = number(at(0)), TODAY = number(now.getTime()), told = (days) => ({ told: TODAY + days }); // told: el aviso de Tessa de ese día ya se vio
  // visita: lo que el juego tendría guardado ese día (js/tessa/visit.js)
  // ends: cuál de los finales de finales.js, y en qué pestaña (mode) se sigue
  const DAYS = [
    { name: 'Una partida del Tour', note: 'Para leer a los rivales, antes y durante la partida', ends: 'rivales', mode: 'invertido', visita: told(0), main: true },
    { name: 'El final de una partida que vas perdiendo', note: 'Toca «Continuar» y juega los últimos turnos', ends: 'pierde', mode: 'clasica', visita: told(0) },
    { name: 'El final de una partida que vas ganando', note: 'Igual, en Individual', ends: 'gana', mode: 'clasica', visita: told(0) },
    { name: 'El final del Tour', note: 'Los últimos turnos de la última fecha', ends: 'tour', mode: 'invertido', visita: told(0) },
    { name: 'La semifinal del Torneo', note: 'La primera vez que llegas tan lejos', ends: 'torneo', mode: 'eliminatoria', visita: told(0) },
    { name: 'Solitario del día', note: 'El de hoy, con dos días seguidos ya resueltos', solo: 0, visita: told(0) },
    { name: 'El de hoy, casi resuelto', note: 'Falta muy poco, para ver cómo termina y la medalla', solo: 0, almost: true, visita: told(0) },
    { name: 'El de mañana', note: 'Otro reparto, y qué pasa si hoy no se jugó', solo: 1, visita: told(1) },
    { name: 'Sábado', note: 'Tessa está en la ciudad', days: 0, visita: { sat: SAT }, seat: true },
    { name: 'Domingo, después de jugar con ella', note: 'Te da las gracias', days: 1, visita: { played: SAT } },
    { name: 'Domingo, sin haber jugado', note: 'Te dice que será la próxima', days: 1, visita: {} },
    { name: 'Un miércoles', note: 'No está: sus cartas dicen cuánto falta', days: 4, visita: {} },
  ];
  const door = document.getElementById('puerta'), again = document.getElementById('otro-dia');

  function setClock(ms) {
    const shift = ms - now.getTime();
    globalThis.Date = class extends RealDate {
      constructor(...args) { if (args.length) super(...args); else super(RealDate.now() + shift); }
      static now() { return RealDate.now() + shift; }
    };
  }

  /** Lo que habría guardado del solitario del día: dos días seguidos antes de hoy y, si se pide, el de hoy casi listo. */
  function setDaily(almost) {
    const read = (key) => JSON.parse(localStorage.getItem(key) ?? '{}'), solo = read('carioca.solitario'), days = solo.days ?? [];
    const has = days.some(([from, n]) => TODAY - 1 >= from && TODAY - 1 < from + n);
    localStorage.setItem('carioca.solitario', JSON.stringify({ ...solo, days: almost ? [[TODAY - 2, 2]] : has ? days : [...days, [TODAY - 2, 2]] }));
    if (almost && PRUEBA.almost[TODAY]) localStorage.setItem('carioca.partida.solitario-dia', JSON.stringify(PRUEBA.almost[TODAY]));
  }

  /** Deja el avance como si faltara poco para ese final. */
  function setEnd(ends) {
    for (const [key, value] of Object.entries(PRUEBA.ends[ends])) if (value) localStorage.setItem(key, JSON.stringify(value)); else localStorage.removeItem(key);
  }

  function enter({ days, visita, seat, solo, almost, ends, mode }) {
    const before = JSON.parse(localStorage.getItem('carioca.visita') ?? '{}');
    if (seat && before.sat !== SAT) visita = {}; // si ya la había elegido, sigue sentada
    localStorage.setItem('carioca.visita', JSON.stringify({ since: SAT - 30, ...visita }));
    const settings = JSON.parse(localStorage.getItem('carioca.ajustes') ?? '{}');
    localStorage.setItem('carioca.ajustes', JSON.stringify({ ...settings, ...(ends && { scoring: mode }), apart: solo === undefined ? null : 'solitario' }));
    if (ends) setEnd(ends); else if (solo === undefined) setClock(at(days)); else { setDaily(almost); if (solo) setClock(now.getTime() + solo * DAY); }
    door.remove();
    again.hidden = false;
    import('./juego.js').then(PRUEBA.load);
  }

  for (const day of DAYS) {
    const button = document.createElement('button'), name = document.createElement('strong'), note = document.createElement('small');
    name.textContent = day.name; note.textContent = day.note;
    button.type = 'button'; button.className = day.main ? 'main' : '';
    button.append(name, note);
    button.addEventListener('click', () => enter(day), { once: true });
    door.querySelector('.puerta-dias').append(button);
  }
  const wipe = document.getElementById('de-cero');
  wipe.addEventListener('click', () => { PRUEBA.reset(); wipe.textContent = 'Listo, borrado'; });
  again.addEventListener('click', () => location.reload());
  const face = door.querySelector('img');
  face.src = face.dataset.src; // una imagen escrita en la página no pasa por el puente
}

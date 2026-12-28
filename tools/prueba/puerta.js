// La puerta de la copia de prueba: qué probar y qué día es. Se elige antes de abrir el juego; «Volver a elegir» vuelve aquí.
{
  const DAY = 864e5, NOON = 12, RealDate = Date, now = new RealDate();
  /** El próximo sábado (o hoy, si ya es sábado), más esos días, a esa hora. */
  const at = (days, hour = NOON) => new RealDate(now.getFullYear(), now.getMonth(), now.getDate() + (6 - now.getDay()) + days, hour).getTime();
  const number = (ms) => { const d = new RealDate(ms); return RealDate.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };
  const SAT = number(at(0)), TODAY = number(now.getTime()), told = (days) => ({ told: TODAY + days }); // told: el aviso de Tessa de ese día ya se vio
  // visita: lo que el juego tendría guardado ese día (js/tessa/visit.js)
  // ends: cuál de los finales de finales.js, y en qué pestaña (mode) se sigue
  const beat = (id) => ({ you: 330, rounds: 8, scoring: 'clasica', rivals: [{ id, total: 200 }, { id: 'vivian', total: 240 }, { id: 'scarlett', total: 260 }] }); // una partida anterior que ganó ese rival
  const known = (told) => ({ heard: ['ya se conocen'], ...(told && { told }) }), day = (days) => number(at(days));
  const played = (days) => ({ since: at(-30), timed: at(-30), by: { TESSA1: { n: 40, at: at(days), time: 6e7 } } }); // la última vez que se jugó
  // set: lo que cambia del avance; hour: a qué hora se abre
  const DAYS = [
    { name: 'Un martes en la mañana', note: 'Te recibe en el inicio. Tócala y conversa con ella', days: 3, hour: 9, visita: {}, set: { compania: known(), cartas: { read: [{ at: at(2) }] }, jugadas: played(2) }, main: true },
    { name: 'Al día siguiente', note: 'Se acuerda de lo que le contaste', days: 4, hour: 19, visita: {}, set: { compania: known({ dia: { r: 'sueno', d: day(3) } }), cartas: { read: [{ at: at(2) }] }, jugadas: played(3) } },
    { name: 'Vuelves después de unos días', note: 'Te recibe con gusto, sin sacar cuentas', days: 12, hour: 17, visita: {}, set: { compania: known(), cartas: { read: [{ at: at(11) }] } } },
    { name: 'Le ganas a quien te ganó la vez pasada', note: 'Toca «Continuar» y juega los últimos turnos', ends: 'gana', mode: 'clasica', visita: told(0), set: { compania: known(), marcas: null, historial: [beat('arthur')] } },
    { name: 'Pierdes la tercera seguida', note: 'Igual: «Continuar» y los últimos turnos', ends: 'pierde', mode: 'clasica', visita: told(0), set: { compania: known(), marcas: null, historial: [beat('arthur'), beat('arthur')] } },
    { name: 'Un solitario con ella al lado', note: 'Juega con calma: si te quedas pensando, se asoma', solo: 0, visita: told(0), set: { compania: known() } },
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

  function enter({ days, visita, seat, solo, almost, ends, mode, hour, set = {} }) {
    const before = JSON.parse(localStorage.getItem('carioca.visita') ?? '{}');
    if (seat && before.sat !== SAT) visita = {}; // si ya la había elegido, sigue sentada
    localStorage.setItem('carioca.visita', JSON.stringify({ since: SAT - 30, ...visita }));
    const settings = JSON.parse(localStorage.getItem('carioca.ajustes') ?? '{}');
    localStorage.setItem('carioca.ajustes', JSON.stringify({ ...settings, ...(ends && { scoring: mode }), apart: solo === undefined ? null : 'solitario' }));
    if (ends) setEnd(ends); else if (solo === undefined) setClock(at(days, hour)); else { setDaily(almost); if (solo) setClock(now.getTime() + solo * DAY); }
    for (const [key, value] of Object.entries(set)) if (value) localStorage.setItem(`carioca.${key}`, JSON.stringify(value)); else localStorage.removeItem(`carioca.${key}`);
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

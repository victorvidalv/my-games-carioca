// La puerta de la copia de prueba: qué probar y qué día es. Se elige antes de abrir el juego; «Volver a elegir» vuelve aquí.
{
  const DAY = 864e5, NOON = 12, RealDate = Date, now = new RealDate();
  const CHILE = 3; // de enero a marzo, allá son tres horas menos que en Londres
  /** El próximo sábado (o hoy, si ya es sábado), más esos días, a esa hora de Chile. */
  const at = (days, hour = NOON, minute = 0, second = 0) => RealDate.UTC(now.getFullYear(), now.getMonth(), now.getDate() + (6 - now.getDay()) + days, hour + CHILE, minute, second);
  const number = (ms) => Math.floor((ms - CHILE * 36e5) / DAY);
  const SAT = number(at(0)), TODAY = number(now.getTime());
  // visita: lo que el juego tendría guardado ese día (js/tessa/visit.js) · compania: lo que ya conversaron (js/tessa/friend.js)
  // ends: cuál de los finales de finales.js, y en qué pestaña (mode) se sigue · clock: qué día, contado desde el sábado, y a qué hora se abre
  const beat = (id) => ({ you: 330, rounds: 8, scoring: 'clasica', rivals: [{ id, total: 200 }, { id: 'vivian', total: 240 }, { id: 'scarlett', total: 260 }] }); // una partida anterior que ganó ese rival
  const letters = { read: [{ at: at(-20) }, { at: at(-16) }] };
  const STORIES = ['maleta', 'nieve', 'perro', 'lluvia', 'playa', 'gala', 'relato', 'magia'];
  /** Como si ya se hubieran contado las anteriores, una por semana. */
  const upTo = (id, told = {}) => { const before = STORIES.slice(0, STORIES.indexOf(id)); return { seen: Object.fromEntries(before.map((x, i) => [x, SAT - 7 * (before.length - i)])), told, day: SAT - 7 }; };
  const today = { told: SAT };
  const DAYS = [
    { name: 'El primer sábado', note: 'Llega, se sienta en tus mesas y conversa si la tocas', clock: [0, 10], main: true },
    { name: 'Las 23:00, en medio de una partida', note: 'Toca «Continuar» y termínala: te espera, y se despide al volver al inicio', clock: [0, 22, 59, 50], ends: 'gana', mode: 'clasica', visita: today, set: { compania: { ...upTo('maleta'), seen: { maleta: SAT }, day: SAT, step: 2 }, marcas: null, historial: [beat('arthur')] } },
    { name: 'Las 23:00, en el inicio', note: 'Espera medio minuto', clock: [0, 22, 59, 40], visita: today, set: { compania: { seen: { maleta: SAT }, day: SAT, step: 2 } } },
    { name: 'El domingo', note: 'Ya se despidieron: cuenta cómo llegó', clock: [1, 10], visita: { told: SAT, played: SAT, bye: SAT }, set: { compania: { seen: { maleta: SAT }, day: SAT } } },
    { name: 'Un miércoles', note: 'No está. Termina la partida y llega un mensaje', clock: [4, 19], ends: 'gana', mode: 'clasica', set: { marcas: null, historial: [beat('arthur')] } },
    { name: 'El segundo sábado', note: 'Se acuerda de que andabas con sueño', clock: [0, 11], set: { compania: upTo('nieve', { maleta: { r: 'sueno', d: SAT - 7 } }) } },
    ...[['perro', 'Viene con Comodín'], ['lluvia', 'Llega mojada'], ['playa', 'Vuelve de la playa'], ['gala', 'Llega de gala'], ['relato', 'Trae el megáfono'], ['magia', 'Aprendió magia']].map(([id, name]) => ({ name, small: true, clock: [0, 16], set: { compania: upTo(id) } })),
  ];
  const door = document.getElementById('puerta'), again = document.getElementById('otro-dia');

  function setClock(ms) {
    const shift = ms - now.getTime();
    globalThis.Date = class extends RealDate {
      constructor(...args) { if (args.length) super(...args); else super(RealDate.now() + shift); }
      static now() { return RealDate.now() + shift; }
    };
  }

  /** Deja el avance como si faltara poco para ese final. */
  function setEnd(ends) {
    for (const [key, value] of Object.entries(PRUEBA.ends[ends])) if (value) localStorage.setItem(key, JSON.stringify(value)); else localStorage.removeItem(key);
  }

  function enter({ clock, visita, ends, mode, set = {} }) {
    localStorage.setItem('carioca.visita', JSON.stringify({ since: SAT - 90, ...visita }));
    const settings = JSON.parse(localStorage.getItem('carioca.ajustes') ?? '{}');
    localStorage.setItem('carioca.ajustes', JSON.stringify({ ...settings, ...(ends && { scoring: mode }), apart: null }));
    if (ends) setEnd(ends); else localStorage.removeItem('carioca.partida');
    setClock(at(...clock));
    for (const [key, value] of Object.entries({ compania: null, cartas: letters, ...set })) if (value) localStorage.setItem(`carioca.${key}`, JSON.stringify(value)); else localStorage.removeItem(`carioca.${key}`);
    door.remove();
    again.hidden = false;
    import('./juego.js').then(PRUEBA.load);
  }

  for (const day of DAYS) {
    const button = document.createElement('button'), name = document.createElement('strong'), note = document.createElement('small');
    name.textContent = day.name; note.textContent = day.note ?? '';
    button.type = 'button'; button.className = day.main ? 'main' : day.small ? 'small' : '';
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

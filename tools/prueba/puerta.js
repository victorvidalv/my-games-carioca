// La puerta de la copia de prueba: qué probar y qué día es. Se elige antes de abrir el juego; «Volver a elegir» vuelve aquí.
{
  const DAY = 864e5, NOON = 12, RealDate = Date, now = new RealDate();
  /** El próximo sábado a mediodía (o hoy, si ya es sábado), más esos días. */
  const at = (days) => new RealDate(now.getFullYear(), now.getMonth(), now.getDate() + (6 - now.getDay()) + days, NOON).getTime();
  const number = (ms) => { const d = new RealDate(ms); return RealDate.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };
  const SAT = number(at(0));
  // visita: lo que el juego tendría guardado ese día (js/tessa/visit.js)
  const DAYS = [
    { name: 'Solitario', note: 'El modo nuevo, hoy mismo', solo: true, visita: { told: number(now.getTime()) }, main: true },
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

  function enter({ days, visita, seat, solo }) {
    const before = JSON.parse(localStorage.getItem('carioca.visita') ?? '{}');
    if (seat && before.sat !== SAT) visita = {}; // si ya la había elegido, sigue sentada
    localStorage.setItem('carioca.visita', JSON.stringify({ since: SAT - 30, ...visita }));
    const settings = JSON.parse(localStorage.getItem('carioca.ajustes') ?? '{}');
    localStorage.setItem('carioca.ajustes', JSON.stringify({ ...settings, apart: solo ? 'solitario' : null }));
    if (!solo) setClock(at(days));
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

// La puerta de la copia de prueba: en qué momento se entra. Cada uno parte de un avance inventado, con el reloj (reloj.js) puesto a esa hora; desde ahí se juega de verdad y la hora se puede mover.
{
  const { at, set, paint, today, real, box, DAYS } = PRUEBA.clock, WEEK = 7, ENTER = 'prueba.entrar';
  const week = new Date(today * 864e5).getUTCDay(), SAT = today + (6 - week + 7) % 7, CALL = today + (PRUEBA.callDay - week + 7) % 7, NAME = DAYS[PRUEBA.callDay], next = (n) => today + (n - week + 7) % 7, MON = next(PRUEBA.week.ruleta), THU = next(PRUEBA.week.trios), SUN = next(PRUEBA.week.gran);
  /** Un minievento en curso (js/week/events.js). step: 1 en la partida, 3 en la revancha, 4 terminado. Con algo de historia (history.js): lo jugado las semanas anteriores. */
  const PAST = { ruleta: [[1, 96], [0, 131], [1, 74]], trios: [[1, 58], [0, 102], [1, 45]], llamada: [[1, 310], [1, 280]], gran: [[0, 2], [1, 0], [0, 4]] };
  const story = { 'eventos.historia': Object.fromEntries(Object.entries({ ruleta: MON, trios: THU, llamada: CALL, gran: SUN }).map(([id, day]) => [id, Object.fromEntries(PAST[id].map((x, i) => [day - WEEK * (i + 1), x]))])) };
  /** Dos domingos sin copa: una semifinal, y uno que terminó antes. */
  const noCup = { 'eventos.historia': { gran: { [SUN - WEEK]: [0, 4], [SUN - 2 * WEEK]: [0, 2] } } };
  const event = (id, day, step, cast) => ({ ...story, eventos: { [id]: { day, step, cast } } });
  // visita, compania y llamada: lo que el juego tendría guardado ese día (js/tessa/visit.js, friend.js y call.js) · set: otras claves de lo guardado
  // ends: cuál de los finales de finales.js, y en qué pestaña (mode) se sigue · clock: qué día, contado de corrido, y a qué hora
  const beat = (id) => ({ you: 330, rounds: 8, scoring: 'clasica', rivals: [{ id, total: 200 }, { id: 'vivian', total: 240 }, { id: 'scarlett', total: 260 }] }); // una partida anterior que ganó ese rival
  const letters = { read: [{ at: at(SAT - 20, 12) }, { at: at(SAT - 16, 12) }] };
  /** Las cartas ya leídas, la última hace tantos días contando desde ése. n: cuántas. */
  const mailed = (day, ago, n = 6) => ({ cartas: { read: Array.from({ length: n }, (_, i) => ({ at: at(day - ago - 4 * (n - 1 - i), 12), reply: 'gusto' })) } });
  const TUE = next(2), FRI = next(5);
  const STORIES = ['maleta', 'nieve', 'perro', 'lluvia', 'playa', 'gala', 'relato', 'magia'];
  /** Como si ya se hubieran contado las anteriores, una por semana. */
  const upTo = (id, told = {}) => { const before = STORIES.slice(0, STORIES.indexOf(id)); return { seen: Object.fromEntries(before.map((x, i) => [x, SAT - WEEK * (before.length - i)])), told, day: SAT - WEEK }; };
  const met = { told: SAT, played: SAT }, first = { seen: { maleta: SAT }, day: SAT, step: 2 };
  /** Una llamada en curso. step: 2 en la primera, 4 en la revancha (STEPS, en js/tessa/call.js). */
  const call = (id, step, said = ['hello', 'tale', 'later']) => ({ day: CALL, step, id, said, seen: { [id]: CALL }, ends: {}, foes: ['scarlett', 'vivian'] });
  /** Como si la semana pasada hubiera estado en esa ciudad: ahora toca la siguiente. */
  const after = (id) => ({ day: CALL - WEEK, step: 6, id, said: [], seen: { [id]: CALL - WEEK }, ends: {}, foes: [] });

  /** Una semana corrida, de lunes a domingo, para ver qué hay cada día en el inicio. */
  const WEEKDAYS = [
    ['Lunes', 'La ruleta', { set: { ...story, ...mailed(MON, 0) } }], ['Martes', 'Llega una carta de Tessa', { set: { ...story, ...mailed(MON + 1, 4) } }], ['Miércoles', 'Tessa te escribe para jugar', { set: { ...story, ...mailed(MON + 2, 1) } }],
    ['Jueves', 'El torneo de tríos', { set: { ...story, ...mailed(MON + 3, 2) } }], ['Viernes', 'Otra carta, y mañana viene', { set: { ...story, ...mailed(MON + 4, 3) } }], ['Sábado', 'Tessa de visita', { set: { ...story, ...mailed(MON + 5, 1) } }],
    ['Domingo', 'El Gran Torneo', { set: { ...story, ...mailed(MON + 6, 2) }, visita: { told: MON + 5, played: MON + 5, bye: MON + 5 }, compania: { seen: { maleta: MON + 5 }, day: MON + 5, step: 2 } }],
  ].map(([name, note, more], i) => ({ name, note, clock: [MON + i, 10], ...more }));

  /** La última carta se abrió cuando el tour iba en la ciudad n: lo que pasó después es lo que recuerda la nueva. */
  const since = (day, ends, n) => { const { cartas: { read } } = mailed(day, 4); return { cartas: { read: [...read.slice(0, -1), { ...read.at(-1), trip: { id: PRUEBA.trips[ends], n } }] } }; };
  const GROUPS = {
    'Las siete historias nuevas, del cuarto tour al décimo': [
      ...PRUEBA.tales.flatMap(({ id, title, tour, turn }) => [
        { name: `Tour ${tour}: ${title}`, note: '«Continuar»: cómo empieza', main: true, ends: `${id}-1` }, { name: `Tour ${tour}, ciudad ${turn}`, note: 'Lo que pasa a mitad de camino', ends: `${id}-2` }, { name: `Tour ${tour}, última partida`, note: 'Gánala y mira cómo termina la historia', ends: `${id}-3` },
      ]),
      { name: 'Tour 11', note: 'Cuando ya se contaron todas: ruta nueva y recuerdos', ends: 'despues' },
    ].map((x) => ({ ...x, clock: [TUE, 19], mode: 'invertido' })),
    'El segundo tour, y el tercero': [
      { name: 'Empieza el segundo tour', note: '«Continuar»: la portada nueva, con otra ruta y una historia', clock: [TUE, 19], main: true, ends: 'segundo', mode: 'invertido' },
      { name: 'Termina el primero y sigue de largo', note: 'Gana la última partida, mira el final y toca «Otro tour»', clock: [TUE, 19], main: true, ends: 'tour', mode: 'invertido' },
      { name: 'Segundo tour, ciudad 5', note: 'Tessa te cuenta algo que no le ha dicho a nadie', clock: [TUE, 19], ends: 'volar', mode: 'invertido' },
      { name: 'Segundo tour, ciudad 13', note: 'Descubre quién es T', clock: [TUE, 19], ends: 'letraT', mode: 'invertido' },
      { name: 'Segundo tour, última partida', note: 'Gánala y mira cómo termina la historia', clock: [TUE, 19], ends: 'lista', mode: 'invertido' },
      { name: 'Empieza el tercer tour', note: 'Otra ruta y otra historia: el bolso equivocado', clock: [TUE, 19], main: true, ends: 'tercero', mode: 'invertido' },
      { name: 'Tercer tour, ciudad 7', note: 'El tres de corazones', clock: [TUE, 19], ends: 'corazones', mode: 'invertido' },
      { name: 'Tercer tour, última partida', note: 'Aparece el dueño del bolso', clock: [TUE, 19], ends: 'bolso', mode: 'invertido' },
      { name: 'Una carta que se acuerda del tour', note: 'Abre el buzón y lee la posdata', clock: [TUE, 10], main: true, ends: 'carta', set: since(TUE, 'carta', 3) },
      { name: 'La carta, si no jugaste', note: 'Se acuerda igual, sin apurarte', clock: [TUE, 10], ends: 'callada', set: since(TUE, 'callada', 5) },
    ],
    'Tessa conversa mucho más': [
      { name: 'En plena llamada', note: '«Seguir jugando»: es la segunda ronda, y no se queda callada', clock: [CALL, 11], main: true, ends: 'charla', llamada: call('tranvia', 2, ['hello', 'tale']), set: story },
      { name: 'Un sábado, de pareja', note: 'Pestaña Parejas, «Continuar»: está en tu equipo', clock: [SAT, 11], main: true, ends: 'pareja', mode: 'torneo', visita: met, compania: first },
      { name: 'Un sábado, al lado de tu mesa', note: 'Pestaña Individual, «Continuar»: mira, comenta y conversa', clock: [SAT, 12], ends: 'vecina', mode: 'clasica', visita: met, compania: first },
      { name: 'Una llamada desde el principio', note: 'Te escribe para jugar en equipo', clock: [CALL, 10], set: story },
    ],
    'Quién acompaña en la mesa': [
      { name: 'El final de una partida que ganas', note: 'Toca «Evento del día» y juega tu último turno: en el podio se despide un rival', clock: [MON, 19], ends: 'ruleta', main: true, set: event('ruleta', MON, 1, ['daisy', 'grace']) },
      { name: 'El final de una partida que vas perdiendo', note: 'Toca «Continuar» y termina la ronda: se despide quien ganó', clock: [THU, 19], ends: 'pierde', mode: 'clasica', compania: { note: THU }, set: { marcas: null } },
      { name: 'Para tomarse su tiempo', note: 'Toca «Continuar» y espera medio minuto sin jugar: nadie apura', clock: [TUE, 19], ends: 'gana', mode: 'clasica' },
      { name: 'Una partida del Tour', note: 'Para leer a los rivales, antes y durante la partida', clock: [TUE, 19], ends: 'rivales', mode: 'invertido' },
    ],
    'El horario de los eventos: de 8:00 a 23:00': [
      { name: 'Las 7:59 de un lunes', note: 'Espera un minuto en el inicio y la ruleta se abre', clock: [MON, 7, 59, 10], set: story },
      { name: 'La ruleta, a las 23:00 en la mesa', note: 'Entra al evento. Desde las 23:00 puedes terminar con calma, sin revancha; si sales, te avisa', clock: [MON, 22, 58, 40], main: true, ends: 'ruleta', set: event('ruleta', MON, 1, ['daisy', 'grace']) },
      { name: 'La ruleta, a las 23:00 en el inicio', note: 'Quedó a la mitad: espera medio minuto y se cierra', clock: [MON, 22, 59, 35], ends: 'giro', set: event('ruleta', MON, 1, ['daisy', 'grace']) },
      { name: 'Al otro día, con los tríos a medias', note: 'Ya cerró, y lo que habías ganado sigue ahí', clock: [THU + 1, 10], ends: 'cuatro', set: event('trios', THU, 1, ['oliver', 'vivian']) },
      { name: 'El Gran Torneo: el duelo de las 23:00', note: 'Espera a que den las 23:00 y juega tu último turno: ganas, y el torneo llega hasta ahí', clock: [SUN, 22, 59, 30], main: true, ends: 'duelo', set: { ...event('gran', SUN, 1, []), ...noCup } },
      { name: 'El Gran Torneo a medias, abierto el lunes', note: 'Recuerda hasta dónde llegaste', clock: [SUN + 1, 10], main: true, ends: 'copa', set: { ...event('gran', SUN, 1, []), ...noCup } },
      { name: 'La llamada, a las 23:00 en la mesa', note: '«Seguir jugando» y sal después de las 23:00: Tessa se despide', clock: [CALL, 22, 58, 40], ends: 'mitad', llamada: call('bus', 2, ['hello', 'tale']), set: story },
      { name: 'El sábado de pareja, a las 23:00', note: 'Pestaña Parejas, «Continuar». Si sales después, la partida se acaba y Tessa se despide', clock: [SAT, 22, 58, 40], main: true, ends: 'pareja', mode: 'torneo', visita: met, compania: first },
    ],
    'La semana, día por día': WEEKDAYS,
    'Los eventos de la semana': [
      { name: 'Lunes: la ruleta', note: 'Toca «Evento del día», al lado del buzón', clock: [MON, 10], main: true, set: story },
      { name: 'La ruleta: el último giro', note: 'Toca el botón y sigue', clock: [MON, 11], ends: 'giro', set: event('ruleta', MON, 1, ['daisy', 'grace']) },
      { name: 'La ruleta: a punto de ganar', note: 'Falta tu último turno: después viene la revancha', clock: [MON, 11], ends: 'ruleta', set: event('ruleta', MON, 1, ['daisy', 'grace']) },
      { name: 'Jueves: torneo de tríos', note: 'Dos, tres y cuatro tríos', clock: [THU, 10], main: true, set: story },
      { name: 'Los tríos: última ronda', note: 'Cuatro tríos, con quién cerró las otras dos', clock: [THU, 11], ends: 'cuatro', set: event('trios', THU, 1, ['oliver', 'vivian']) },
      { name: 'Los tríos: a punto de ganar', note: 'Falta tu último turno', clock: [THU, 11], ends: 'trios', set: event('trios', THU, 1, ['oliver', 'vivian']) },
      { name: 'Los tríos: a punto de ganar la revancha', note: 'Ya no hay más hasta la otra semana', clock: [THU, 12], ends: 'trios', set: event('trios', THU, 3, ['oliver', 'vivian']) },
      { name: 'Domingo: el Gran Torneo', note: 'Dieciséis jugadores, y una copa', clock: [SUN, 12], main: true, set: story },
      { name: 'Gran Torneo: a punto de pasar', note: 'Falta tu último turno: avanzas en el estadio', clock: [SUN, 13], ends: 'duelo', set: event('gran', SUN, 1, []) },
      { name: 'Gran Torneo: a punto de ganar la copa', note: 'El último turno de la gran final', clock: [SUN, 18], ends: 'copa', set: event('gran', SUN, 1, []) },
      { name: 'Gran Torneo: todavía sin copa', note: 'La puerta recuerda tu mejor domingo', clock: [SUN, 12], set: noCup },
      { name: 'Gran Torneo: a punto de quedar fuera', note: 'Cierras la ronda, pero el duelo es del rival', clock: [SUN, 14], ends: 'fuera', set: { ...event('gran', SUN, 1, []), ...noCup } },
      { name: 'Ya lo jugaste', note: 'Hasta la otra semana', clock: [MON, 15], small: true, set: event('ruleta', MON, 4, ['daisy', 'grace']) },
    ],
    'Los martes y viernes, las cartas': [
      { name: 'Martes: llegó una carta', note: 'El buzón dice 1. Al final te dice qué día vuelve a escribir', clock: [TUE, 10], main: true, set: mailed(TUE, 4) },
      { name: 'Martes, con la carta ya leída', note: 'El buzón dice 0, y ella deja otra cosa dicha', clock: [TUE, 18], set: mailed(TUE, 0) },
      { name: 'Viernes: carta, y mañana viene', note: 'Tessa lo dice en el inicio, y también en la carta', clock: [FRI, 10], main: true, set: mailed(FRI, 3) },
      { name: 'Viernes, con la carta ya leída', note: 'El buzón dice 0, y ella avisa igual', clock: [FRI, 18], set: mailed(FRI, 0) },
      { name: 'Viernes, sin abrir la del martes', note: 'Sigue siendo una: no se juntan', clock: [FRI, 12], set: mailed(FRI, 7) },
      { name: 'Martes, antes de la primera ciudad', small: true, clock: [TUE, 10], set: { 'partida.invertido': null, logros: null, cartas: null } },
      ...[['perro', 'Viernes, antes de que venga con Comodín'], ['magia', 'Viernes, antes de que llegue en tren']].map(([id, name]) => ({ name, small: true, clock: [FRI, 16], compania: upTo(id), set: mailed(FRI, 0) })),
    ],
    'Los sábados, de visita': [
      { name: 'Sábado, 7:59', note: 'Falta un minuto: espera en el inicio y llega', clock: [SAT, 7, 59, 20] },
      { name: 'El primer sábado', note: 'Está en tus mesas y conversa si la tocas', clock: [SAT, 10], main: true },
      { name: 'Las 23:00, en plena partida', note: 'Toca «Continuar» y termínala: te espera y se despide al volver', clock: [SAT, 22, 58, 50], ends: 'gana', mode: 'clasica', visita: met, compania: first, set: { marcas: null, historial: [beat('arthur')] } },
      { name: 'Las 23:00, en el inicio', note: 'Espera medio minuto', clock: [SAT, 22, 59, 40], visita: met, compania: first },
      { name: 'El domingo', note: 'Cuenta cómo llegó', clock: [SAT + 1, 10], visita: { told: SAT, played: SAT, bye: SAT }, compania: first },
      { name: 'El segundo sábado', note: 'Se acuerda de que andabas con sueño', clock: [SAT, 11], compania: upTo('nieve', { maleta: { r: 'sueno', d: SAT - WEEK } }) },
      ...[['perro', 'Viene con Comodín'], ['lluvia', 'Llega mojada'], ['playa', 'Vuelve de la playa'], ['gala', 'Llega de gala'], ['relato', 'Trae el megáfono'], ['magia', 'Aprendió magia']].map(([id, name]) => ({ name, small: true, clock: [SAT, 16], compania: upTo(id) })),
    ],
    [`Los ${NAME}, a la distancia`]: [
      { name: 'Desde Lisboa', note: 'Te escribe para jugar en equipo', clock: [CALL, 10], main: true, set: story },
      { name: 'A punto de ganar', note: '«Seguir jugando»: revancha o despedida', clock: [CALL, 20], ends: 'lejos', llamada: call('tranvia', 2), set: story },
      { name: 'A punto de terminar la revancha', note: 'Ya no hay más hasta la otra semana', clock: [CALL, 21], ends: 'lejos', llamada: call('cafe', 4, ['again']) },
      { name: 'Al día siguiente, con la partida a medias', note: 'Ya no se sigue: Tessa se despide', clock: [CALL + 1, 10], ends: 'mitad', llamada: call('bus', 2, ['hello', 'tale']) },
      { name: 'Desde Madrid', small: true, clock: [CALL, 18], llamada: after('tranvia') },
      { name: 'Desde Londres', small: true, clock: [CALL, 18], llamada: after('cafe') },
      { name: 'Desde París', small: true, clock: [CALL, 18], llamada: after('bus') },
    ],
    'Un día cualquiera': [
      { name: 'Un jueves', note: 'No está. Termina la partida y llega un mensaje', clock: [SAT + 5, 19], ends: 'gana', mode: 'clasica', set: { marcas: null, historial: [beat('arthur')] } },
      { name: 'Ahora mismo', note: 'El juego completo, con la hora de verdad', clock: null },
    ],
  };
  const door = document.getElementById('puerta');
  const put = (key, value) => (value ? localStorage.setItem(`carioca.${key}`, JSON.stringify(value)) : localStorage.removeItem(`carioca.${key}`));

  async function open() {
    const wait = setTimeout(() => { door.querySelector('.puerta-grupos').replaceChildren(Object.assign(document.createElement('h2'), { textContent: 'Trayendo la voz de Tessa…' })); door.scrollTo(0, 0); }, 300);
    await PRUEBA.voices();
    clearTimeout(wait);
    door.remove();
    box.hidden = false;
    paint();
    import('./juego.js');
  }
  function enter({ clock, visita, compania = null, llamada = null, ends, mode, set: more = {} }) {
    PRUEBA.reset();
    const settings = JSON.parse(localStorage.getItem('carioca.ajustes') ?? '{}');
    localStorage.setItem('carioca.ajustes', JSON.stringify({ ...settings, ...(mode && { scoring: mode }), apart: null }));
    localStorage.removeItem('carioca.partida');
    for (const [key, value] of Object.entries(PRUEBA.ends[ends] ?? {})) if (value) localStorage.setItem(key, JSON.stringify(key.endsWith('-llamada') ? { ...value, call: CALL } : 'event' in value ? { ...value, event: Object.values(more.eventos)[0].day } : value)); else localStorage.removeItem(key);
    for (const [key, value] of Object.entries({ visita: { since: SAT - 90, ...visita }, compania, llamada, cartas: letters, ...more })) put(key, value);
    set(clock ? at(...clock) : real());
    open();
  }

  for (const [title, moments] of Object.entries(GROUPS)) {
    if (PRUEBA.only && !/tour|cualquiera/.test(title)) continue;
    const list = Object.assign(document.createElement('div'), { className: 'puerta-dias' });
    for (const moment of moments) {
      const button = document.createElement('button'), name = document.createElement('strong'), note = document.createElement('small');
      name.textContent = moment.name; note.textContent = moment.note ?? '';
      button.type = 'button'; button.className = moment.main ? 'main' : moment.small ? 'small' : '';
      button.append(name, note);
      button.addEventListener('click', () => enter(moment), { once: true });
      list.append(button);
    }
    door.querySelector('.puerta-grupos').append(Object.assign(document.createElement('h2'), { textContent: title }), list);
  }
  // Cerrar el juego y volver a abrirlo: lo mismo que haría un iPad, con la hora y el avance donde iban.
  box.querySelector('.reloj-abrir').addEventListener('click', () => { sessionStorage.setItem(ENTER, '1'); location.reload(); });
  box.querySelector('.reloj-puerta').addEventListener('click', () => location.reload());
  if (sessionStorage.getItem(ENTER)) { sessionStorage.removeItem(ENTER); open(); }
  const face = door.querySelector('img');
  face.src = face.dataset.src; // una imagen escrita en la página no pasa por el puente
  PRUEBA.voices().then(PRUEBA.load); // mientras se elige ya van llegando, y después el resto
}

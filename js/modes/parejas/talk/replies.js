// Quién contesta y con qué ánimo. En una mesa de cuatro sueltos cualquiera le contesta a cualquiera; de a dos importa de qué lado viene la respuesta:
//   PAL   el rival que juega con quien habló: lo apoya, lo consuela o le sigue la broma
//   MATE  la pareja de la persona, a un rival: la defiende o presume de ella
//   FOE   un rival, a la pareja de la persona: le devuelve la pelota
// Cada ánimo (cheer, proud…) es una clave de las voces (js/people/voices/parejas.js): ahí está cómo lo diría cada personaje. Lo de aquí lo diría cualquiera, y {otro} es a quien se le contesta.
const PAL = { toPal: true }, MATE = { withYou: true }, FOE = { toPal: false, withYou: false };
const CROSS = { toPal: false }; // desde el otro lado, sea quien sea

const say = (when, mood, ...lines) => ({ when, voice: mood ? [mood] : [], lines });
/** Lo que ya se contestaba en esa escena, pero sólo de ese lado. */
const same = (when) => ({ same: true, when });

const cheer = (...lines) => say(PAL, 'palYes', ...lines), comfort = (...lines) => say(PAL, 'palNo', ...lines), agree = (...lines) => say(PAL, 'palBack', ...lines);
const proud = (...lines) => say(MATE, 'proud', ...lines), defend = (...lines) => say(MATE, 'defend', ...lines), back = (...lines) => say(FOE, 'foeBack', ...lines);
/** Sin ánimo: cuando lo dicho puede ser amable o puede ser burla, sólo sirve lo escrito para esa escena. */
const mate = (...lines) => say(MATE, null, ...lines), pal = (...lines) => say(PAL, null, ...lines), foe = (...lines) => say(FOE, null, ...lines);

const HELLO = [back('Qué linda dupla. Ya veremos, {otro}', 'Aquí también somos dos, {otro}', 'Suerte con eso, {otro}')];
const DOWN = [proud('Y eso que recién empieza, {otro}', 'No lo pierdas de vista, {otro}', 'Así jugamos aquí, {otro}'), same(PAL)];
const WON = [proud('Yo solo miro y aplaudo, {otro}', 'Lo vi venir, {otro}. Con gusto', 'Con esa pareja, cualquiera, {otro}'), same(PAL)];
const IWON = [cheer('Bien cerrada, {otro}. Nuestra', 'Qué bien nos vino, {otro}'), same(CROSS)];

/** Las respuestas de cada escena. La que no está, se queda como estaba. */
const REPLIES = {
  // ── Lo que dice un rival, o cualquiera, en las escenas de siempre ──
  myRevenge: [comfort('Esta vez te cubro, {otro}', 'Eso ya está pagado, {otro}'), same(CROSS)],
  boast: [cheer('Tú cierras y yo celebro, {otro}', 'Así me gusta oírte, {otro}'), same(CROSS)],
  boastPaid: [cheer('Por eso te creí, {otro}', 'Lo prometido, {otro}. Gracias'), same(CROSS)],
  boastLost: [comfort('Lo que vale es la intención, {otro}', 'Mejor no anunciemos, {otro}'), same(CROSS)],
  fedMeAgain: [pal('Aprovecha, {otro}, que no dura', 'Recibe, {otro}, recibe', 'Tú pide, {otro}, que te dan', 'Comparte la receta, {otro}'), mate('{tu}, no le des en el gusto', 'Se acabó el regalo, {otro}', 'Ya cerramos esa llave, {otro}', '{tu}, a {otro} ni una más')],
  fedYouAgain: [same(PAL), mate('Sigue así, {otro}. Vas muy bien', 'No pares, {otro}, que nos sirve', 'Se agradece, {otro}. En serio', 'Qué buena gente eres, {otro}')],
  downFedByMe: [same(PAL), proud('Gracias, {otro}. Bota otra así', 'Nos hiciste el juego, {otro}')],
  iDownLast: [cheer('Te esperaba, {otro}. A soltar', 'Ya era hora, {otro}. Vamos'), same(CROSS)],
  iOneStuck: [comfort('Ya va a salir, {otro}', 'Tú espera. Yo los distraigo'), same(CROSS)],
  youOne: [same(PAL), proud('Ya pueden ponerse nerviosos', 'Yo que tú me apuro, {otro}')],
  youOneStuck: [defend('Ya le sale, {otro}. Vas a ver')],
  soClose: [comfort('Casi la cerramos, {otro}', 'La próxima cae, {otro}'), same(CROSS)],
  iWon: IWON, iWonFirst: IWON, iWonAgain: IWON,
  youSoClose: [cheer('Justo a tiempo, {otro}'), defend('Por un pelo, {otro}. Por uno', 'Nos salvas la próxima, {otro}', 'Corriste bien, {otro}. Lo admito')],
  youWon: WON, youWonAgain: WON,
  stuck: [comfort('Entre dos pesa menos, {otro}'), same(CROSS)],
  youStuck: [mate('Eso tiene arreglo, {otro}', 'Lo cargamos a medias, {otro}', 'Guarda tu lástima, {otro}', 'Ya les tocará a ustedes, {otro}')],
  youHardLast: [mate('Eso ya pasó, {otro}', 'Mira esta ronda, {otro}, no la otra', 'Ahora viene lo bueno, {otro}')],
  youStreak: [defend('Y vamos por otra, {otro}', 'Buena suerte con eso, {otro}')],
  youWonLast: [proud('Y pensamos repetirla, {otro}')],
  youOpen: DOWN, youDownFast: DOWN, youDownSlow: DOWN, youDown: DOWN, youDownBefore: DOWN, youDownLight: DOWN, youDownLast: DOWN,
  ...Object.fromEntries(['late', 'lateOnce', 'lateLong'].map((id) => [id, [mate('Ya viene, {otro}. Ya viene', 'Lo bueno se hace esperar, {otro}', 'Tú mira tus cartas, {otro}', 'Yo le cuido el lugar, {otro}')]])),
  // Aquí el rival pica, pide cuentas o amenaza: la pareja sale a defender.
  pastBeatMe: [defend('Hoy trae refuerzos, {otro}', 'Otra vez será, {otro}')], pastIWon: [defend('Hoy no juega en solitario, {otro}')], pastStreak: [defend('Hoy la racha es de dos, {otro}')],
  youTake: [defend('Mira tus cartas, {otro}')], youUnload: [defend('Déjale vaciar la mano, {otro}')], youAddMine: [defend('En la mesa todo se usa, {otro}')], youAddMineAgain: [defend('Haberlo pensado antes, {otro}')],
  youDropJoker: [defend('Tiene su plan, {otro}. Creo', 'Tú preocúpate por el tuyo, {otro}')],
  exMate: [defend('Pues ahora juega conmigo, {otro}', 'Haber cuidado a tu pareja, {otro}')],

  // ── Lo que le dice su pareja a la persona ──
  helloMate: HELLO, againMate: HELLO, foeMate: HELLO,
  ourLead: [back('Falta mucho todavía, {otro}', 'Las ventajas se gastan, {otro}')], turnedMate: [back('Por un rato, {otro}', 'Eso se da vuelta otra vez, {otro}')],
  behind: [foe('Aquí los esperamos, {otro}', 'Primero hay que alcanzarnos, {otro}', 'La ventaja se cuida sola, {otro}', 'Vengan, vengan, {otro}')],
  mateDown: [back('Una bajada no es la ronda, {otro}', 'Los vi, {otro}. Los vi')], mateBoth: [back('Tranqui, {otro}. Todavía hay cartas')], bothDown: [back('Tranqui, {otro}. Todavía hay ronda')],
  mateDownFed: [{ by: 'fed', voice: ['downFedByOther:re'], lines: ['No me lo recuerdes, {otro}', 'Fue un descuido, {otro}. Uno'] }],
  mateOne: [back('Eso se oyó hasta acá, {otro}', 'Gracias por avisar, {otro}')], iOneMate: [back('Gracias por avisar, {otro}', 'Oí «una», {otro}. Qué lástima')],
  mateWon: [back('La próxima es de este lado, {otro}', 'Disfruten, {otro}. Es una')], iWonMate: [back('Bien, {otro}. No te acostumbres', 'Esa dolió, {otro}')], mateRun: [back('Ya se les acabará, {otro}', 'Una racha se corta, {otro}')],

  // ── Lo que se dicen los dos rivales ──
  helloTeams: [agree('Y la mejor es esta, {otro}'), mate('Eso lo decide la mesa, {otro}', 'Buena suerte a esa pareja, {otro}')],
  helloPal: [agree('Vamos, {otro}. Sin miedo', 'Yo te sigo, {otro}')], palReady: [agree('Vamos, {otro}', 'Ahí vemos, {otro}. Reparte')], palLead: [agree('Ni pienso aflojar, {otro}')],
  palBehind: [agree('En eso estoy, {otro}', 'Dame una buena mano y verás')], palTurned: [agree('Lo veo y no lo creo, {otro}')], palLast: [agree('Hasta el final, {otro}')],
  palFed: [{ by: 'actor', voice: [], lines: ['Yo no pregunto, {otro}. Recibo', 'Baja la voz, {otro}', 'Es que caigo bien, {otro}', 'A caballo regalado, {otro}…'] }],
  palDown: [{ by: 'actor', voice: ['palBack'], lines: ['Te espero abajo, {otro}', 'Apúrate, {otro}, que está bueno'] }], palBoth: [agree('A vaciar la mano, {otro}')], palOne: [agree('En eso estoy, {otro}', 'No me pongas nervios, {otro}')],
  palWon: [{ by: 'won', voice: ['palBack'], lines: ['La mitad es tuya, {otro}', 'Tú me cubriste, {otro}'] }], palRun: [agree('Y las que faltan, {otro}')],
  palStuck: [agree('Te debo una, {otro}', 'Gracias, {otro}. Ya la devuelvo')],
};
export const REPLIED = Object.keys(REPLIES);
/** Los ánimos, que son claves de las voces y no escenas. */
export const MOODS = [...new Set(Object.values(REPLIES).flat().flatMap((x) => x.voice ?? []))].filter((x) => !x.endsWith(':re'));

export const withReplies = (scenes) => scenes.map((scene) => (REPLIES[scene.id] ? {
  ...scene, answers: REPLIES[scene.id].flatMap((x) => (x.same ? (scene.answers ?? []).map((a) => ({ ...a, when: { ...a.when, ...x.when } })) : [x])),
} : scene));

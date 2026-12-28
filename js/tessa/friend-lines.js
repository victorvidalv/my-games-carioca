// Lo que dice Tessa cuando acompaña fuera del Tour: al recibir en el inicio, al terminar una partida y en sus conversaciones. Aquí sólo hay textos: cuál toca lo decide friend.js.
//   when   qué tiene que ser cierto (friend.js, FACTS); un par [desde, hasta] es un rango · pose: su retrato (POSES, en poses.js) · weight: cuánto importa
//   lines  sin suponer el género de nadie. {tu}: el nombre de la persona. Las que nombran algo que no viene al caso no salen
// Nunca cuenta cuántos días faltó alguien, no reta por perder y no pide que se juegue más.

export const WELCOME = [
  { id: 'primera', weight: 100, pose: 'bravo', when: { met: false }, lines: ['¡{tu}! Desde hoy te acompaño en todas las mesas, no sólo en el Tour.', 'Desde hoy te acompaño en todas las mesas, no sólo en el Tour.'] },
  { id: 'carta', weight: 30, pose: 'dedos', when: { letter: true }, lines: ['Te dejé una carta en el buzón. Es de las buenas.', 'Hay correo para ti, {tu}. Adivina de quién.', 'Escribí anoche. Está en el buzón, cuando quieras.'] },
  { id: 'manana', weight: 30, pose: 'grito', when: { days: 1 }, lines: ['Mañana paso por tu ciudad. ¡Ya tengo lista la maleta!', 'Mañana es sábado, {tu}. ¿Adivina quién llega?'] },
  { id: 'vuelta', weight: 60, pose: 'bravo', when: { away: 'long' }, lines: ['¡{tu}! Qué gusto verte. Te guardé la silla.', '¡Mira quién llegó! Justo estaba barajando.', 'Todo sigue donde lo dejaste. Yo también.', 'Qué bueno verte. Hoy partimos suave, sin apuro.'] },
  { id: 'dificil', weight: 26, pose: 'respira', when: { slump: true }, lines: ['Las últimas se pusieron difíciles. Hoy jugamos por gusto.', '¿Y si partimos con un Solitario? Ahí nadie se nos adelanta.', 'Traje cartas nuevas y cero recuerdos. ¿Partimos?'] },
  { id: 'racha', weight: 24, pose: 'silencio', when: { streak: [3, 99] }, lines: ['Van {n} seguidas. Yo no digo nada, para no espantar la suerte.', '¡{n} seguidas! Los de la mesa ya me preguntan por ti.'] },
  { id: 'gano', weight: 16, pose: 'confio', when: { won: true }, lines: ['La última vez le ganaste a {quien}. Me duró la sonrisa hasta hoy.', '{quien} todavía habla de la última partida. Bajito, eso sí.', 'Me acordé de cómo terminó la última. ¿Otra así?'] },
  { id: 'perdio', weight: 16, pose: 'confio', when: { won: false, slump: false }, lines: ['{quien} se llevó la última. ¿Revancha, o cambiamos de mesa?', 'La última fue de {quien}. La próxima no tiene dueño.'] },
  { id: 'cuenta', weight: 18, pose: 'dedos', when: { beaten: [3, 999] }, lines: ['Tengo anotadas {veces} victorias tuyas contra {rival}. No se lo cuentes.', 'Le has ganado {veces} veces a {rival}. Lo llevo en la libreta.'] },
  { id: 'dias', weight: 18, pose: 'bravo', when: { run: [2, 999] }, lines: ['Van {dias} días seguidos con el solitario del día. Me encanta esa costumbre.'] },
  { id: 'tour', weight: 12, pose: 'grito', when: { trip: true }, lines: ['En el Tour nos espera {ciudad}. Cuando quieras, partimos.', 'Ya averigüé dónde se come rico en {ciudad}. Cuando quieras, vamos.'] },
  { id: 'temprano', weight: 14, pose: 'respira', when: { hour: 'morning' }, lines: ['¡Buenos días, {tu}! Algo rico para tomar y una partida: así parto yo.', 'Buenos días. Todavía estoy bostezando, pero ya barajé.'] },
  { id: 'noche', weight: 14, pose: 'respira', when: { hour: 'night' }, lines: ['Buenas noches, {tu}. Una partida tranquila cierra bien el día.', 'Buenas noches. A esta hora las cartas hablan más bajito.'] },
  { id: 'desvelo', weight: 30, pose: 'silencio', when: { hour: 'late' }, lines: ['¿Tampoco tienes sueño? Juguemos bajito.', 'A esta hora la mesa es toda nuestra. Shhh.'] },
  { id: 'perro', weight: 13, pose: 'ojos', when: { dog: true }, lines: ['Comodín se durmió sobre el mazo. Dale un minutito.', 'Comodín te estaba esperando. Movió la cola antes que yo.', 'Escondí el joker. Comodín lo está buscando.'] },
  { id: 'conocidas', weight: 12, pose: 'confio', when: { trust: 3 }, lines: ['Con todo lo que hemos jugado, esta silla ya tiene mi forma.', 'Ya ni pregunto dónde sentarme. Al lado tuyo, como siempre.', 'Llegaste, {tu}. Ahora sí empieza la partida.'] },
  { id: 'amigas', weight: 11, pose: 'bravo', when: { trust: 2 }, lines: ['Me estoy acostumbrando a esta mesa, {tu}. Eso es bueno.', 'Hoy traje mi propia taza. Señal de que me quedo.'] },
  { id: 'siempre', weight: 8, pose: 'confio', when: {}, lines: ['Aquí estoy, {tu}. ¿Por dónde partimos?', 'La mesa está lista. Tú eliges.', '¿A qué jugamos? Yo me acomodo.', 'Qué bueno verte. Ya estaba hablando sola.', 'Barajé tres veces. A la cuarta se me cayeron todas.', 'Elige tú, {tu}. Yo aplaudo donde sea.', 'Me puse los calcetines de la suerte. Por si acaso.', 'Mi gata votó por jugar. Yo también.', 'Traje galletas. Las migas no son mías.', 'Hoy tengo un buen presentimiento. Ayer también tenía.', 'Conté el mazo: está completo. Podemos partir.', 'Guardé el paraguas y saqué las cartas. Mucho mejor.', 'Hoy vengo de pura espectadora. Bueno, casi.', 'Juega a tu ritmo. De los nervios me encargo yo.'] },
];

/** Al terminar una partida, en el podio. */
export const FAREWELL = [
  { id: 'revancha', weight: 40, pose: 'grito', when: { won: true, before: true }, lines: ['La vez pasada ganó {quien}. ¡Hoy te tocaba a ti!', '¡Revancha cobrada, {tu}! {quien} ya lo sabe.'] },
  { id: 'racha', weight: 30, pose: 'asombro', when: { won: true, streak: [3, 99] }, lines: ['¡{n} seguidas! Ya me quedé sin uñas.', '¡{n} al hilo, {tu}! Yo sigo sentada aquí, por si es cábala.'] },
  { id: 'gana', weight: 10, pose: 'bravo', when: { won: true }, lines: ['¡Lo vi todo desde aquí y todavía estoy saltando!', 'Ésta la anoto con lápiz grueso.', '¡Así, {tu}! Me dolieron las manos de tanto aplaudir.', 'Qué linda partida. Y qué lindo final.'] },
  { id: 'dificil', weight: 40, pose: 'respira', when: { won: false, slump: true }, lines: ['Han venido difíciles, {tu}. Las cartas cambian; yo sigo en esta silla.', 'Otra que no quiso. Nos reímos de {quien} y barajamos de nuevo.', 'Hay días en que las cartas andan de malas. Contigo no es la cosa.'] },
  { id: 'cerro', weight: 24, pose: 'confio', when: { won: false, closed: [2, 99] }, lines: ['Cerraste {rondas} rondas. Eso no te lo quita nadie.', 'Ganó {quien}, pero las {rondas} rondas que cerraste fueron mis favoritas.'] },
  { id: 'cerca', weight: 20, pose: 'unas', when: { won: false, place: 2 }, lines: ['Segundo lugar, y yo sin uñas. ¡Qué partida!', 'Quedaste ahí mismo, {tu}. La sufrí contigo.'] },
  { id: 'pierde', weight: 10, pose: 'respira', when: { won: false }, lines: ['Ésta no quiso. La que viene la miramos con otra cara.', 'Se la llevó {quien}. Nosotros nos llevamos las ganas.', 'No importa, {tu}. Lo pasé bien igual, y eso también cuenta.'] },
];

/**
 * Lo que pregunta cuando se la toca: una cosa por día, corta y sin respuesta mala. id: no se cambia, queda guardado.
 *   replies  { id, text: lo que se le contesta, mood: su cara al oírlo (LOOKS, en poses.js; si no dice, 'pulgar'), back: lo que dice ella al tiro, later: con qué lo recuerda otro día }
 */
export const TALKS = [
  { id: 'dia', again: true, text: '¿Cómo va tu día?', replies: [
    { id: 'bien', mood: 'gana', text: 'Muy bien', back: '¡Qué bueno! Se nota desde aquí. Entonces hoy jugamos con todo.', later: 'La otra vez tu día iba muy bien. Ojalá hoy también.' },
    { id: 'normal', mood: 'abrazo', text: 'Más o menos', back: 'Gracias por contarme. Aquí nadie tiene apuro: barajamos y vemos qué sale.', later: 'La otra vez tu día andaba más o menos. Espero que hoy venga mejor.' },
    { id: 'sueno', mood: 'abrazo', text: 'Con sueño', back: 'Entonces algo tranquilo. Yo bajo la voz.', later: '¿Descansaste? La otra vez andabas con sueño.' }] },
  { id: 'tomar', text: 'Voy a preparar algo caliente. ¿Qué te sirvo?', replies: [
    { id: 'te', text: 'Un té', back: 'Un té para ti, un café para mí. Y las cartas lejos de las tazas.', later: 'Te tengo listo el té. Las cartas, lejos de la taza.' },
    { id: 'cafe', text: 'Un café', back: '¡Otra de las mías! Dos cafés, y cuidado con los nervios en la última ronda.', later: 'Dos cafés, como nos gusta. ¿Partimos?' },
    { id: 'agua', text: 'Un vasito de agua', back: 'Agua, entonces. Es lo más sensato que se ha dicho en esta mesa.', later: 'Tu vasito de agua está servido. Yo voy por mi segundo café.' }] },
  { id: 'joker', text: 'Te sale un joker al empezar. ¿Qué cara pones?', replies: [
    { id: 'poker', text: 'Ninguna, ni pestañeo', back: 'Qué envidia. Yo sonrío tanto que se bajan todos.', later: 'Me acuerdo de tu cara de joker: ni un pestañeo. Estoy practicando.' },
    { id: 'risa', text: 'Se me nota altiro', back: '¡A mí también! Tendríamos que jugar con lentes oscuros.', later: 'Traje lentes oscuros, por si a las dos nos sale un joker.' },
    { id: 'susto', text: 'Me da miedo gastarlo mal', back: 'A mí me pasó una vez. El joker me perdonó.', later: 'Hoy, si sale un joker, ningún miedo. Yo cruzo los dedos.' }] },
  { id: 'musica', text: '¿Cartas con música o en silencio?', replies: [
    { id: 'musica', text: 'Con música', back: '¡Eso! Yo llevo el ritmo con el pie. Dime si molesta.', later: 'Hoy también con música, ¿cierto? Ya estoy moviendo el pie.' },
    { id: 'silencio', text: 'En silencio', back: 'Me gusta. Así se escucha hasta cuando alguien se pone nervioso.', later: 'Shhh. Me acuerdo de que te gusta jugar en silencio.' },
    { id: 'depende', text: 'Según el día', back: 'La mejor respuesta. Entonces cada día lo decides tú.', later: '¿Hoy es día de música o de silencio? Tú mandas.' }] },
  { id: 'perro', when: { dog: true }, text: 'Comodín se subió a la silla del lado. ¿Lo bajo?', replies: [
    { id: 'queda', text: 'Déjalo ahí', back: 'Ya te escuchó. Ahora no lo baja nadie.', later: 'Comodín ya está en su silla. Desde que lo dejaste, dice que es suya.' },
    { id: 'juega', text: 'Que juegue', back: 'Le repartí. Ya se comió un tres de trébol.', later: 'Comodín pregunta si hoy le reparten. Prometió no comerse nada.' },
    { id: 'baja', text: 'Mejor bájalo', back: 'Bajó, pero dejó la pata encima. Está negociando.', later: 'Hoy Comodín se sentó en el suelo, muy digno. Te está mirando.' }] },
];
/** Si ya se conversó hoy, o no queda nada nuevo que preguntar. */
export const TALKED = ['Yo sigo aquí. ¿Jugamos?', 'Anda tranquila la mesa. ¿Le damos?', 'Contigo se conversa rico. ¿Una partida?'];

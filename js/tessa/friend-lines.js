// Lo que dice Tessa los sábados según lo que de verdad ha pasado en el juego: en el inicio, si se lo vuelve a abrir, y al terminar una partida. La historia de cada sábado está en saturdays.js. Aquí sólo hay textos: cuál toca lo decide friend.js.
//   when   qué tiene que ser cierto (friend.js, fits); un par [desde, hasta] es un rango · pose: su retrato (POSES, en poses.js) · weight: cuánto importa
//   lines  sin suponer el género de nadie. {tu}: el nombre de la persona. Las que nombran algo que no viene al caso no salen
// Nunca cuenta cuántos días faltó alguien, no reta por perder y no pide que se juegue más.

export const WELCOME = [
  { id: 'carta', weight: 30, pose: 'dedos', when: { letter: true }, lines: ['Te dejé una carta en el buzón. Es de las buenas.', 'Hay correo para ti, {tu}. Adivina de quién.', 'Mira el buzón cuando quieras. Me esmeré con la letra.'] },
  { id: 'dificil', weight: 26, pose: 'respira', when: { slump: true }, lines: ['Las últimas se pusieron difíciles. Hoy jugamos por gusto.', '¿Y si partimos con un Solitario? Ahí nadie se nos adelanta.', 'Traje cartas nuevas y cero recuerdos. ¿Partimos?'] },
  { id: 'racha', weight: 24, pose: 'silencio', when: { streak: [3, 99] }, lines: ['Van {n} seguidas. Yo no digo nada, para no espantar la suerte.', '¡{n} seguidas! Los de la mesa ya me preguntan por ti.'] },
  { id: 'gano', weight: 16, pose: 'confio', when: { won: true }, lines: ['La última vez le ganaste a {quien}. Me dura la sonrisa.', '{quien} todavía habla de la última partida. Bajito, eso sí.', 'Me acordé de cómo terminó la última. ¿Otra así?'] },
  { id: 'perdio', weight: 16, pose: 'confio', when: { won: false, slump: false }, lines: ['{quien} se llevó la última. ¿Revancha, o cambiamos de mesa?', 'La última fue de {quien}. La próxima no tiene dueño.'] },
  { id: 'cuenta', weight: 18, pose: 'dedos', when: { beaten: [3, 999] }, lines: ['Tengo anotadas {veces} victorias tuyas contra {rival}. No se lo cuentes.', 'Le has ganado {veces} veces a {rival}. Lo llevo en la libreta.'] },
  { id: 'dias', weight: 18, pose: 'bravo', when: { run: [2, 999] }, lines: ['Van {dias} días seguidos con el solitario del día. Me encanta esa costumbre.'] },
  { id: 'tour', weight: 12, pose: 'grito', when: { trip: true }, lines: ['En el Tour nos espera {ciudad}. Cuando quieras, partimos.', 'Ya averigüé dónde se come rico en {ciudad}. Cuando quieras, vamos.'] },
  { id: 'temprano', weight: 14, pose: 'respira', when: { hour: 'morning' }, lines: ['¡Buenos días, {tu}! Algo rico para tomar y una partida: así parto yo.', 'Buenos días. Todavía estoy bostezando, pero ya barajé.'] },
  { id: 'noche', weight: 14, pose: 'respira', when: { hour: 'night' }, lines: ['Buenas noches, {tu}. Una partida tranquila cierra bien el día.', 'Buenas noches. A esta hora las cartas hablan más bajito.'] },
  { id: 'cercania', weight: 12, pose: 'confio', when: { trust: 3 }, lines: ['Con todo lo que hemos jugado, esta silla ya tiene mi forma.', 'Ya ni pregunto dónde sentarme. Al lado tuyo, como siempre.', 'Llegaste, {tu}. Ahora sí empieza la partida.'] },
  { id: 'costumbre', weight: 11, pose: 'bravo', when: { trust: 2 }, lines: ['Me estoy acostumbrando a esta mesa, {tu}. Eso es bueno.', 'Toda la semana estuve esperando el sábado.'] },
  { id: 'siempre', weight: 8, pose: 'confio', when: {}, lines: ['Aquí estoy, {tu}. ¿Por dónde partimos?', 'La mesa está lista. Tú eliges.', '¿A qué jugamos? Yo me acomodo.', 'Qué bueno verte. Ya estaba hablando sola.', 'Barajé tres veces. A la cuarta se me cayeron todas.', 'Elige tú, {tu}. Yo aplaudo donde sea.', 'Tengo un buen presentimiento. Ayer también tenía.', 'Conté el mazo: está completo. Podemos partir.', 'Juega a tu ritmo. De los nervios me encargo yo.'] },
];

/** Al terminar una partida: en el podio, en el cuadro del Torneo y en el Solitario. */
export const FAREWELL = [
  { id: 'revancha', weight: 40, pose: 'grito', when: { won: true, before: true }, lines: ['La vez pasada ganó {quien}. ¡Hoy te tocaba a ti!', '¡Revancha cobrada, {tu}! {quien} ya lo sabe.'] },
  { id: 'racha', weight: 30, pose: 'asombro', when: { won: true, streak: [3, 99] }, lines: ['¡{n} seguidas! Ya me quedé sin uñas.', '¡{n} al hilo, {tu}! Yo sigo sentada aquí, por si es cábala.'] },
  { id: 'gana', weight: 10, pose: 'bravo', when: { won: true }, lines: ['¡Lo vi todo desde aquí y todavía estoy saltando!', 'Ésta la anoto con lápiz grueso.', '¡Así, {tu}! Me dolieron las manos de tanto aplaudir.', 'Qué linda partida. Y qué lindo final.'] },
  { id: 'dificil', weight: 40, pose: 'respira', when: { won: false, slump: true }, lines: ['Han venido difíciles, {tu}. Las cartas cambian; yo sigo en esta silla.', 'Otra que no quiso. Nos reímos de {quien} y barajamos de nuevo.', 'Hay días en que las cartas andan de malas. Contigo no es la cosa.'] },
  { id: 'cerro', weight: 24, pose: 'confio', when: { won: false, closed: [2, 99] }, lines: ['Cerraste {rondas} rondas. Eso no te lo quita nadie.', 'Ganó {quien}, pero las {rondas} rondas que cerraste fueron mis favoritas.'] },
  { id: 'cerca', weight: 20, pose: 'unas', when: { won: false, place: 2, seats: [3, 4] }, lines: ['Segundo lugar, y yo sin uñas. ¡Qué partida!', 'Quedaste ahí mismo, {tu}. La sufrí contigo.'] },
  { id: 'pierde', weight: 10, pose: 'respira', when: { won: false }, lines: ['Ésta no quiso. La que viene la miramos con otra cara.', 'Se la llevó {quien}. Nosotros nos llevamos las ganas.', 'No importa, {tu}. Lo pasé bien igual, y eso también cuenta.'] },
];

/** Si se la toca y ya preguntó y ya contó lo de hoy. */
export const TALKED = ['Yo sigo aquí. ¿Jugamos?', 'Anda tranquila la mesa. ¿Le damos?', 'Contigo se conversa rico. ¿Una partida?'];

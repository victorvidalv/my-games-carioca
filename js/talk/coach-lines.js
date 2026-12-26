// Lo que puede decir Tessa, por momento. Aquí sólo hay textos: cuál toca lo decide coach.js, y los de cada ciudad están en cities.js.
//   mood   su expresión (ui/tessa.js) · when: qué tiene que pasar; un par [desde, hasta] es un rango. Van de lo más llamativo a lo más general
//   lines  sin suponer el género de nadie. {tu}: el nombre de la persona; si no lo puso, esas no salen. Las que nombran algo que no viene al caso tampoco
//   must   es la noticia del día: se dice aunque la fecha anterior haya sido lo mismo. En lo demás, no se habla dos fechas seguidas de lo mismo
// En las listas de pares, cada uno es [expresión, texto].
// Para sumar, basta agregar líneas donde corresponda: tests/coach.test.js avisa si algo no se puede decir, si sale largo o si jugando varios tours se repite.

/** Al llegar a la primera ciudad. again: ya jugaron otro tour. */
export const FIRST = [
  { mood: 'hola', when: { again: false }, lines: [
    '¡{tu}, llegaste! Soy Tessa, tu coach y tu hincha número uno. Son quince ciudades, y partimos aquí, en {ciudad}.',
    '¡Llegaste! Soy Tessa, tu coach y tu hincha número uno. Son quince ciudades, y partimos aquí, en {ciudad}.'] },
  { mood: 'hola', when: {}, lines: [
    '¡{tu}! ¿Otra vuelta al mundo? No desarmé la maleta, por si acaso. ¡{ciudad} otra vez!',
    '¡Volvimos! Mismas quince ciudades, otra tabla y la misma hincha. Hola de nuevo, {ciudad}.',
    '¡{tu}, qué ganas tenía! El tour anterior ya es historia. Aquí, en {ciudad}, todos parten de cero.',
    '¡{ciudad}, otra vez tú! Y otra vez {tu}, que es lo importante.',
    'Le dije a todo el mundo que ibas a volver, {tu}. Bueno, a mi gata. ¡Partimos en {ciudad}!',
    '¡{tu}! Llegué a {ciudad} tres horas antes. Es que te guardé la silla.',
    'Quince ciudades de nuevo, {tu}. Las conozco, y ni así se me quita el cosquilleo.'] },
];

/** Al llegar a las demás: qué quedó de la ciudad anterior ({antes}), según el lugar que sacó ahí. {medio}: avión, barco o tren. */
export const ARRIVE = {
  1: [
    ['gana', '¡{tu}! Todavía me duran los gritos de {antes}. Guardé un poquito de voz para {ciudad}.'],
    ['punta', 'Ganaste en {antes} y vine todo el viaje contándoselo a quien se sentó al lado. ¡Bienvenida sea {ciudad}!'],
    ['hola', '¡{ciudad}! Dormí con la libreta abrazada. ¡Qué partida la de {antes}, {tu}!'],
    ['gana', 'En el {medio} me preguntaron si vi a quien ganó en {antes}. ¡Dije que sí, que voy contigo!'],
    ['hola', '¡{tu}, llegamos a {ciudad}! Traigo de {antes} tres puntos y cero uñas.'],
    ['punta', 'Lo de {antes} no fue suerte. Fue buena mano y mejor cabeza. Ahora, {ciudad}.'],
    ['hola', '{ciudad} nos espera. Y después de {antes}, te aseguro que nos espera con cuidado.'],
    ['gana', 'Ya le puse una estrella a la página de {antes}. ¿Le ponemos otra a {ciudad}?'],
    ['pulgar', 'Tres puntos en {antes} y dormiste como un tronco, {tu}. Yo no, yo repasé cada jugada. ¡{ciudad}!'],
    ['hola', '¡Mira, {ciudad}! Con lo de {antes} en el bolsillo se ve hasta más linda.'],
    ['punta', 'En {antes} aplaudí de pie. Me siento un ratito, {tu}, y en {ciudad} empiezo otra vez.'],
    ['gana', 'Le mandé una postal a mi mamá desde {antes}: «Ganamos». Ya compré la de {ciudad}.'],
    ['hola', 'Bienvenida a {ciudad} la victoria de {antes}, que viajó con nosotros y ni pagó pasaje.'],
    ['pulgar', '¿Sabes qué soñé en el {medio}? Lo mismo que pasó en {antes}, pero en {ciudad}.'],
    ['consejo', 'Lo de {antes} fue precioso, {tu}. Hoy todos en {ciudad} lo saben, así que nada de confiarse.'],
    ['gana', '¡{ciudad}, abran paso! Que viene quien ganó en {antes}. Perdón, me emocioné.'],
    ['hola', 'Dejé la voz en {antes} y las uñas en el {medio}. A {ciudad} llego entera de ánimo.'],
    ['punta', 'Ganar en {antes} estuvo muy bien. ¿Sabes qué estaría mejor, {tu}? {ciudad}.'],
    ['pulgar', 'Hice la cuenta de lo de {antes}: tres puntos, cuatro saltos y una silla rota. ¡A {ciudad}!'],
    ['hola', '{ciudad}, {tu}. Respira. Ese aire de confianza lo trajiste de {antes}.'],
    ['gana', 'Guardé el lápiz con que anoté lo de {antes}. Es de la suerte. Hoy escribe en {ciudad}.'],
    ['punta', 'En {antes} jugaste tan bien que se me olvidó respirar. En {ciudad} voy a practicar.'],
  ],
  2: [
    ['hola', 'De {antes} nos trajimos un punto. No llena la maleta, pero tampoco la deja vacía. ¡Hola, {ciudad}!'],
    ['consejo', 'En {antes} te faltó poquito, {tu}. En {ciudad} vamos por los tres.'],
    ['libreta', 'Repasé lo de {antes} todo el viaje. Un punto, y dos ideas nuevas. Estamos en {ciudad}.'],
    ['hola', '¡{ciudad}, {tu}! Un punto en {antes} y aquí seguimos, con los zapatos puestos.'],
    ['decidida', 'Segundo lugar en {antes}. Me sirvió para dormir, no para soñar. ¡Vamos, {ciudad}!'],
    ['pulgar', 'Un punto de {antes} no hace ruido, pero suma. {ciudad}, aquí venimos por más.'],
    ['consejo', 'En {antes} estuviste a una carta, {tu}. Una. En {ciudad} esa carta llega.'],
    ['hola', '¡Llegamos a {ciudad}! Lo de {antes} ya lo guardé: un punto, doblado con cuidado.'],
    ['libreta', 'Escribí en {antes}: «Segundo. Bien. Casi». Hoy en {ciudad} quiero borrar el «casi».'],
    ['decidida', 'Lo de {antes} tuvo gusto a poco, ¿verdad, {tu}? Perfecto. Con hambre se juega mejor. {ciudad}.'],
    ['hola', 'Buenos días desde {ciudad}. El punto de {antes} viajó en primera clase, a mi lado.'],
    ['pulgar', 'Pensé en {antes} mirando por la ventana del {medio}. Jugaste bien, {tu}. En {ciudad}, mejor.'],
    ['consejo', 'De {antes} aprendí algo: salir segundo también se practica. Pero hoy, en {ciudad}, practiquemos lo otro.'],
    ['decidida', 'En {antes}, un punto. En {ciudad} quedan tres sobre la mesa, y nadie les puso nombre.'],
  ],
  3: [
    ['animo', '{antes} ya quedó atrás. En {ciudad} nadie sabe lo que pasó, y yo no pienso contarlo.'],
    ['hola', '¡Arriba, {tu}! Ciudad nueva, cartas nuevas. Lo de {antes} lo dejé en el {medio}.'],
    ['decidida', 'De {antes} no me traje puntos, me traje ganas. ¿Se nota, {ciudad}?'],
    ['animo', 'No dormí pensando en {antes}, {tu}. Y a las cuatro de la mañana lo entendí: en {ciudad} nos toca.'],
    ['consejo', '¿Mal día en {antes}? Sí. ¿Se acabó? Mira por la ventana: es {ciudad}.'],
    ['animo', 'Lo de {antes} dolió, {tu}. Te traje algo rico para el camino. ¿Mejor? Ya estamos en {ciudad}.'],
    ['decidida', 'Arranqué la hoja de {antes}, hice un avioncito y lo tiré. No me mires así. ¡{ciudad}!'],
    ['hola', '{ciudad}, y el marcador de hoy en blanco. Lo que pasó en {antes} no juega.'],
    ['animo', 'Todo el mundo pierde en alguna ciudad, {tu}. A ti ya te pasó: fue {antes}. Listo. {ciudad}.'],
    ['consejo', 'Miré de nuevo lo de {antes}. Jugaste mejor de lo que dice el papel. En {ciudad} que se note.'],
    ['decidida', 'Las cartas de {antes} se quedaron en {antes}. Las de {ciudad} todavía no saben quién eres. Cuéntales.'],
    ['pulgar', 'Hay una buena noticia, {tu}: después de {antes}, cualquier cosa es subir. ¡Hola, {ciudad}!'],
    ['animo', 'Vi que venías callándote en el {medio}. Está bien. Pero en {ciudad} te quiero escuchar, ¿ya?'],
    ['decidida', 'Me puse los calcetines de la suerte. En {antes} se me olvidaron. {ciudad}, esto es en serio.'],
  ],
};

/** Por qué fijarse en ese rival. Los hechos son los de preview.js, con `past`: cómo le fue a la persona contra él en el tour anterior. */
export const WATCH = [
  { mood: 'consejo', when: { played: 0 }, lines: ['Empecemos por {quien}.', 'Primer nombre de la libreta: {quien}.', 'Hoy se sienta contigo {quien}.', 'El primer rival tiene nombre: {quien}.', 'Partimos fuerte: te toca {quien}.'] },
  { mood: 'alerta', must: true, when: { leader: true }, lines: ['¡Hoy te toca {quien}, que va primero!', '¡{quien} va en la punta! Ganarle hoy aprieta la tabla.', 'Mira quién viene: {quien}, primer lugar.', 'Hoy se sienta contigo quien manda en la tabla: {quien}.', '{quien} va primero, y hoy tiene que mirarte a la cara.', 'Respira hondo: es {quien}, primer lugar.'] },
  { mood: 'alerta', when: { run: [3, 14] }, lines: ['¡Cuidado con {quien}, lleva {n} fechas seguidas ganando!', '{quien} trae {n} triunfos al hilo. ¡Alguien tiene que cortarlos!', 'Nadie frena a {quien} hace {n} fechas. ¿Y si eres tú?', '{quien} no conoce otra cosa que ganar hace {n} fechas. ¡Presentémosle!', 'Van {n} seguidas de {quien}. Todas las rachas terminan en alguna mesa.'] },
  { mood: 'libreta', when: { past: 'lost' }, lines: ['¿Te acuerdas de {quien}? El tour pasado te ganó. ¡Revancha!', 'El tour pasado {quien} salió mejor que tú. ¡Hoy no!', 'Tengo a {quien} subrayado desde el tour pasado. Le debemos una.', 'Vuelve {quien}, que el tour pasado celebró en tu mesa.', 'Hoy hay cuenta pendiente: {quien} te dejó atrás el tour pasado.'] },
  { mood: 'libreta', when: { past: 'won' }, lines: ['A {quien} ya le ganaste en el tour pasado. ¡Otra vez!', 'Tengo anotado que el tour pasado le ganaste a {quien}.', '{quien} viene por la revancha: el tour pasado le ganaste tú.', 'A {quien} ya le conoces el juego: el tour pasado quedó detrás de ti.', 'El tour pasado pudiste con {quien}. No se le ha olvidado.'] },
  { mood: 'nervios', when: { gap: 0 }, lines: ['¡{quien} tiene tus mismos puntos! Hoy se separan.', 'Tú y {quien} van iguales. ¡Que hoy se note la diferencia!', 'Vas igual que {quien} en la tabla. ¡A despegarse!', 'Mismos puntos que {quien}. Esta mesa vale doble, te lo digo yo.', '{quien} y tú, iguales en la tabla. Mañana, no.'] },
  { mood: 'nervios', when: { above: false, gap: [1, 3] }, lines: ['{quien} te sigue a {puntos}. ¡No le des aire!', '¡Tienes a {quien} detrás, a {puntos}!', 'Ese lugar es tuyo, y {quien} lo quiere: está a {puntos}.', 'Miré la tabla: {quien} viene a {puntos} de ti.', 'Escucho pasos, y son de {quien}, a {puntos}.', '{quien} está a {puntos} de alcanzarte. Hoy, ni un regalo.', 'Con {quien} a {puntos}, hoy no se bota nada sin mirar.'] },
  { mood: 'consejo', when: { above: true, gap: [1, 3] }, lines: ['{quien} te lleva {puntos}. ¡Hoy se puede!', '¡Tienes a {quien} a la vista, a {puntos}!', 'Si alcanzamos a {quien}, que está a {puntos}, salto de la silla.', '{quien} está a {puntos}. ¡Ganarle hoy es quedar más cerca!', 'Te separan {puntos} de {quien}. Eso, en una mesa, es nada.', '{quien} va justo delante, a {puntos}. Que sienta que llegas.', 'Marqué a {quien} con rojo: te lleva {puntos}.'] },
  { mood: 'consejo', when: { lastPlace: 1 }, lines: ['{quien} viene de ganar y llega con confianza.', 'Ojo con {quien}, que ganó la fecha pasada.', '{quien} anda feliz: ganó su última mesa.', 'Todavía están aplaudiendo la última de {quien}.', '{quien} ganó hace poquito y quiere repetir. Yo también quiero, pero contigo.', 'Vi ganar a {quien} la fecha pasada. Tomé nota de todo.'] },
  { mood: 'libreta', when: { dry: [4, 14] }, lines: ['{quien} no gana hace {n} fechas y va a querer desquitarse.', 'Hace {n} fechas que {quien} no gana. ¡No le regales esta!', '{quien} lleva {n} sin ganar. Con hambre se juega distinto, cuidado.', 'Van {n} fechas y {quien} nada. Que siga la cuenta.'] },
  { mood: 'consejo', when: { above: true }, lines: ['Hoy fíjate en {quien}, que va {lugar}.', 'De los dos, {quien} es quien va más arriba: {lugar}.', 'Mi preocupación de hoy es {quien}, que va {lugar}.', '{quien} va {lugar} en la tabla. ¡A bajarle los humos!', 'Si algo se complica hoy, va a ser por {quien}, que va {lugar}.', '{quien}, {lugar} en la tabla. Se lo ha ganado, así que respeto. Pero poquito.', 'Hoy apunta a {quien}: va {lugar} y te lleva ventaja.'] },
  { mood: 'libreta', when: {}, lines: ['De los dos, me preocupa más {quien}.', 'Miré jugar a {quien}.', 'Tengo una página entera sobre {quien}.', 'Yo no perdería de vista a {quien}.', 'Hoy mi dato es sobre {quien}.', 'Hablemos de {quien}.', 'Le tomé apuntes a {quien}.', 'Anoche estudié a {quien}.', 'Ya vi a {quien} calentando los dedos.', 'Hay algo de {quien} que te va a servir.', 'Pregunté por {quien} en todas partes.', '{quien} tiene una costumbre, y la descubrí.', 'Te cuento un secreto de {quien}.', 'Sobre {quien} llené dos hojas.', 'Me senté detrás de {quien} una partida entera.', 'Con {quien}, un detalle.'] },
];

/** Del otro rival, más corto. */
export const ALSO = [
  { mood: 'alerta', when: { run: [3, 14] }, lines: ['Y {quien} lleva {n} seguidas, así que ahí tampoco hay descanso.', '¿Y al otro lado? {quien}, con {n} al hilo. ¡Qué mesa nos tocó!', 'Y por si faltaba algo, {quien} viene con {n} seguidas.'] },
  { mood: 'libreta', when: { past: 'lost' }, lines: ['Y a {quien} le debemos una del tour pasado.', 'Y {quien} te ganó en el tour pasado. No se me olvida.', 'Al otro lado, {quien}: el tour pasado pudo más. Hoy no.'] },
  { mood: 'libreta', when: { past: 'won' }, lines: ['Y a {quien} ya le ganaste en el tour pasado: algo se acordará.', 'Y {quien} todavía piensa en la mesa que le ganaste el tour pasado.', 'También está {quien}. El tour pasado quedó detrás de ti.'] },
  { mood: 'consejo', when: { lastPlace: 1 }, lines: ['Y {quien} ganó su última mesa, por si te aburrías.', '{quien} viene de ganar.', 'Y {quien} llega con una victoria fresquita.', 'Al otro lado, {quien}, que ganó la fecha pasada.', '¿Y {quien}? Ganó su última mesa. Atención ahí.'] },
  { mood: 'consejo', when: {}, lines: ['¿Y {quien}?', 'Y a {quien} tampoco le quites los ojos.', 'Al otro lado se sienta {quien}.', 'De {quien} también tengo algo.', 'Y ojo con {quien}, que no vino de adorno.', '{quien} va a querer pasar sin que lo notes.', 'Falta {quien}.', 'Página siguiente: {quien}.', 'Y completa la mesa {quien}.', 'La otra silla es de {quien}.', 'Con {quien}, otro cuento.', 'Y no me olvido de {quien}.', '{quien} parece tranquilidad pura. Parece.', 'Ahora {quien}, cortito.', 'Y si miras al frente, {quien}.', 'De {quien} me contaron una cosa.', 'Lo de {quien} es distinto.', 'Y guarda un ojo para {quien}.'] },
];

/** Lo que está en juego, si hay algo que contar. {quedan}: cuántas fechas. second: ya terminaron otro tour, y la libreta de la abuela está completa. */
export const STAKE = [
  { mood: 'decidida', when: { last: true, meLeader: true, second: false }, lines: ['La abuela dejó la última página en blanco, {tu}. Vas en la punta. Anda a escribirla.', 'Queda una página en blanco y vas en primer lugar. No sé qué escribir todavía. Dímelo tú.'] },
  { mood: 'decidida', when: { last: true, meLeader: true }, lines: ['Queda una partida y vas en la punta. Respira. Yo ya no puedo.', 'Quince ciudades para llegar así, {tu}: en la punta y con una por jugar. Disfrútala.', 'Vas en la punta y es la última. Todo lo que tenía que decirte ya te lo dije. Bueno, casi: ¡vamos!'] },
  { mood: 'decidida', when: { last: true, reach: true }, lines: ['Una partida, {tu}. Una. La punta está a tu alcance, y yo te creo capaz.', 'Aquí se decide todo. Si ganas, puedes terminar arriba de los treinta y dos.', 'Si hoy ganas, el tour puede ser tuyo. Lo digo bajito para no asustarlo.', 'La punta está a una buena mesa, {tu}. ¿Te das cuenta? Yo no.'] },
  { mood: 'decidida', when: { last: true, podium: true }, lines: ['La última, {tu}. El podio está ahí, y una buena mesa te puede subir.', 'Queda una, y con ella puedes entrar entre los tres primeros.', 'Hoy se reparte el podio, y tú tienes boleto. Úsalo.'] },
  { mood: 'decidida', when: { last: true }, lines: ['La última, {tu}. Pase lo que pase, nadie me quita estas quince ciudades contigo.', 'Es la última. Juguémosla como si fuera la primera.', 'No vengo a mirar la tabla, {tu}. Vengo a verte ganar una más. La última.', 'Queda una sola. Que se acuerden de esta mesa.'] },
  { mood: 'decidida', when: { played: [11, 13], meLeader: true }, lines: ['Quedan {quedan} fechas y vas en la punta. No mires la tabla: mírame a mí. Bueno, mira las cartas.', 'Vas en la punta con {quedan} por jugar. Me tiemblan las manos, y ni siquiera juego.', '{quedan} fechas y nadie arriba de ti, {tu}. Yo no dije nada. No quiero tentar a la suerte.', 'Desde la punta se ve todo, {tu}. También se ve quiénes vienen. Quedan {quedan}.', 'Todos hablan de ti en el pasillo. Me hice la distraída y escuché todo. Quedan {quedan}.'] },
  { mood: 'decidida', when: { played: [11, 13], race: true }, lines: ['Quedan {quedan}, y la punta está ahí mismo. Esto ya no es un paseo, {tu}: es una persecución.', 'Con {quedan} por jugar todavía peleas el tour. ¿Te das cuenta de lo lejos que llegaste?', '{quedan} fechas para alcanzar la punta. Hice las cuentas tres veces, y las tres veces se puede.', 'La punta tiembla, {tu}. Quedan {quedan}, y te están mirando por el espejo.', 'Quedan {quedan}. Desde aquí, cada mesa es una final. Te lo digo con cariño y con pánico.'] },
  { mood: 'gana', when: { played: 7 }, lines: ['Hoy es la fecha ocho: justo la mitad del tour. Siete atrás, siete adelante y esta en el medio.', 'Mitad de camino, {tu}. Si esto fuera un sándwich, hoy toca lo rico.', 'Ocho de quince. Desde aquí, la maleta pesa más y la tabla también.', 'Llegamos a la mitad, {tu}. Yo creía que iba a estar más tranquila a esta altura. No.'] },
  { mood: 'punta', when: { meRun: [3, 13] }, lines: ['Llevas {racha} seguidas. No lo digo muy fuerte para que no se rompa.', '{racha} al hilo, {tu}. Llevo los mismos calcetines desde la primera. Es por el equipo.', 'Van {racha} seguidas. En la mesa ya no te miran igual, ¿te fijaste?', 'Con {racha} seguidas, ya hay gente que pregunta quién es tu coach. Hola, soy yo.'] },
  { mood: 'animo', when: { meDry: [3, 13] }, lines: ['Hace {sequia} que no ganamos una, {tu}. No me preocupa. Me preocuparía que dejaras de intentarlo.', '{sequia} sin ganar. ¿Sabes qué hace mi gata cuando no alcanza la repisa? Salta otra vez.', 'Van {sequia} sin ganar. Hoy no pienses en la tabla: arma una ronda bonita, y después otra.', 'Llevamos {sequia} sin una victoria, {tu}. La que viene va a saber a gloria.'] },
];

/** Cuando estrena traje para el clima de la ciudad. wear: cities.js. No sale en todas. */
export const OUTFIT = {
  abrigo: ['Me dio frío nomás bajar. Traje bufanda, gorro y otra bufanda para la bufanda.', 'No siento la nariz. ¿Sigue ahí? Bien. Con este abrigo llego hasta la última ronda.', 'Mi abrigo tiene cuatro bolsillos: dos para las manos y dos para galletas.', '¿Demasiada bufanda? Imposible. Así, si me pongo a gritar, nadie se queja.', 'Con guantes no puedo pasar las hojas de la libreta. Tú juega sin guantes, por favor.', 'Me puse todo lo que traía en la maleta. Ahora la maleta pesa poco y yo peso el doble.'],
  lluvia: ['¿Te gusta mi impermeable? Lo compré hace diez minutos. Fueron diez minutos muy mojados.', 'Me pilló la lluvia sin paraguas. Ahora tengo paraguas y, claro, dejó de llover.', 'La libreta está seca. Yo no, pero la libreta sí. Prioridades.', 'Salté todos los charcos menos uno. Ese era hondo.', 'Con este impermeable me siento un farol. Al menos vas a poder encontrarme.', 'Si suena un «chuic» cuando camino, son mis zapatos. No me hagas reír en plena partida.'],
  calor: ['Me saqué la chaqueta, el chaleco y las ganas de correr. Te aliento desde la sombra.', 'Hace tanto calor que mi abanico pidió vacaciones. Tú, con la cabeza fría.', 'Sombrero, abanico y dos litros de agua. Para alentar hay que prepararse.', 'Lentes de sol puestos. No es para verme bien: es para que no se note si me pongo nerviosa.', 'Se me derritió el helado en la mano. Te traía uno. Lo siento, de verdad.'],
  gala: ['¿Y? ¿Qué tal el vestido? Lo guardé desde París para hoy. Pesaba en la maleta, y valió la pena.', 'Me arreglé. Tres broches para el pelo y uno se rindió. Es la final, había que venir a la altura.', 'No me mires los pies: vestido elegante, zapatillas. Por si hay que saltar.', 'Practiqué caminar con esto toda la mañana. Aplaudir me sale perfecto.'],
};

/** Cómo jugarle a cada estilo (ai/styles.js). to: sólo si juega justo antes ('gives': lo que bota te llega a ti) o justo después de la persona ('takes': recibe lo que botas). */
export const TIPS = {
  bloquea: [{ to: 'gives', t: 'Si nota que algo te sirve, no te lo bota: muestra poco.' }, { to: 'gives', t: 'Se fija en lo que recoges, así que toma del pozo solo lo justo.' }, 'Bota pensando en quien sigue: no esperes regalos.', 'Mira dos veces cada carta antes de soltarla. ¡Paciencia!', 'Cierra el paso con lo que bota. Confía en el mazo.', 'Juega a no regalar nada, y tú tampoco lo hagas.', 'Prefiere molestar antes que apurarse. Eso te da tiempo: úsalo.', 'Guarda lo que cree que necesitas. Cambia de plan una vez y se confunde.', 'Le importa más tu mano que la suya. Que adivine.'],
  arriesga: ['Se guarda ases y figuras: ¡cierra pronto y queda con la mano cargada!', 'Arriesga hasta el final, y un cierre rápido le deja muchos puntos.', 'Suelta las bajas y se queda con las caras. ¡Apúrate y le duele!', 'Va por el cierre cueste lo que cueste: bájate en cuanto puedas.', 'Apuesta a que siempre le queda un turno más. Quítaselo.', 'Cuando le sale, le sale enorme. Cuando no, paga caro. Haz que no.', 'No le asusta quedar con la mano pesada. A ti tampoco te conviene avisarle.', 'Juega como si nada pesara. Cierra tú, y va a pesar.'],
  espera: ['Puede tener la jugada lista y no mostrarla: no te confíes.', 'Espera a que otro abra la mesa. Suelta lo alto antes de bajarte.', 'Si la mesa está muy tranquila, sospecha: se guarda la jugada.', 'Cuando alguien abre, suele aparecer con lo suyo. ¡Que no te pille con ases!', 'Tiene más paciencia que yo. No es difícil, pero cuidado.', 'Que no se haya bajado no quiere decir que le falte. Llega con la mano liviana.', 'Se sienta sobre la jugada y sonríe. Tú no la esperes.', 'Le gusta bajar a última hora. No dejes las cartas altas para el final.'],
  corre: ['Quiere bajarse antes que nadie: suelta pronto tus cartas altas.', 'Va tan rápido que no mira a quién ayuda con lo que bota.', 'Corre por la primera bajada, así que nada de guardar ases.', 'Se apura en cada ronda. ¡Arma lo justo y bájate también!', 'Sale disparando en cuanto reparten. Que no te encuentre con la mano llena.', 'Primero baja y después piensa. Tú puedes hacer las dos cosas.', 'Si se baja temprano, no te asustes: todavía le falta cerrar.', 'Con tanta prisa se le caen cosas buenas al pozo. Mira siempre.'],
  curiosea: [{ to: 'takes', t: 'Recoge lo que combina aunque no le haga falta: ¡cuida lo que le botas!' }, { to: 'takes', t: 'Lo que tú botas le interesa mucho. Demasiado. Dale puras cosas aburridas.' }, 'El pozo le tienta: mira qué levanta y sabrás qué junta.', 'Toma cartas de más, y así cuenta lo que arma.', 'Cada carta que recoge es una pista. ¡Yo las anoto todas!', 'Se le nota lo que junta: no sueltes nada parecido.', 'No puede ver una carta en el pozo sin querer llevársela. Yo soy así con los imanes.', 'Junta de todo un poco. Si vas directo a lo tuyo, llegas antes.', 'Mira lo que levanta y guárdate lo que le falta.'],
  calcula: ['Arma con calma hasta que alguien se baja. ¡Que seas tú!', 'Apenas alguien se baja, prefiere cuidarse: abre primero.', 'Con la mesa tranquila juega a gusto. Baja pronto y le cambias el plan.', 'Si hay alguien abajo, suelta lo que pesa. Aprovecha y cierra.', 'Tiene un número para todo. Dale una sorpresa, que esas no las cuenta.', 'En cuanto huele peligro, se cuida. Bájate y va a dejar de atacarte.', 'Piensa como relojero. Tú apúrale el reloj.', 'Hace las cuentas en cada turno. Que no le cuadren.'],
  aligera: [{ to: 'gives', t: 'Suelta figuras y ases desde el principio, ¡y te llegan a ti!' }, 'Bota lo caro primero y pierde poco: hay que ganarle rondas.', 'Anda con la mano liviana. ¡Que la pesada no sea la tuya!', 'Desde el comienzo suelta lo alto, así que los puntos se ganan cerrando.', 'Casi nunca paga caro. Gana rondas, que eso sí suma.', 'Viaja sin equipaje. Yo, con tres maletas, le tengo envidia.', 'No le vas a dejar muchos puntos en la mano. Lo tuyo hoy es cerrar tú.', 'Suelta ases como quien da propinas. Mira el pozo al comienzo.', 'Prefiere perder poquito antes que arriesgar. Ahí se le puede ganar.'],
  disimula: ['Casi no toca el pozo: si recoge algo, está cerca de bajarse.', 'No da pistas hasta que se baja. Tú, a lo tuyo.', 'Esconde lo que arma. ¡Cuando levante algo del pozo, apúrate!', 'No muestra nada, ¡ni a mí me dejó mirar! Fíjate en lo que bota.', 'Toma del mazo y pone cara de nada. Ojo el día que tome del pozo.', 'De su mano no vas a saber nada. De lo que bota, sí.', 'Tres veces intenté leerle la cara. Tres veces fallé. Mira el pozo, mejor.', 'Todo en silencio, y de pronto está abajo. No guardes cartas altas esperando un aviso.'],
  remata: ['Después de bajarse guarda cartas y las suelta de golpe. ¡No te relajes!', 'Si ya se bajó y no agrega nada, prepara el cierre.', 'Cierra de una sola vez: cuando se baje, suelta lo alto.', 'Parece que se durmió con las cartas en la mano, y de pronto cierra.', 'Se baja y se queda en silencio. Ese silencio es mala señal: suelta peso.', 'Le gustan los finales de película. No le des tiempo de filmarlo.', 'Lo peligroso empieza cuando ya se bajó. Desde ahí, apúrate.', 'No te fíes si le quedan varias cartas: puede soltarlas todas juntas.'],
  improvisa: ['Cambia de plan en cada ronda: obsérvalo todo de nuevo.', 'Lo que hizo en una ronda no sirve para la siguiente.', 'Nunca juega dos rondas igual. ¡Tú sigue tu plan!', 'No le busques costumbres: cada ronda es otra historia.', 'Tenía una teoría sobre su juego. Duró una ronda.', 'Un rato corre, otro rato espera. Mira qué hace hoy, no qué hizo ayer.', 'Mi apunte dice «ni idea», y es el apunte correcto. Atención en cada ronda.', 'Le cambia el viento y cambia el juego. Tú, firme.'],
};

/** Después de una fecha: cómo le fue a la persona… */
export const RESULT = {
  1: ['¡Bien, {tu}! ¡Tres puntos!', '¡Eso es, {tu}! ¡Mesa ganada!', '¡Ganaste! ¡Grité hasta quedar sin voz!', '¡Tres puntos al bolsillo!', '¡Qué manera de jugar!', '¡La mesa es tuya, {tu}!', '¡Primer lugar! ¡Lo sabía!', '¡Mesa para ti! ¡Salté de la silla!', '¡Se nota el trabajo, {tu}!', '¡Ganaste! Me duelen las manos de aplaudir.', '¡Qué partida, {tu}!', '¡Tres puntos bien ganados!', '¡Vamos, {tu}! ¡Así se hace!', '¡Lo hiciste increíble!', '¡Y ganaste! ¿Viste sus caras?',
    '¡Abracé a alguien que no conozco! ¡Ganaste!', '¡{ciudad} es nuestra! ¡Tres puntos!', 'Perdón por el grito, {tu}. No, no me arrepiento. ¡Ganaste!', '¡Boté el café, y no me importa! ¡Ganaste la mesa!', '¡{tu}! ¡{tu}! ¡{tu}! Ya, me calmo. ¡Tres puntos!', '¡Primer lugar en {ciudad}! Eso va con tinta dorada.', '¡Ganaste! Y yo que no quería mirar. Miré igual.', '¡Tres puntos, y con estilo!', '¿Cómo lo hiciste? No, no me cuentes. Sí, cuéntame todo.', '¡Mesa ganada! Hoy se cena postre.', 'Eso que acabas de hacer, {tu}, lo voy a contar en todas las ciudades que quedan.'],
  2: ['¡Un punto, y ese punto vale!', 'Segundo lugar, {tu}. ¡Todo suma!', 'Sumaste uno. ¡Bien peleado!', '¡Estuviste ahí, {tu}! Un punto.', 'Segundo lugar en {ciudad}. ¡Un punto más!', 'Un punto a la libreta.', 'No ganaste, pero sumaste. ¡Bien!', '¡Rescataste un punto, {tu}!', 'Segundo lugar. ¡Sé que hay más!', 'Un punto, y bien luchado.', 'Hoy fue uno. ¡La próxima, tres!', 'Sumar también es jugar bien, {tu}.',
    'Tan cerca que me comí el lápiz. Un punto.', 'Un punto de {ciudad} es un punto. Lo guardo con cariño.', 'Segundo lugar, {tu}. Los tours también se arman con días así.', 'No era lo que queríamos, pero no nos vamos con las manos vacías.', 'Uno. Lo pude haber cantado, pero me contuve.', 'Un punto. Al final del tour te vas a acordar de él, {tu}.'],
  3: ['Hoy no se dio, {tu}. ¡Arriba!', 'Sin puntos hoy, pero yo sigo aquí.', 'Costó. ¡La próxima es otra historia!', 'No fue tu mesa, {tu}. Ya viene la buena.', 'Hoy no sumamos. ¡A levantarse!', 'Las cartas no ayudaron nada.', 'Esta dolió, {tu}. Vamos por la otra.', 'Un mal día lo tiene cualquiera.', 'Hoy no. ¡La próxima, sí!', 'Respira, {tu}. Sigo creyendo en ti.', 'Tercer lugar. ¡De esta se sale jugando!', 'Mala fecha. ¿Un abrazo y seguimos?',
    '{ciudad} no fue amable con nosotros. Ella se lo pierde.', 'Ven, {tu}. Cinco minutos de pena y después, helado.', 'Cero puntos. El cero también es redondo, como las ruedas. Seguimos.', 'No salió. Pero te vi pelear cada ronda, y eso no se me pasa.', 'Hoy no hablemos de cartas, {tu}. Bueno, un ratito.', 'Uf. Ya está, ya pasó. Todavía queda mundo.'],
};
/** La última fecha: el resto lo cuenta en el final del tour. */
export const LAST = {
  1: ['¡Y cierras ganando, {tu}! Ven, veamos cómo terminó el tour.', '¡La última mesa es tuya! Ven, veamos cómo terminó el tour.', '¡Ganaste en {ciudad}! No digas nada. Vamos a ver la tabla.', '¡Qué manera de despedirse, {tu}! Dame la mano, que voy a mirar la tabla.'],
  2: ['Cierras con un segundo lugar. Ven, veamos cómo terminó el tour.', '¡Un punto más en la última, {tu}! ¿Vemos cómo terminó el tour?', 'Un punto en {ciudad}, y se acabó. Ven, miremos la tabla final.'],
  3: ['La última no se dio, {tu}. Ven, veamos cómo terminó el tour.', 'Se jugó todo. ¿Vemos cómo terminó el tour?', 'Fue la última, y costó. Ven, {tu}, miremos la tabla final.'],
};

/** …qué pasó con el rival de quien había avisado, según quién salió mejor… */
export const WARNED = {
  won: [['gana', '¿Te acuerdas de que te avisé de {quien}? Pues le ganaste. Lo subrayé dos veces.'], ['pulgar', 'Y a {quien}, que me tenía con susto, le ganaste.'], ['libreta', '{quien} me quitaba el sueño. Hoy duermo.'], ['gana', 'Con {quien} hiciste justo lo que había que hacer.'], ['pulgar', '{quien} quedó debajo de ti. Ya puedo soltar la libreta.'],
    ['libreta', 'Al lado de {quien} acabo de escribir: «listo».'], ['pulgar', '¿Viste a {quien} mirando tus cartas al final? Yo sí. Qué momento.'], ['gana', 'Tanto apunte sobre {quien}, y lo resolviste tú.'], ['pulgar', '{quien} se despidió con mucha elegancia. Le tocó mirar tu espalda en la mesa.'], ['libreta', 'Taché a {quien} de mi lista de preocupaciones. Me quedan cuarenta y dos.'], ['gana', 'Y con {quien} en la mesa, que no es poco.'], ['pulgar', 'A {quien} le gana poca gente, {tu}. Hoy, tú.'], ['libreta', 'Guardo la página de {quien}. En este tour ya no la necesitamos.'], ['gana', 'Quedaste delante de {quien}. Me lo repito y no me canso.'], ['pulgar', '{quien} me preguntó cómo te preparas. Dije que con croissants.'], ['gana', '¿Y {quien}? Detrás de ti. Qué frase más linda.']],
  lost: [['libreta', '{quien} era el peligro, y lo fue. Queda anotado para la próxima.'], ['animo', 'Con {quien} no se pudo. Le tomé más apuntes.'], ['nervios', 'Ya me lo temía: {quien} salió mejor. Otro día será.'], ['libreta', '{quien} jugó muy bien. Me cuesta decirlo, pero lo digo.'],
    ['animo', '{quien} quedó delante. Le di la mano, pero apreté poquito.'], ['libreta', 'Lo de {quien} lo vi venir y no lo dije más fuerte. La próxima, grito.'], ['nervios', '{quien} se me escapó de los apuntes. Voy a comprar otro lápiz.'], ['animo', 'Hoy {quien} pudo más. Hoy, dije. Subrayado.'], ['libreta', 'Página de {quien}, nota nueva: «no confiarse nunca».'], ['animo', '{quien} ganó ese duelo, {tu}. Las cuentas se cobran con calma.'], ['nervios', 'Cada vez que {quien} tomaba una carta, yo cerraba los ojos. No sirvió.'], ['libreta', 'Aprendí tres cosas de {quien} hoy. Mañana te las cuento, con un té.']],
};

/** …y cómo queda la tabla. calm: no son nervios. */
export const TABLE = [
  { calm: true, when: { played: 1 }, lines: ['Todavía nadie se escapa: esto recién empieza.', 'La tabla recién se arma. ¡Quedan catorce!', 'Una fecha jugada y catorce por contar. No mires la tabla todavía. Bueno, un poquito.', 'Primera página escrita. La tabla todavía es un desorden, y me encanta.', 'Queda tanto tour que ni desarmé la maleta.'] },
  { must: true, when: { left: 1, place: 1, ahead: [0, 3] }, lines: ['¡Queda una sola y vas en la punta! Pero {detras} todavía te puede alcanzar.', '¡Una más, {tu}! Vas en la punta, y {detras} no se ha rendido.', 'Queda una. Arriba estás tú y justo detrás, {detras}. No voy a dormir.'] },
  { calm: true, must: true, when: { left: 1, place: 1 }, lines: ['Queda una fecha y ya nadie te alcanza. ¡El tour es tuyo!', 'Revisé la tabla cuatro veces, {tu}: ya no te alcanzan. ¡Ganaste el tour con una por jugar!'] },
  { must: true, when: { left: 1, alive: true, gap: 0 }, lines: ['¡Tienes los puntos de {lider} y queda una sola! ¡A ganarla!', 'Una fecha, y tú con los mismos puntos que {lider}. Necesito sentarme.'] },
  { must: true, when: { left: 1, alive: true }, lines: ['¡Queda una sola fecha y la punta está a {falta}!', 'Una fecha más, y {lider} está a {falta}. ¡Se puede!', 'Una sola, {tu}. {lider} va arriba por {falta}, y eso no es nada.'] },
  { must: true, calm: true, when: { left: 1, podium: true }, lines: ['Queda una sola, y el podio está a tu alcance.', '¡Una más y puedes terminar entre los tres primeros!', 'Una fecha más, {tu}, y hay un lugar en el podio que todavía no tiene dueño.'] },
  { must: true, calm: true, when: { left: 1 }, lines: ['Queda una sola. ¡Cerremos el tour con todo!', 'Vas {lugar} y queda una fecha. ¡A disfrutarla ganando!', 'Una más y se acaba. Vas {lugar}, y yo ya tengo nostalgia.'] },
  { must: true, calm: true, when: { place: 1, was: [2, 33], ahead: 0 }, lines: ['¡Quedas en la punta, con los mismos puntos que {detras}!', '¡Arriba, {tu}! Con los puntos de {detras}, pero arriba.'] },
  { must: true, calm: true, when: { place: 1, was: [2, 33] }, lines: ['¡Quedas en la punta! {detras} está a {ventaja}.', '¡Llegaste a la punta! Te sigue {detras}, a {ventaja}.', '¡La punta es tuya! {detras} viene a {ventaja}.', 'Mira la tabla, {tu}. Más arriba. Más. ¡Ahí! Y {detras}, a {ventaja}.'] },
  { when: { place: 1, ahead: 0 }, lines: ['Sigues en la punta, pero {detras} ya te igualó en puntos.', '¡{detras} tiene tus mismos puntos! Qué nervios.', 'Arriba caben dos, parece: {detras} ya tiene tus puntos.'] },
  { when: { place: 1, ahead: [1, 3] }, lines: ['Sigues en la punta, y {detras} te respira en la nuca, a {ventaja}.', 'La punta es tuya por {ventaja}, y {detras} no afloja.', 'Vas en la punta, pero {detras} quiere tu lugar: está a {ventaja}.', 'Primer lugar, con {detras} pisándote los talones a {ventaja}.', '{detras} está a {ventaja}. Vi cómo miraba la tabla. No me gustó.', 'Arriba tú, y {detras} a {ventaja}. No te des vuelta, yo te aviso.'] },
  { calm: true, when: { place: 1 }, lines: ['Sigues en la punta, y {detras} quedó a {ventaja}.', '¡Te estás escapando! {detras} está a {ventaja}.', 'La punta es tuya, con {ventaja} sobre {detras}.', '¡Nadie te sigue el ritmo! {detras} está a {ventaja}.', 'Desde aquí arriba, {detras} se ve lejos: {ventaja}.', 'Primer lugar, {tu}, con {ventaja} de colchón. Yo no me acuesto todavía.'] },
  { must: true, when: { was: 1, gap: 0 }, lines: ['{lider} te alcanzó, y va arriba solo por desempate.', 'Mismos puntos que {lider}, pero el desempate le da la punta. Qué rabia más chiquita.'] },
  { must: true, when: { was: 1 }, lines: ['{lider} te quitó la punta por {falta}. ¡Vamos a recuperarla!', 'La punta ahora es de {lider}, a {falta}. ¡Que no se acostumbre!', '{lider} está en tu lugar, {tu}, a {falta}. Prestado. Se lo prestamos.'] },
  { must: true, calm: true, when: { fell: true, alive: true, gap: [1, 4], place: [2, 12] }, lines: ['¿Y sabes qué? {caido} no ganó: la punta te queda a {falta}.', '{caido} dejó puntos en el camino. ¡Estás a {falta} del primer lugar!', '¡{caido} tropezó! La punta está a {falta}.', 'Además, {caido} no pudo ganar: estás a {falta} de la punta.', 'Me contaron que {caido} no ganó hoy. Estás a {falta} de arriba. No sonrías tanto. Bueno, sí.'] },
  { when: { gap: 0, tie: true }, lines: ['{lider} también ganó: ¡siguen iguales arriba!', 'Ni {lider} ni tú aflojan: siguen con los mismos puntos.', '¡{lider} tampoco falla! Siguen iguales, y solo los separa el desempate.', 'Tú ganas, {lider} gana… ¡este tour me va a matar!', '{lider} volvió a ganar. ¡Alguien tiene que caer, y no vas a ser tú!'] },
  { when: { gap: 0 }, lines: ['Tienes los mismos puntos que {lider}, que va arriba por desempate.', '¡Igualas a {lider} arriba! Solo te gana el desempate.', '{lider} y tú, iguales. El desempate es cosa de gente quisquillosa.'] },
  { calm: true, when: { up: [3, 32] }, lines: ['¡Subiste {n} lugares! Vas {lugar}.', '¡{n} lugares más arriba! Ya vas {lugar}.', 'Mira la tabla: ¡{n} lugares de una vez! Vas {lugar}.', 'Tuve que mover el dedo {n} lugares para encontrarte. Vas {lugar}.', '{lugar}, {tu}. Eso son {n} escalones en una sola fecha.', 'Pasaste a {n} de un tirón, y vas {lugar}. ¡Permiso, permiso!'] },
  { calm: true, when: { up: [-32, -3], even: false }, lines: ['Bajaste {n} lugares, pero {delante} está a {arriba}.', 'Quedas {lugar}, con {delante} a {arriba}. ¡Se puede volver!', 'Bajaste {n} lugares y vas {lugar}. ¡Hay que volver!', '{n} lugares menos. Los tengo anotados: los vamos a pedir de vuelta.', 'Vas {lugar}. La tabla está tan apretada que se baja rápido, y se sube igual.'] },
  { when: { close: 0 }, lines: ['Vas {lugar}, y {detras} te respira en la nuca con tus mismos puntos.', '{detras} ya te igualó en puntos. ¡No aflojes!', '{detras} tiene tus mismos puntos. Vas {lugar} por un pelito.', 'Vas {lugar}, y {detras} va contigo punto a punto.'] },
  { when: { close: 1 }, lines: ['Vas {lugar}, y {detras} te respira en la nuca, a {ventaja}.', '¡{detras} viene pisándote los talones, a {ventaja}!', 'Vas {lugar}. No mires atrás: {detras} está a {ventaja}.', '{detras} viene a {ventaja}. Casi le escucho la respiración.', 'Vas {lugar}, y {detras} camina muy cerca: {ventaja}. Apura el paso.'] },
  { calm: true, when: { gap: [1, 6], alive: true }, lines: ['Vas {lugar}, a {falta} de {lider}, que lleva la punta.', '¡La punta es de {lider} y está a {falta}!', '{lider} va arriba y te lleva {falta}. ¡Lo alcanzable es lindo!', 'Estás a {falta} de {lider}. ¡Hay que apretar!', 'Entre tú y la punta hay {falta}. Los conté con los dedos.', '{lider}, arriba, a {falta}. Guárdale la silla caliente, {tu}.'] },
  { calm: true, when: { even: true }, lines: ['Vas {lugar}, con los mismos puntos que {delante}.', '{delante} tiene tus mismos puntos: ¡a despegarse!', 'Tú y {delante} suman lo mismo. Alguien tiene que ceder, y no eres tú.', 'Vas {lugar}. {delante} está delante por puro desempate.'] },
  { calm: true, when: {}, lines: ['Vas {lugar}, y {delante} está a {arriba}.', '{delante}, a {arriba}, es a quien hay que pasar.', 'Vas {lugar}. ¿El próximo objetivo? {delante}, a {arriba}.', 'De a poco: {delante} está a {arriba}.', 'Vas {lugar}, {tu}. Quien sigue hacia arriba es {delante}, a {arriba}.', 'Un escalón a la vez. El que viene se llama {delante}, a {arriba}.', 'Vas {lugar}. Quedan {left} ciudades para cambiarlo.', 'Puse tu nombre en la tabla con lápiz, {tu}: {lugar}. Con lápiz, porque va a cambiar.'] },
];

/** Camino a la ciudad que viene. {medio}: avión, barco o tren. */
export const LEAVE = [
  ['hola', 'Próxima parada: {siguiente}.'], ['hola', 'Haz la maleta, que nos vamos a {siguiente}.'], ['pulgar', 'Nos espera {siguiente}. Yo llevo la libreta, tú las ganas.'], ['hola', 'Adiós, {ciudad}. Allá vamos, {siguiente}.'], ['hola', 'De {ciudad} a {siguiente}. Escalas, las que bajes tú.'],
  ['pulgar', 'El {medio} a {siguiente} no espera. ¡Vamos!'], ['hola', 'Ya averigüé qué se come en {siguiente}. Prioridades.'], ['libreta', 'Doy vuelta la página: {siguiente}.'], ['hola', '¿Ventana o pasillo? Yo, ventana. ¡A {siguiente}!'], ['pulgar', 'Se va el {medio} y nosotros en él. {siguiente}, prepárate.'],
  ['hola', 'Saluda a {ciudad} por la ventana. ¡{siguiente} es la que viene!'], ['consejo', 'Duerme un rato, {tu}. Te despierto en {siguiente}.'], ['hola', 'Chao, {ciudad}. Me llevo un imán y varias emociones. ¡A {siguiente}!'], ['libreta', 'Aprovecho el viaje para estudiar a tus rivales de {siguiente}.'],
  ['pulgar', 'Conté las maletas, las cartas y a ti. Estamos completos. ¡A {siguiente}!'], ['hola', '{siguiente}, {tu}. Lo digo y me dan cosquillas.'], ['consejo', 'Si me duermo en el {medio}, no fue mi culpa. Avísame cuando se vea {siguiente}.'], ['hola', 'Este {medio} va directo a {siguiente}. Como nosotros.'],
  ['gana', '¡Todos a bordo! Bueno, los dos. ¡A {siguiente}!'], ['pulgar', 'Mira el mapa, {tu}: esa rayita somos nosotros, camino a {siguiente}.'], ['libreta', '{ciudad}, anotada y guardada. Ahora, {siguiente}.'], ['hola', 'Traje cartas para practicar en el {medio}. Hay viaje de sobra hasta {siguiente}.'],
  ['consejo', 'Regla de viaje: lo de {ciudad} se conversa hasta la mitad del camino. Después, solo {siguiente}.'], ['gana', 'Dicen que {siguiente} es preciosa. No creo que alcancemos a pasear. Bueno, un poquito.'], ['hola', 'Llevo galletas para todo el viaje a {siguiente}. Para la primera media hora, mejor dicho.'], ['pulgar', 'Nos vamos, {ciudad}. Gracias por la mesa. {siguiente}, ve barajando.'],
  ['hola', 'Me despedí de {ciudad} tres veces. A la cuarta casi se va el {medio}. ¡{siguiente}!'], ['libreta', 'Página en blanco, lápiz con punta y pasaje a {siguiente}. No necesito más.'], ['gana', '¿Listo el equipaje? ¿Lista la cabeza? Entonces, {siguiente}.'], ['consejo', 'De {ciudad} a {siguiente} hay tiempo justo para una siesta y un buen plan.'],
];

export const GOODBYE = [
  { mood: 'campeon', when: { place: 1 }, lines: ['¡Lo lograste, {tu}! ¡El tour es tuyo! Estoy llorando, no me mires.', '¡Ganaste el tour! ¡Treinta y dos rivales, y nadie delante de ti!', '¡La copa es nuestra, {tu}! Bueno, tuya. ¡Pero yo grité más!', '¡{tu}, mira la tabla! ¡Mírala! ¡Arriba de todos! Tenía un discurso preparado y se me olvidó entero.', '¡Ganamos el mundo! O sea, quince ciudades. ¡Es lo mismo!'] },
  { mood: 'gana', when: { place: [2, 3] }, lines: ['¡Entre los tres primeros, {tu}! {lider} ganó, pero qué tour jugaste.', '¡Podio! Terminas {lugar}, y yo aplaudo de pie. El próximo, la copa.', '¡{lugar} de treinta y tres, {tu}! Pide un deseo, que estuviste a un paso.', '¡Al podio! {lider} se lleva la copa, y tú, mis respetos y mi voz, que ya no me queda.'] },
  { mood: 'pulgar', when: { place: [4, 11] }, lines: ['¡Buen tour, {tu}! {lugar} de treinta y tres. El próximo, vamos por el podio.', 'Terminas {lugar} de treinta y tres. ¡Ya les conoces el juego! ¿Vamos por otro?', '{lugar}, {tu}. Hay veintitantas personas ahí abajo que quisieran estar contigo.', 'El podio nos quedó cerca: terminas {lugar}. Ya sé en qué ciudades vamos a ajustar.'] },
  { mood: 'animo', when: {}, lines: ['Terminas {lugar}, {tu}, y llegaste hasta el final. Yo voy contigo al próximo.', 'Fue un tour duro, pero no te rendiste nunca. ¿Vamos por otro?', '{lugar}. No es el lugar que queríamos, pero quince ciudades después nadie juega igual que al comienzo.', 'La tabla dice {lugar}, {tu}. Mi libreta dice otra cosa, y mi libreta es la que cuenta.'] },
];

/** Un recuerdo del camino… */
export const MEMORY = [
  { mood: 'libreta', when: { wins: [2, 15] }, lines: ['Ganaste {n} fechas. La primera fue en {primera}, y desde ahí no me volví a sentar.', '{n} fechas ganadas, y la de {primera} fue la primera. Esa página la tengo doblada.', '¿Te acuerdas de {primera}? Tu primera victoria del tour. Después vinieron más: {n} en total.', 'Cuento {n} estrellas en la libreta. La de {primera} me quedó chueca, porque me temblaba la mano.'] },
  { mood: 'libreta', when: { wins: 1 }, lines: ['Ganaste en {primera}. Esa noche no se me olvida más.', 'Una sola estrella en la libreta, la de {primera}. Y cómo brilla.', '{primera} fue nuestra. Una ciudad entera, {tu}. No todo el mundo tiene una.'] },
  { mood: 'animo', when: {}, lines: ['No ganaste ninguna fecha, y aun así te sentaste en las quince mesas. Eso no lo hace cualquiera.', 'Quince mesas sin ganar, y a la siguiente llegabas con ganas. Yo eso lo admiro, {tu}.'] },
];
/** …y la última página, que es donde termina la historia de la libreta. Con otro tour ya terminado (second), la que se llena es la nueva. */
export const LAST_PAGE = [
  { mood: 'libreta', when: { second: false }, lines: ['¿Sabes por qué la última página de mi abuela está en blanco? Me la dejó a mí. Hoy la escribí, y dice «{tu}».', '¿Te acuerdas de la última página, la que estaba en blanco? Ya no. Escribí: «Quince ciudades, y valió la pena cada una».', 'Llené la última página de la libreta. Mañana compro otra, igualita. ¿Me acompañas?'] },
  { mood: 'libreta', when: {}, lines: ['Otra libreta llena. La puse al lado de la de mi abuela, y hacen linda pareja.', 'La última página de esta la escribí con tu nombre, {tu}. Ya es costumbre.', 'Se acabó otra libreta. En la papelería ya me saludan por mi nombre.', 'En la última página puse: «Continuará». Tú dime cuándo.', 'Mi abuela hizo este tour una sola vez. Nosotros ya no sabemos parar, {tu}.'] },
];
/** La primera página cuando ya terminaron otro tour: en vez de la de París, que presenta la libreta de la abuela. */
export const NEW_NOTEBOOK = [
  ['libreta', 'Mira: libreta nueva. La de mi abuela viene igual en la maleta, para copiarle. Regla uno: ganar, 3 puntos; salir segundo, 1.'],
  ['libreta', 'Esta libreta la empezamos tú y yo. Primera línea: «3 puntos por ganar, 1 por salir segundo, y nada de llorar antes de Viena».'],
  ['libreta', 'Página uno de la libreta nueva. Escribí tu nombre, {tu}, y debajo «esta vez, más arriba».'],
  ['libreta', 'Traigo las dos libretas: la de mi abuela y la nuestra. Una para acordarnos y la otra para presumir.'],
];

// La llamada de Tessa: un día a la semana, anda de viaje y juega de pareja a la distancia. Cada vez está en una de estas ciudades, que se turnan, y trae lo suyo: nada se repite hasta que pasan todos.
// Aquí sólo hay textos: cuándo va cada uno lo decide call.js.
// {dia} es el nombre de CALL_DAY: si se cambia el día, se graban de nuevo las despedidas y nada más.
//   id     no se cambia: queda guardado, y es el nombre de sus audios (voice/m-<id>-<parte>.m4a) · city: desde dónde (CITIES)
//   invite el mensaje con que invita, escrito · hello: al partir, la llamada · tale: lo que le pasó ahí · later: cómo siguió, unas rondas después
//   side, wish  otras dos cosas de esa ciudad, entre una y otra · again  al empezar la revancha, si la hay · bye: la despedida, de vuelta en el inicio
// Todo tiene que ser cierto a cualquier hora, en cualquier mes y como sea que haya terminado la partida; sin nombres ni género de quien juega, y sin culpar a su conexión: podría creer que el juego falla.
import { DAY_NAMES, WEEK } from '../week/calendar.js';
/** Qué día de la semana llama. Se cambia en js/week/calendar.js. */
export const CALL_DAY = WEEK.llamada;
export const DAY_NAME = DAY_NAMES[CALL_DAY];

export const CITIES = {
  lisboa: { name: 'Lisboa', zone: 'Europe/Lisbon' },
  madrid: { name: 'Madrid', zone: 'Europe/Madrid' },
  londres: { name: 'Londres', zone: 'Europe/London' },
  paris: { name: 'París', zone: 'Europe/Paris' },
};
/** En qué orden se turnan. */
export const ROUTE = Object.keys(CITIES);
/** Lo que se oye, en el orden en que pasa. */
export const SPOKEN = ['hello', 'tale', 'later', 'again', 'bye'];
/** Lo que además cuenta de esa ciudad, si lo tiene. */
export const ASIDES = ['side', 'wish'];

export const TRIPS = [
  {
    id: 'tranvia', city: 'lisboa',
    invite: 'Ando en Lisboa: viajo más rápido que mis postales. ¿Jugamos en equipo, tú allá y yo acá?',
    hello: '¿Me escuchas? ¡Aquí estoy, conectada desde Lisboa!',
    tale: 'Me subí al tranvía equivocado. Era tan lindo que me quedé.',
    later: '¿Sabes dónde me dejó el tranvía? Justo donde me subí.',
    side: 'El conductor del tranvía me saluda con la campana. Somos amigos.',
    wish: 'Las casas aquí tienen azulejos. Dan ganas de jugar memorice.',
    again: '¡Otra! Yo no corto hasta que tú digas.',
    bye: 'Estuvo muy divertido. El próximo {dia} te escribo y coordinamos.',
  },
  {
    id: 'cafe', city: 'madrid',
    invite: 'Te escribo desde Madrid. Tengo café, tengo mesa y me falta mi equipo. ¿Juegas conmigo a la distancia?',
    hello: '¿Hola, hola? Conectada desde Madrid. ¡Qué gusto!',
    tale: 'Mmm… en Madrid me tomé un café muy rico.',
    later: 'Pedí otro café. Si juego muy rápido, ya sabes por qué.',
    side: 'El señor del café preguntó con quién hablo. Le dije: con mi equipo.',
    wish: 'Aquí cenan tan tarde que ya no sé si mi hambre es de hoy o de ayer.',
    again: '¡Otra! Con tanto café, no duermo en toda la semana.',
    bye: 'Me divertí mucho contigo. El {dia} te escribo, a ver desde dónde.',
  },
  {
    id: 'bus', city: 'londres',
    invite: 'Estoy en Londres, con una baraja y ganas de compañía. ¿Jugamos en equipo, a la distancia?',
    hello: '¿Me oyes bien? Aquí Tessa, conectada desde Londres.',
    tale: 'En el bus me senté arriba, adelante. Sentí que manejaba yo.',
    later: 'Me acordé del bus: un señor me pidió que parara en la esquina.',
    side: 'Aquí manejan por el otro lado. Yo miro para los dos, por si acaso.',
    wish: 'Hasta la lluvia de aquí tiene modales: cae finita y pide permiso.',
    again: '¡Vamos por otra! Londres me espera.',
    bye: '¡Qué entretenido! El próximo {dia} te escribo para jugar de nuevo.',
  },
  {
    id: 'pan', city: 'paris',
    invite: 'Bonjour desde París. Compré pan, busqué una mesa y pensé en ti. ¿Jugamos en equipo, tú allá y yo acá?',
    hello: '¡Ya estoy en línea! Tú allá, yo en París, y en el mismo equipo.',
    tale: 'Compré un pan larguísimo. Lo tengo sentado al lado.',
    later: 'Del pan queda la mitad. Fueron los nervios.',
    side: 'En la panadería me dijeron «bonjour» y contesté «gracias». Casi.',
    wish: 'Desde aquí se ve un pedacito de la torre. Te lo guardo.',
    again: '¡Otra, otra! Todavía me queda pan.',
    bye: 'Lo pasé muy bien contigo. El {dia} te escribo, palabra.',
  },
  {
    id: 'pastel', city: 'lisboa',
    invite: 'Volví a Lisboa por los pasteles y me acordé de ti. ¿Hacemos equipo, tú en tu mesa y yo en la mía?',
    hello: 'Un, dos, tres, probando… ¿Me escuchas? ¡Soy yo!',
    tale: 'Pedí un pastelito de crema. Después pedí cinco más, por cortesía.',
    later: 'Te guardé un pastelito. Bueno… te guardé la cajita.',
    side: 'Una señora canta en su ventana. No entiendo nada y me emociono igual.',
    wish: 'Aquí el río parece mar. Le pregunté, y no me quiso aclarar.',
    again: '¡Otra partida! Y quizás otro pastelito.',
    bye: 'Qué partida más divertida. El {dia} te escribo y nos ponemos de acuerdo.',
  },
  {
    id: 'cuadro', city: 'madrid',
    invite: 'Madrid otra vez. Caminé tanto que ahora sólo quiero silla y cartas. ¿Juegas en mi equipo, a la distancia?',
    hello: 'Cartas listas y yo, conectada. ¿Me escuchas? ¡Partimos!',
    tale: 'Fui a ver cuadros. La señora de un retrato no me quitó los ojos de encima.',
    later: 'La del cuadro y yo nos miramos fijo. Pestañeé yo primero.',
    side: 'En el museo pedí silencio, y la que hablaba era yo.',
    wish: 'Compré una postal del cuadro. Ahora me mira desde la maleta.',
    again: '¡Revancha! Yo ya estaba barajando.',
    bye: 'Me encantó, me reí mucho. El próximo {dia} te escribo, esté donde esté.',
  },
  {
    id: 'te', city: 'londres',
    invite: 'Londres, una taza de té y dos rivales esperando. Falta la mejor parte: tú. ¿Jugamos a la distancia?',
    hello: '¡Conectada! Estoy en Londres… y en tu equipo.',
    tale: 'Pedí té con leche para parecer de aquí. Me contestaron en español.',
    later: 'Ya aprendí: el té, despacito. Las cartas, también.',
    side: 'Aquí todos piden perdón. Choqué con un poste y me disculpé también.',
    wish: 'El té viene con galleta, y la galleta, con más té.',
    again: 'Una más. El té se enfrió; yo recién entro en calor.',
    bye: '¡Qué bien lo pasé! El {dia} te escribo y armamos otra.',
  },
  {
    id: 'foto', city: 'paris',
    invite: 'Estoy en París, con una mesa chiquitita y muchas ganas. ¿Hacemos equipo, tú allá y yo acá?',
    hello: 'Aquí París, aquí Tessa. ¿Me escuchas bien?',
    tale: 'Le saqué una foto a un señor con la torre. Salió su sombrero.',
    later: 'El señor de la foto me dio las gracias igual. Qué educado.',
    side: 'Caminé tanto junto al río que mis zapatos piden vacaciones.',
    wish: 'Un pintor me hizo un retrato. Salí con tres ojos. Dice que es arte.',
    again: '¡Otra! Y sin fotos, que me desconcentro.',
    bye: 'Me divertí tanto que se me pasó volando. El {dia} te escribo.',
  },
  {
    id: 'cuesta', city: 'lisboa',
    invite: 'En Lisboa las calles van para arriba. Encontré una silla y no la suelto. ¿Jugamos en equipo desde aquí?',
    hello: '¡Por fin sentada! Estoy conectada. ¿Me escuchas?',
    tale: 'Aquí todas las calles suben. Todavía no encuentro la que baja.',
    later: '¡Encontré la calle que baja! En el mapa, por ahora.',
    side: 'Encontré un ascensor que sube una calle entera. Casi lo abrazo.',
    wish: 'Un gato me acompañó media cuesta. Después se aburrió de mí.',
    again: '¡Otra! Cualquier cosa antes que esa subida.',
    bye: 'Fue un gusto, y muy entretenido. El {dia} te escribo y vemos cuándo.',
  },
  {
    id: 'paloma', city: 'madrid',
    invite: 'Te escribo desde una plaza de Madrid. Hay palomas, hay cartas y hay un puesto para ti. ¿Jugamos a la distancia?',
    hello: 'Te hablo desde Madrid. Si se oye una paloma, no es trampa.',
    tale: 'Una paloma se paró en mi mesa, miró mis cartas y se fue.',
    later: 'Volvió la paloma. Creo que juega para los otros.',
    side: 'En el parque hay un lago con botes. Remé en círculos, muy elegante.',
    wish: 'Me senté en la plaza a mirar gente. Una señora me miraba a mí.',
    again: '¡Vamos de nuevo! La paloma se queda a mirar.',
    bye: 'Qué rato más divertido. Guárdame el puesto, que el {dia} te escribo.',
  },
  {
    id: 'fila', city: 'londres',
    invite: 'En Londres hay un reloj enorme, y dice que es hora de jugar. ¿Te sumas a mi equipo, a la distancia?',
    hello: 'Aquí Londres, ¿me escuchas? ¡Vamos a jugar!',
    tale: 'Aquí hacen fila para todo. Hice una y no sé para qué era.',
    later: 'Ya supe para qué era la fila. Era para otra fila.',
    side: 'Le pregunté la hora a un guardia de sombrero peludo. Ni un guiño.',
    wish: 'El reloj grande suena tan fuerte que juego a su ritmo.',
    again: '¡Otra! Y sin hacer fila.',
    bye: 'Me reí mucho contigo. El {dia} te escribo para la próxima.',
  },
  {
    id: 'libro', city: 'paris',
    invite: 'París, una mesa junto a la ventana y una baraja. ¿Jugamos tú y yo en equipo, a la distancia?',
    hello: '¿Estás ahí? ¡Yo sí! Conectada y con las cartas en la mano.',
    tale: 'Compré un libro en francés. Voy en la portada. Muy emocionante.',
    later: 'Entendí una palabra del libro. Hay un gato.',
    side: 'Practico la erre francesa. El mozo creyó que me ahogaba.',
    wish: 'Pasé dos horas en una librería. Compré un marcador de páginas.',
    again: '¡Una más! El gato del libro puede esperar.',
    bye: 'Estuvo entretenidísimo. El próximo {dia} te escribo, no se me olvida.',
  },
  {
    id: 'camisa', city: 'lisboa',
    invite: 'Lisboa está llena de ropa colgada, y yo, de ganas de jugar. ¿Hacemos equipo, tú allá y yo acá?',
    hello: 'Hola, hola, ¿me escuchas? Llamo para completar el equipo.',
    tale: 'Hay ropa colgada de lado a lado de la calle. Saludé a una camisa.',
    later: 'La camisa me devolvió el saludo. Con la manga.',
    side: 'Me ofrecieron sardinas en la calle. Dije que sí antes de la pregunta.',
    wish: 'El que barre la vereda canta. En esta ciudad todo se hace cantando.',
    again: '¡Seguimos! De esta silla no me mueve nadie.',
    bye: '¡Cómo me divertí! El {dia} te escribo, así que atención.',
  },
  {
    id: 'churros', city: 'madrid',
    invite: 'Estoy en Madrid, con churros y una baraja. ¿Te sumas a mi equipo, a la distancia?',
    hello: '¿Se oye bien? Estoy en Madrid, pero juego a tu lado.',
    tale: 'Pedí churros para dos. Estoy sola. Nadie hizo preguntas.',
    later: 'De los churros no queda ninguna prueba.',
    side: 'Pedí chocolate, y es tan espeso que la cuchara se quedó de pie.',
    wish: 'Aquí todos hablan fuerte. Por fin nadie me pide que baje la voz.',
    again: '¡Otra! Ya me limpié los dedos, por respeto a las cartas.',
    bye: 'Contigo siempre me divierto. El próximo {dia} te escribo.',
  },
  {
    id: 'sombrero', city: 'londres',
    invite: 'Londres por la ventana, cartas en la mesa y tú en mi equipo. ¿Qué dices? ¿Jugamos a la distancia?',
    hello: '¡Aló, aló! Tessa en línea. Londres te manda saludos.',
    tale: 'Me probé un sombrero muy elegante. Caminé como si fuera mío.',
    later: 'El sombrero lo devolví. La caminata elegante me la quedé.',
    side: 'Pasé frente a un palacio y saludé, por si había alguien mirando.',
    wish: 'En el mercado me vendieron una tetera sin tapa. Tiene personalidad.',
    again: '¡Otra partida! Con la espalda bien derecha.',
    bye: 'Estuvo buenísimo. El {dia} te escribo y jugamos otra.',
  },
  {
    id: 'farol', city: 'paris',
    invite: 'En París suena un acordeón en la esquina, y en mi equipo hay una silla vacía. ¿Jugamos a la distancia?',
    hello: 'Ya me conecté. Tú allá, yo acá, y las cartas al medio.',
    tale: 'Un músico tocaba en la esquina. Bailé con un farol.',
    later: 'El farol baila mal, pero no pisa.',
    side: 'Crucé un puente, me di vuelta y lo crucé otra vez. Por gusto.',
    wish: 'En la plaza una señora baila sola. Quiero aprenderme los pasos.',
    again: '¡Otra! Ésta también se baila.',
    bye: 'Me voy con una sonrisa, de lo bien que lo pasé. El {dia} te escribo.',
  },
];

/** Lo que grita al terminar, según cómo salió. Si las que quedan se oyeron hace menos de tres meses, habla Luisa como siempre. */
export const ENDS = {
  win: {
    'gana-lejos': '¡Ganamos a la distancia! ¡Qué equipo!', 'gana-mar': '¡Lo logramos! Ni el mar nos para.', 'gana-salto': '¡Ganamos! Estoy saltando. ¡Me miran todos!', 'gana-pantalla': '¡Victoria! ¡Choca esa pantalla!',
    'gana-hotel': '¡Ganamos! Ya lo sabe todo el hotel.', 'gana-equipazo': '¡Qué partida! ¡Somos un equipazo!', 'gana-sabia': '¡Eso! ¡Sabía que contigo se podía!', 'gana-postal': '¡Ganamos! Esto merece una postal.',
  },
  lose: {
    'pierde-partida': 'Perdimos… pero qué partida más divertida.', 'pierde-risa': 'Ganaron ellos. La risa fue nuestra.', 'pierde-mitad': 'Perdimos en equipo: pesa la mitad.', 'pierde-hasta': 'Contigo, hasta perder es entretenido.',
    'pierde-cartas': 'No se dio. Voy a hablar seriamente con las cartas.', 'pierde-lejos': 'Se nos fue. ¡Pero qué bien se jugó!', 'pierde-abrazo': 'Esta vez no. Va un abrazo a la distancia.', 'pierde-ellos': 'Que celebren ellos. El estilo lo pusiste tú.',
  },
  tie: { 'empate-lejos': '¡Empatamos! ¡Esto no lo creo ni de cerca!' },
};

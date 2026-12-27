// Voces de Parejas: los mismos de a bordo (torneo.js) y, encima, lo que se dicen jugando de a dos. Las escenas de aquí están en js/pairs/talk.js y js/modes/parejas/talk.js.
// {tu} es la pareja de quien habla, salvo en helloTeams, palWon y exMate, que también se le dicen a un rival; en palWon, {otro} es la pareja de quien habla.
// Quien no ha puesto su nombre no oye las frases con {tu}: cada escena tiene de las otras.

import { voice as tessa } from '../../tessa/partner.js';

const common = {
  helloMate: ['Tú y yo, entonces. Buen comienzo', 'Me alegra jugar contigo', 'Mismo bote, {tu}. Rememos parejo', 'Yo te cuido la espalda'],
  helloTeams: ['Dos contra dos, así me gusta', 'A ver qué pareja se entiende mejor', 'De a dos el viaje es más corto'],
  mateDown: ['¡Bien! Ahora me toca a mí', '¡Eso! Ya abriste camino', 'Así se juega en pareja, {tu}'],
  mateOne: ['¡Una más y cerramos!', 'Te queda una. ¡Vamos!'],
  mateWon: ['¡Cerraste por los dos!', '¡Qué buena pareja hacemos!', '¡Bien ahí, {tu}! Ronda nuestra'],
  iWonMate: ['¡Esta va por los dos!', 'Ronda nuestra, {tu}'],
  palWon: ['{otro} y yo nos entendemos', 'Para eso tengo a {otro}'],
  ourLead: ['Vamos ganando, no aflojemos', 'Vamos arriba los dos, {tu}'],
  waited: ['Bueno, espero', 'Tú mandas. Me las guardo', 'Está bien, todavía no'],
  againMate: ['¿Otra vez juntos? Me gusta', 'Repetimos pareja, {tu}'],
  foeMate: ['Antes rivales, hoy el mismo bote', 'Mejor contigo que en contra, {tu}', 'Prefiero tenerte de este lado'],
  exMate: ['Y pensar que jugamos juntos', 'La otra vez íbamos juntos, {tu}', '¿Ya me cambiaste de pareja?'],
};

const cast = {
  // Evelyn
  vincent: { lines: {
    helloMate: ['Hoy investigamos a dos lupas', 'De ti no sospecho, {tu}. Todavía'], helloTeams: ['Dos parejas. Cuatro sospechosos'],
    mateDown: ['Mi cómplice ya habló', 'Bien, {tu}. El caso avanza'], mateOne: ['Falta una prueba. La tienes tú'], mateWon: ['Lo resolvimos. Sobre todo tú', 'Caso nuestro, {tu}. Archivado'],
    iWonMate: ['Firmamos el informe los dos'], palWon: ['{otro} y yo cerramos el caso'], ourLead: ['Vamos delante. No dejes huellas'],
    waited: ['Guardo la evidencia, entonces'], againMate: ['Reabrimos la sociedad. Bien'],
  } },
  // Edmund
  scarlett: { lines: {
    helloMate: ['Le ofrezco mi brazo y mis cartas', 'Un honor, {tu}. No lo arruinemos'], helloTeams: ['Cuatro en la mesa, dos con clase'],
    mateDown: ['Espléndido. Fingiré que ayudé', 'Muy digno, {tu}. Así se nos conoce'], mateOne: ['Una carta. Sin perder la compostura'], mateWon: ['Un cierre digno de nosotros', 'Me quito el sombrero, {tu}. Los dos'],
    iWonMate: ['No agradezca. Bueno, un poco'], palWon: ['{otro} tiene buen gusto: yo'], ourLead: ['Vamos ganando. Disimulemos'],
    waited: ['Como diga. Esperaré de pie'], againMate: ['Nosotros otra vez. Qué distinguido'],
  } },
  // Margaret
  winston: { lines: {
    helloMate: ['Tesoro, tú y yo. ¡Qué peligro!', 'Mejor pareja que mi segundo marido'], helloTeams: ['De a dos, como en mis bodas'],
    mateDown: ['¡Qué orgullo me das, tesoro!', 'Eso, {tu}. Ya voy yo, sin apuro'], mateOne: ['Una nada más, tesoro. Ánimo'], mateWon: ['¡Tesoro, qué matrimonio hacemos!', 'Contigo sí me casaba, {tu}'],
    iWonMate: ['La mitad es tuya. Es la costumbre'], palWon: ['Con {otro} sí funciona, ya ves'], ourLead: ['Vamos ganando, tesoro. Sonríe'],
    waited: ['Espero, tesoro. Sé esperar'], againMate: ['Volviste conmigo. Todos vuelven'],
  } },
  // Hattie
  ruby: { lines: {
    helloMate: ['¡Pareja de baile! ¡Por fin!', '¡{tu} y yo! ¡Que tiemble la pista!'], helloTeams: ['¡Concurso de parejas! ¡Me encanta!'],
    mateDown: ['¡Ese paso lo ensayamos! Casi', '¡Vuelta completa, {tu}! ¡Voy yo!'], mateOne: ['¡Un pasito más y cerramos!'], mateWon: ['¡La pista es nuestra! ¡Nuestra!', '¡Bailas divino, {tu}!'],
    iWonMate: ['¡Saluda, que también es tuyo!'], palWon: ['¡Qué bien me sigue {otro}!'], ourLead: ['¡Vamos ganando! ¡No pares!'],
    waited: ['¡Ay, espero! ¡Pero zapateando!'], againMate: ['¡Bis! ¡Bis! ¡La misma pareja!'],
  } },
  // Toby
  charlie: { lines: {
    helloMate: ['¿Voy con usted? ¡Qué ascenso!', 'Yo llevo las maletas, {tu}'], helloTeams: ['¿Dos y dos? Ah, por eso las sillas'],
    mateDown: ['¿Eso cuenta para los dos? ¡Bien!', '¡Subiste primero, {tu}! Ya voy'], mateOne: ['¿Una? ¿Le abro la puerta?'], mateWon: ['¿Ganamos? ¿Los dos? ¡Los dos!', '¡Eso merece propina, {tu}!'],
    iWonMate: ['¿Ve? Le dije que ayudaba. ¿Lo dije?'], palWon: ['¡{otro} y yo! ¡Quién lo diría!'], ourLead: ['¿Vamos ganando? No toco nada'],
    waited: ['Espero en el pasillo, entonces'], againMate: ['¿Otra vez conmigo? ¿Seguro?'],
  } },
  // Helen
  vivian: { lines: {
    helloMate: ['Tripulación completa. Somos dos', 'A tu puesto, {tu}. Yo al mío'], helloTeams: ['Dos tripulaciones, un solo mar'],
    mateDown: ['Primera maniobra. Aprobada', 'Buen rumbo, {tu}. Te sigo'], mateOne: ['Una carta a puerto. Adelante'], mateWon: ['Atracamos. Buen trabajo de a dos', 'Lo anoto en la bitácora, {tu}'],
    iWonMate: ['Llegamos. Hablo en plural'], palWon: ['{otro} cumplió la orden. Bien'], ourLead: ['Vamos en cabeza. Sin novedad'],
    waited: ['Entendido. Mantengo posición'], againMate: ['Misma tripulación. Se agradece'],
  } },
  // Julian
  damian: { lines: {
    helloMate: ['Espalda con espalda, entonces', 'Dos floretes, {tu}. Pobres de ellos'], helloTeams: ['Duelo de a dos. Muy elegante'],
    mateDown: ['Qué estocada. Casi la mía', 'Bravo, {tu}. Yo cubro el flanco'], mateOne: ['El último toque es tuyo'], mateWon: ['¡Tocados! Y con qué estilo', 'Formidable, {tu}. Nos queda bien'],
    iWonMate: ['Lo dedico a mi pareja. Aplaudan'], palWon: ['{otro} remata y yo saludo'], ourLead: ['Llevamos ventaja. Y buen perfil'],
    waited: ['En guardia, pues. Aguardo'], againMate: ['Volvemos a cruzar aceros. Juntos'],
  } },
  // Pearl
  naomi: { lines: {
    helloMate: ['¿Tú y yo? Interesante', 'Yo miro. Tú también, {tu}'], helloTeams: ['¿Quién confía en quién?'],
    mateDown: ['Eso esperaba. ¿Se me notó?', 'Bien, {tu}. Ahora no sonrías'], mateOne: ['¿Una sola? No digas nada'], mateWon: ['¿Lo ves? Nos entendemos callando', 'Sabía que eras tú, {tu}'],
    iWonMate: ['¿Lo planeamos? Que lo duden'], palWon: ['¿{otro} y yo? No hizo falta hablar'], ourLead: ['Vamos ganando. ¿Se nota?'],
    waited: ['¿Esperar? Se me da bien'], againMate: ['¿Tú otra vez? No me sorprende'],
  } },
  // Walter
  rusty: { lines: {
    helloMate: ['¡A cuatro manos! Do mayor', 'Tú entras primero, {tu}. Yo te sigo'], helloTeams: ['Dos dúos. Veamos cuál afina'],
    mateDown: ['¡Preciosa entrada! Ahora, la mía', '¡Eso, {tu}! A tempo los dos'], mateOne: ['¡Última nota! ¡Sostenla!'], mateWon: ['¡Qué dúo! ¡De pie, por favor!', '¡Bravo, {tu}! Afinados los dos'],
    iWonMate: ['¡El aplauso es para el dúo!'], palWon: ['{otro} y yo ya ensayamos esto'], ourLead: ['Vamos ganando. No bajes el tempo'],
    waited: ['Calderón, entonces. Sostengo'], againMate: ['¡El mismo dúo! Segundo concierto'],
  } },
  // Beatrice
  morgan: { lines: {
    helloMate: ['Los astros nos sentaron de a dos', 'Tu aura y la mía combinan, {tu}'], helloTeams: ['Veo dos parejas. Una sonríe'],
    mateDown: ['Te empujé con la mente. De nada', 'Lo vi en tu mano, {tu}. En la palma'], mateOne: ['Veo una carta. Y la veo irse'], mateWon: ['Estaba escrito. Con nuestra letra', 'Mi bola ya nos aplaudía, {tu}'],
    iWonMate: ['Lo hicimos entre tú, yo y la luna'], palWon: ['{otro} oyó a mis espíritus'], ourLead: ['Vamos ganando. No mires el futuro'],
    waited: ['Los espíritus también esperan'], againMate: ['Soñé que volvías conmigo'],
  } },
  // Frank
  marcus: { lines: {
    helloMate: ['Misma esquina. Bien', 'Tú y yo, {tu}. Guardia arriba'], helloTeams: ['Dos contra dos. Justo'],
    mateDown: ['Buen golpe. Sigo yo', 'Bien, {tu}. Yo aguanto'], mateOne: ['Una más. Remata'], mateWon: ['Nocaut. De los dos', 'Buena pelea, {tu}. Buena esquina'],
    iWonMate: ['Nuestra. Choca el guante'], palWon: ['{otro} pega por los dos'], ourLead: ['Vamos ganando. Guardia arriba'],
    waited: ['Espero. Tú eres la esquina'], againMate: ['Otra vez juntos. Bien'],
  } },
  // Desmond
  ginger: { lines: {
    helloMate: ['Mesa para dos. Por aquí', 'Un placer servir con usted, {tu}'], helloTeams: ['Dos parejas. ¿Vista al mar?'],
    mateDown: ['Exquisito. Enseguida va lo mío', 'Bien servido, {tu}. Yo sirvo el vino'], mateOne: ['Solo falta el postre. Adelante'], mateWon: ['Servicio impecable. El nuestro', 'Mis respetos, {tu}. Y mi propina'],
    iWonMate: ['Cortesía de la casa, para los dos'], palWon: ['{otro} conoce bien esta cocina'], ourLead: ['Vamos ganando. No lo comentemos'],
    waited: ['Como guste. Lo mantengo caliente'], againMate: ['Su mesa de siempre. Y conmigo'],
  } },
  // George
  grace: { lines: {
    helloMate: ['Hoy apuesto por nosotros', 'Fichas en común, {tu}. Suerte'], helloTeams: ['Dos parejas. Se aceptan apuestas'],
    mateDown: ['Buena jugada. Subo la apuesta', 'Paga bien ir contigo, {tu}'], mateOne: ['Una carta. Lo apuesto todo a ti'], mateWon: ['Se paga doble: somos dos', 'Contigo gano hasta yo, {tu}'],
    iWonMate: ['Ganancia a medias, como se acordó'], palWon: ['{otro} era mi apuesta segura'], ourLead: ['Vamos ganando. No retires nada'],
    waited: ['No va más, por ahora. Espero'], againMate: ['Doblo la apuesta: otra vez los dos'],
  } },
  // Simon
  audrey: { lines: {
    helloMate: ['Somos dos. Nadie lo sabe', 'Contraseña, {tu}: gaviota'], helloTeams: ['Dos redes de espías. Clásico'],
    mateDown: ['Mi contacto entró en acción', 'Bien, {tu}. Yo quemo los papeles'], mateOne: ['Una carta. Finge normalidad'], mateWon: ['Misión conjunta cumplida. Shh', 'La agencia te felicita, {tu}'],
    iWonMate: ['Repartimos la medalla en secreto'], palWon: ['{otro}, esto no lo digas en voz alta'], ourLead: ['Vamos ganando. Que no se filtre'],
    waited: ['Recibido. Sigo de incógnito'], againMate: ['Agente conocido. Seguimos los dos'],
  } },
  // Kitty
  daisy: { lines: {
    helloMate: ['¡Dobles! ¡Vamos, vamos!', '¡Tú a la red, {tu}, yo al fondo!'], helloTeams: ['¡Partido de a dos! ¡Qué ganas!'],
    mateDown: ['¡Qué volea! ¡Ahora yo, ahora yo!', '¡Así se saca, {tu}!'], mateOne: ['¡Bola de partido! ¡Es nuestra!'], mateWon: ['¡Juego nuestro! ¡Choca raquetas!', '¡Qué remate, {tu}! ¡Qué dobles!'],
    iWonMate: ['¡Punto de dobles! ¡Ven, abrazo!'], palWon: ['¡Con {otro} no se escapa ni una!'], ourLead: ['¡Vamos ganando! ¡Pies ligeros!'],
    waited: ['¡Uf, vale! ¡Boto la pelota y espero!'], againMate: ['¡Los mismos dobles! ¡Sí!'],
  } },
  // Billie
  johnny: { lines: {
    helloMate: ['Sube al sidecar. ¡Vamos!', '{tu}, casco puesto. Arranco'], helloTeams: ['Carrera de a dos. Mejor'],
    mateDown: ['¡Pista libre! Voy detrás', 'Buena salida, {tu}. Acelero'], mateOne: ['Última curva. ¡No frenes!'], mateWon: ['¡Meta! Los dos, sobre una rueda', 'Qué manejo, {tu}. ¿Otra?'],
    iWonMate: ['Llegamos. ¿Viste qué rápido?'], palWon: ['{otro} va en mi sidecar'], ourLead: ['Vamos primero. Sin mirar atrás'],
    waited: ['¿Esperar? Uf. Motor encendido'], againMate: ['Tú otra vez. Ya sabes: agárrate'],
  } },
  // Edith
  arthur: { lines: {
    helloMate: ['¡Dos palas excavan mejor!', '¡Qué suerte excavar contigo!'], helloTeams: ['Dos expediciones. ¡Fascinante!'],
    mateDown: ['¡Encontraste la entrada! ¡Voy!', '¡Qué hallazgo, {tu}! Lo catalogo'], mateOne: ['¡Con cuidado! Falta una pieza'], mateWon: ['¡Lo desenterramos los dos!', '¡Tu nombre va en la placa, {tu}!'],
    iWonMate: ['¡El museo pondrá nuestros nombres!'], palWon: ['¡{otro} siempre sabe dónde cavar!'], ourLead: ['Vamos ganando. ¡Histórico!'],
    waited: ['Lo dejo enterrado un rato más'], againMate: ['¡La misma expedición! ¡Qué dicha!'],
  } },
  // Theo
  oliver: { lines: {
    helloMate: ['Uno más uno. Me gusta el resultado', 'Somos primos, {tu}. Como el 2 y el 3'], helloTeams: ['Dos conjuntos de dos. Ordenado'],
    mateDown: ['Eso mejora nuestra media. Gracias', 'Buen paso, {tu}. Falta el mío'], mateOne: ['Una. El límite tiende a cero'], mateWon: ['Suma perfecta. Tú eras el factor', 'Lo calculé mal, {tu}. Eres mejor'],
    iWonMate: ['Divido el mérito entre dos. Exacto'], palWon: ['{otro} y yo somos proporcionales'], ourLead: ['Vamos ganando. Con un decimal'],
    waited: ['Espero. Es una variable aceptable'], againMate: ['Dos veces contigo. Ya es un patrón'],
  } },
};

// Tessa juega de pareja los sábados. Lo suyo está con todo lo de ella, en js/tessa.
cast.tessa = tessa;

// over: van encima de las voces de ese modo.
export default { over: 'torneo', common, cast };

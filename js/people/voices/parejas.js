// Voces de Parejas: los mismos de a bordo (parejas-base.js) y, encima, lo que se dicen jugando de a dos. Las escenas de aquí están en js/pairs/talk.js y js/modes/parejas/talk.
// {tu} es la pareja de quien habla, salvo en helloTeams y exMate, que se le dicen a un rival. En las que empiezan con «pal», {otro} es la pareja de quien habla.
// Seis claves no son escenas sino ánimos, para contestar (talk/replies.js); {otro} es a quien se le contesta, y tienen que servir ante cualquier frase:
//   palYes, palNo, palBack   un rival a su pareja: le celebra algo, la consuela o le responde a lo que le dijo
//   proud, defend            la pareja de la persona a un rival: presume de ella o la defiende · foeBack: un rival a la pareja de la persona, que anda celebrando
// Quien no ha puesto su nombre no oye las frases con {tu}: cada escena tiene de las otras.

import { PAIRS } from '../../engine/names.js';
import { voice as tessa } from '../../tessa/partner.js';

const common = {
  helloMate: ['Tú y yo, entonces. Buen comienzo', 'Me alegra jugar contigo', 'Mismo bote, {tu}. Rememos parejo', 'Yo te cuido la espalda'],
  helloTeams: ['Dos contra dos, así me gusta', 'A ver qué pareja se entiende mejor', 'De a dos el viaje es más corto'],
  mateDown: ['¡Bien! Ahora me toca a mí', '¡Eso! Ya abriste camino', 'Así se juega en pareja, {tu}'],
  mateOne: ['¡Una más y cerramos!', 'Te queda una. ¡Vamos!'],
  mateWon: ['¡Cerraste por el equipo!', '¡Qué buena pareja hacemos!', '¡Bien ahí, {tu}! Ronda nuestra'],
  iWonMate: ['¡Esta va por el equipo!', 'Ronda nuestra, {tu}'],
  palWon: ['{otro} y yo nos entendemos', 'Para eso tengo a {otro}'],
  ourLead: ['Vamos ganando, no aflojemos', 'Vamos arriba, {tu}. Buen equipo'],
  waited: ['Bueno, espero', 'Tú mandas. Me las guardo', 'Está bien, todavía no'],
  againMate: ['¿Otra vez en equipo? Me gusta', 'Repetimos pareja, {tu}'],
  foeMate: ['Antes rivales, hoy el mismo bote', 'Mejor contigo que en contra, {tu}', 'Prefiero tenerte de este lado'],
  exMate: ['Y pensar que fuimos pareja', 'La otra vez jugué contigo, {tu}', '¿Ya me cambiaste de pareja?'],
};

const cast = {
  // Evelyn
  vincent: { lines: {
    helloMate: ['Hoy investigamos a dos lupas', 'De ti no sospecho, {tu}. Todavía'], helloTeams: ['Dos parejas. Cuatro sospechosos'],
    mateDown: ['Mi cómplice ya habló', 'Bien, {tu}. El caso avanza'], mateOne: ['Falta una prueba. La tienes tú'], mateWon: ['Lo resolvimos. Sobre todo tú', 'Caso nuestro, {tu}. Archivado'],
    iWonMate: ['El informe lleva dos firmas'], palWon: ['{otro} y yo cerramos el caso'], ourLead: ['Vamos delante. No dejes huellas'],
    waited: ['Guardo la evidencia, entonces'], againMate: ['Reabrimos la sociedad. Bien'],
    behind: ['Perdemos, pero tengo una pista'], mateLate: ['Busca con calma. Yo vigilo'], iDownMate: ['Abro el caso. Te espero abajo'], iOneMate: ['Me falta un testigo. Cúbreme'],
    foeWon: ['Tenían coartada. Ya caerán'], mateStuck: ['Eso no te inculpa. Seguimos'], sorryMate: ['Las pruebas eran mías. Perdona'],
    helloPal: ['{otro}, tú interroga. Yo observo'], palDown: ['Buena pista, {otro}. La sigo'], palOne: ['Cierra el caso, {otro}'],
    palLead: ['Vamos delante, {otro}. Sin huellas'], palBehind: ['{otro}, hay que reabrir el caso'], palStuck: ['{otro}, te plantaron pruebas'],
    palYes: ['Respondo por ti, {otro}', 'Buen trabajo de campo, {otro}'], palNo: ['No declares, {otro}. Ya pasó', 'Eso no prueba nada, {otro}'],
    palBack: ['Somos buena sociedad, {otro}', 'Lo pongo en el informe, {otro}'], foeBack: ['Todo lo que digas lo anoto, {otro}', 'Qué coartada más tierna, {otro}'],
    proud: ['Trabaja conmigo, {otro}. Se nota', 'Apunta ese nombre, {otro}'], defend: ['Sin presionar al testigo, {otro}', 'Mi pareja no declara, {otro}'],
  } },
  // Edmund
  scarlett: { lines: {
    helloMate: ['Le ofrezco mi brazo y mis cartas', 'Un honor, {tu}. No lo arruinemos'], helloTeams: ['Cuatro en la mesa, dos con clase'],
    mateDown: ['Espléndido. Fingiré que ayudé', 'Muy digno, {tu}. Así se nos conoce'], mateOne: ['Una carta. Sin perder la compostura'], mateWon: ['Un cierre digno de esta pareja', 'Bravo, {tu}. Así se cierra'],
    iWonMate: ['No agradezca. Bueno, un poco'], palWon: ['{otro} tiene buen gusto: yo'], ourLead: ['Vamos ganando. Disimulemos'],
    waited: ['Como diga. Esperaré de pie'], againMate: ['Pareja repetida. Qué distinguido'],
    behind: ['Perdemos, pero con buen porte'], mateLate: ['Sin prisa. Correr es de mal gusto'], iDownMate: ['Me bajo. Le guardo el asiento'], iOneMate: ['Una carta. Sostenga mi sombrero'],
    foeWon: ['Ganaron. Aplauda, que es gratis'], mateStuck: ['Se paga a medias. Con elegancia'], sorryMate: ['Mil perdones. Fue poco digno'],
    helloPal: ['{otro}, luzcámonos. Con mesura'], palDown: ['Digno de mi mesa, {otro}'], palOne: ['Termina, {otro}. Con modales'],
    palLead: ['Vamos ganando, {otro}. No grites'], palBehind: ['{otro}, esto no es presentable'], palStuck: ['Mantén el porte, {otro}. Pasa'],
    palYes: ['Impecable, {otro}. Lo permito', 'Mi pareja tiene clase. Se pega'], palNo: ['La frente alta, {otro}', 'Un tropiezo con estilo, {otro}'],
    palBack: ['Contigo hasta brindo, {otro}', 'El honor es mío, {otro}. Casi'], foeBack: ['Qué enternecedor, {otro}', 'Guarda el discurso, {otro}'],
    proud: ['Naturalmente, {otro}. Va conmigo', 'El buen gusto se nota, {otro}'], defend: ['Modales, {otro}. Es mi pareja', 'Baja la voz, {otro}. Hay clase'],
  } },
  // Margaret
  winston: { lines: {
    helloMate: ['Tesoro, tú y yo. ¡Qué peligro!', 'Mejor pareja que mi segundo marido'], helloTeams: ['De a dos, como en mis bodas'],
    mateDown: ['¡Qué orgullo me das, tesoro!', 'Eso, {tu}. Ya voy yo, sin apuro'], mateOne: ['Una nada más, tesoro. Ánimo'], mateWon: ['¡Tesoro, qué matrimonio hacemos!', 'Contigo sí me casaba, {tu}'],
    iWonMate: ['La mitad es tuya. Es la costumbre'], palWon: ['Con {otro} sí funciona, ya ves'], ourLead: ['Vamos ganando, tesoro. Sonríe'],
    waited: ['Espero, tesoro. Sé esperar'], againMate: ['Volviste conmigo. Todos vuelven'],
    behind: ['Peores divorcios he remontado'], mateLate: ['Sin apuro, tesoro. Ya llega'], iDownMate: ['Ya bajé, tesoro. Te espero'], iOneMate: ['Me queda una, tesoro. Reza'],
    foeWon: ['Que celebren. Así empieza todo mal'], mateStuck: ['Tesoro, de las deudas se sale'], sorryMate: ['Perdona, tesoro. Yo guardo de todo'],
    helloPal: ['{otro}, tesoro, no me dejes viuda'], palDown: ['Así me gusta, {otro}. Con decisión'], palOne: ['Remátalos, {otro}, tesoro'],
    palLead: ['Vamos ganando, {otro}. Ponte perlas'], palBehind: ['{otro}, tesoro, falta carácter'], palStuck: ['Más caro me salió casarme, {otro}'],
    palYes: ['Con {otro} me volvería a casar', 'Qué buen partido eres, {otro}'], palNo: ['Ya, {otro}. Llorar arruga', 'Ven, {otro}. De peores salí'],
    palBack: ['Para eso estoy, {otro}, tesoro', 'Firma aquí, {otro}. Ya somos familia'], foeBack: ['Así partí yo tres veces, {otro}', 'Qué ternura, {otro}. Ya se pasa'],
    proud: ['Qué buen ojo tengo yo, {otro}', 'Esa joya está conmigo, {otro}'], defend: ['Más respeto, {otro}. Tengo bastón', 'A mi pareja no, {otro}. Muerdo'],
  } },
  // Hattie
  ruby: { lines: {
    helloMate: ['¡Pareja de baile! ¡Por fin!', '¡{tu} y yo! ¡Que tiemble la pista!'], helloTeams: ['¡Concurso de parejas! ¡Me encanta!'],
    mateDown: ['¡Ese paso lo ensayamos! Casi', '¡Vuelta completa, {tu}! ¡Voy yo!'], mateOne: ['¡Un pasito más y cerramos!'], mateWon: ['¡La pista es nuestra! ¡Nuestra!', '¡Bailas divino, {tu}!'],
    iWonMate: ['¡Saluda, que también es tuyo!'], palWon: ['¡Qué bien me sigue {otro}!'], ourLead: ['¡Vamos ganando! ¡No pares!'],
    waited: ['¡Ay, espero! ¡Pero zapateando!'], againMate: ['¡Bis! ¡Bis! ¡La misma pareja!'],
    behind: ['¡Vamos abajo! ¡Más rápida la música!'], mateLate: ['¡Tú puedes! ¡Yo te hago coro!'], iDownMate: ['¡Ya salí a la pista! ¡Ven, ven!'], iOneMate: ['¡Una, una, una! ¡No miro!'],
    foeWon: ['¡Ay, qué rabia! ¡Va la nuestra!'], mateStuck: ['¡Nada de penas! ¡Otra canción!'], sorryMate: ['¡Perdón! ¡Me quedé bailando!'],
    helloPal: ['¡{otro}, a la pista conmigo!'], palDown: ['¡Qué paso, {otro}! ¡Te sigo!'], palOne: ['¡Cierra, {otro}! ¡Cierra, cierra!'],
    palLead: ['¡Vamos ganando, {otro}! ¡Gira!'], palBehind: ['¡{otro}, despierta esos pies!'], palStuck: ['¡Ay, {otro}! ¡Ven, un abrazo!'],
    palYes: ['¡Que viva {otro}! ¡Que viva!', '¡Con {otro} bailo lo que sea!'], palNo: ['¡Arriba, {otro}! ¡Se baila igual!', '¡Nada de llorar, {otro}!'],
    palBack: ['¡Contigo hasta el final, {otro}!', '¡Somos un escándalo, {otro}!'], foeBack: ['¡Uy, {otro}, qué miedo! ¡Ja!', '¡Ya bailaremos acá, {otro}!'],
    proud: ['¡Baila conmigo, {otro}! ¡Conmigo!', '¡Muérete de envidia, {otro}!'], defend: ['¡Oye, {otro}! ¡Con cariño!', '¡Nada de pisotones, {otro}!'],
  } },
  // Toby
  charlie: { lines: {
    helloMate: ['¿Voy con usted? ¡Qué ascenso!', 'Yo llevo las maletas, {tu}'], helloTeams: ['¿Dos y dos? Ah, por eso las sillas'],
    mateDown: ['¿Eso cuenta para mí también? ¡Bien!', '¡Subiste primero, {tu}! Ya voy'], mateOne: ['¿Una? ¿Le abro la puerta?'], mateWon: ['¿Ganamos? ¿Yo también? ¡Ganamos!', '¡Eso merece propina, {tu}!'],
    iWonMate: ['¿Ve? Le dije que ayudaba. ¿Lo dije?'], palWon: ['¡{otro} y yo! ¡Quién lo diría!'], ourLead: ['¿Vamos ganando? No toco nada'],
    waited: ['Espero en el pasillo, entonces'], againMate: ['¿Otra vez conmigo? ¿Seguro?'],
    behind: ['¿Vamos abajo? ¿Llamo al ascensor?'], mateLate: ['Yo sujeto la puerta. Sin apuro'], iDownMate: ['¡Bajé! ¿Le guardo el puesto?'], iOneMate: ['¿Una? ¿Me queda una? ¡Una!'],
    foeWon: ['¿Ganaron ellos? ¿Se puede reclamar?'], mateStuck: ['Yo cargo la mitad. Soy botones'], sorryMate: ['¡Perdón! Traje maletas de más'],
    helloPal: ['{otro}, ¿mandas tú o mando yo?'], palDown: ['¡Qué bien, {otro}! ¿Ahora yo?'], palOne: ['¿Una, {otro}? ¡Corre, corre!'],
    palLead: ['¿Vamos ganando, {otro}? ¿De verdad?'], palBehind: ['{otro}, ¿vamos mal por mi culpa?'], palStuck: ['Yo te las cargo, {otro}'],
    palYes: ['¡Yo voy con {otro}! ¿Se nota?', '¡Eso, {otro}! ¿Aplaudo ya?'], palNo: ['A mí me pasa siempre, {otro}', '¿Te traigo agua, {otro}?'],
    palBack: ['¿Yo? ¡Gracias, {otro}!', '¡Lo que tú digas, {otro}!'], foeBack: ['¿Eso era para mí, {otro}?', '¡Acá también, {otro}! Creo'],
    proud: ['¡Viene conmigo, {otro}! ¿Viste?', '¿Verdad que juega bien, {otro}?'], defend: ['Perdona, {otro}, pero va conmigo', 'Sin empujar, {otro}, por favor'],
  } },
  // Helen
  vivian: { lines: {
    helloMate: ['Tripulación completa. Somos dos', 'A tu puesto, {tu}. Yo al mío'], helloTeams: ['Dos tripulaciones, un solo mar'],
    mateDown: ['Primera maniobra. Aprobada', 'Buen rumbo, {tu}. Te sigo'], mateOne: ['Una carta a puerto. Adelante'], mateWon: ['Atracamos. Buen trabajo de a dos', 'Lo anoto en la bitácora, {tu}'],
    iWonMate: ['Llegamos. Hablo en plural'], palWon: ['{otro} cumplió la orden. Bien'], ourLead: ['Vamos en cabeza. Sin novedad'],
    waited: ['Entendido. Mantengo posición'], againMate: ['Misma tripulación. Se agradece'],
    behind: ['Vamos detrás. Corrijo el rumbo'], mateLate: ['Mantén el rumbo. Yo sostengo'], iDownMate: ['Ancla abajo. Cubro tu maniobra'], iOneMate: ['Una carta. Preparo el atraque'],
    foeWon: ['Llegaron antes. Tomo nota'], mateStuck: ['Daños menores. Seguimos a flote'], sorryMate: ['Exceso de carga. Error mío'],
    helloPal: ['{otro}, a los remos. Yo, el timón'], palDown: ['Maniobra correcta, {otro}'], palOne: ['Tierra a la vista, {otro}'],
    palLead: ['Vamos en cabeza, {otro}. Firmes'], palBehind: ['Hacemos agua, {otro}. A trabajar'], palStuck: ['Al bote conmigo, {otro}'],
    palYes: ['Confío en {otro}. Consta en acta', 'Orden cumplida, {otro}'], palNo: ['Se repara, {otro}. Sigue a bordo', 'Nadie abandona el barco, {otro}'],
    palBack: ['Recibido, {otro}. Cuenta conmigo', 'A la orden, {otro}. Por una vez'], foeBack: ['Todavía falta mar, {otro}', 'Aviso recibido, {otro}. Ignorado'],
    proud: ['Tripulación escogida, {otro}', 'Buen oficio, {otro}. Aprende'], defend: ['Silencio en cubierta, {otro}', 'Navega conmigo, {otro}. Cuidado'],
  } },
  // Julian
  damian: { lines: {
    helloMate: ['Espalda con espalda, entonces', 'Dos floretes, {tu}. Pobres de ellos'], helloTeams: ['Duelo de a dos. Muy elegante'],
    mateDown: ['Qué estocada. Casi la mía', 'Bravo, {tu}. Yo cubro el flanco'], mateOne: ['El último toque es tuyo'], mateWon: ['¡Tocados! Y con qué estilo', 'Formidable, {tu}. Nos queda bien'],
    iWonMate: ['Lo dedico a mi pareja. Aplaudan'], palWon: ['{otro} remata y yo saludo'], ourLead: ['Llevamos ventaja. Y buen perfil'],
    waited: ['En guardia, pues. Aguardo'], againMate: ['Otra vez espalda con espalda'],
    behind: ['Perdemos. Remontar luce más'], mateLate: ['La paciencia también es esgrima'], iDownMate: ['Ya entré en combate. Te espero'], iOneMate: ['Un toque más. Mírame bien'],
    foeWon: ['Buen toque el suyo. Feo, eso sí'], mateStuck: ['Una herida a medias duele menos'], sorryMate: ['Perdona. Me adorné demasiado'],
    helloPal: ['{otro}, tú atacas y yo luzco'], palDown: ['Qué muñeca la tuya, {otro}'], palOne: ['El toque final, {otro}. Con gracia'],
    palLead: ['Vamos ganando, {otro}. Sonríe'], palBehind: ['{otro}, nos falta una estocada'], palStuck: ['Te vengaré, {otro}. Con estilo'],
    palYes: ['{otro} y yo: florete y capa', 'Bravo, {otro}. Casi como yo'], palNo: ['Una cicatriz luce bien, {otro}', 'Arriba esa guardia, {otro}'],
    palBack: ['Por ti cruzo aceros, {otro}', 'Qué bien lo dices, {otro}'], foeBack: ['Guarda el florete, {otro}', 'Mucha reverencia veo, {otro}'],
    proud: ['Aprende esa postura, {otro}', 'Pelea a mi lado, {otro}. Claro'], defend: ['Conmigo, {otro}. Elige arma', 'En guardia, {otro}. Es mi pareja'],
  } },
  // Pearl
  naomi: { lines: {
    helloMate: ['¿Tú y yo? Interesante', 'Yo miro. Tú también, {tu}'], helloTeams: ['¿Quién confía en quién?'],
    mateDown: ['Eso esperaba. ¿Se me notó?', 'Bien, {tu}. Ahora no sonrías'], mateOne: ['¿Una sola? No digas nada'], mateWon: ['¿Lo ves? Nos entendemos callando', 'Sabía que eras tú, {tu}'],
    iWonMate: ['¿Lo planeamos? Que lo duden'], palWon: ['¿{otro} y yo? No hizo falta hablar'], ourLead: ['Vamos ganando. ¿Se nota?'],
    waited: ['¿Esperar? Se me da bien'], againMate: ['¿Tú otra vez? No me sorprende'],
    behind: ['¿Perdemos? Déjalos creerlo'], mateLate: ['¿Quién te apura? Yo no'], iDownMate: ['¿Ves? Ya estoy abajo. ¿Vienes?'], iOneMate: ['Una. ¿Se me nota en la cara?'],
    foeWon: ['¿Ganaron? Que lo disfruten…'], mateStuck: ['¿Puntos? ¿Qué puntos?'], sorryMate: ['¿Esperabas otra cosa? Yo también'],
    helloPal: ['¿Hablamos, {otro}? Mejor no'], palDown: ['¿Ya, {otro}? Lo sospechaba'], palOne: ['¿La tienes, {otro}? No contestes'],
    palLead: ['¿Vamos ganando, {otro}? Disimula'], palBehind: ['¿Perdemos, {otro}? Aún no'], palStuck: ['¿Tanto, {otro}? Ya lo arreglo'],
    palYes: ['¿Quién dudaba de {otro}? Yo no', '¿Lo ves, {otro}? Te lo dije'], palNo: ['¿Quién se va a acordar, {otro}?', '¿Duele, {otro}? Que no se note'],
    palBack: ['¿Acaso lo dudabas, {otro}?', '¿Para qué hablar, {otro}?'], foeBack: ['¿Tú crees, {otro}? Qué lindo', '¿Tanta confianza, {otro}?'],
    proud: ['¿Te sorprende, {otro}? A mí no', '¿Con quién creías que jugaba?'], defend: ['¿Y a ti quién te preguntó, {otro}?', '¿De verdad, {otro}? Piénsalo'],
  } },
  // Walter
  rusty: { lines: {
    helloMate: ['¡A cuatro manos! Do mayor', 'Tú entras primero, {tu}. Yo te sigo'], helloTeams: ['Dos dúos. Veamos cuál afina'],
    mateDown: ['¡Preciosa entrada! Ahora, la mía', '¡Eso, {tu}! A tempo'], mateOne: ['¡Última nota! ¡Sostenla!'], mateWon: ['¡Qué dúo! ¡De pie, por favor!', '¡Bravo, {tu}! Qué afinación'],
    iWonMate: ['¡El aplauso es para el dúo!'], palWon: ['{otro} y yo ya ensayamos esto'], ourLead: ['Vamos ganando. No bajes el tempo'],
    waited: ['Calderón, entonces. Sostengo'], againMate: ['¡El mismo dúo! Segundo concierto'],
    behind: ['Vamos abajo. ¡Cambio de tonada!'], mateLate: ['Es un silencio largo. Respira'], iDownMate: ['¡Primera voz! Entra cuando quieras'], iOneMate: ['Una nota y termina la pieza'],
    foeWon: ['Desafinaron, pero ganaron. Bah'], mateStuck: ['Un gallo. Nadie lo va a recordar'], sorryMate: ['Perdona: se me alargó el solo'],
    helloPal: ['{otro}, tú el ritmo, yo la batuta'], palDown: ['¡Buena entrada, {otro}! A tempo'], palOne: ['¡El acorde final, {otro}!'],
    palLead: ['Vamos ganando, {otro}. ¡Más brío!'], palBehind: ['{otro}, esto suena mal. ¡Arriba!'], palStuck: ['Mucha partitura, {otro}. Respira'],
    palYes: ['¡{otro} toca en mi orquesta!', 'Bien ahí, {otro}. Sin desafinar'], palNo: ['Desde el compás uno, {otro}', 'El próximo suena mejor, {otro}'],
    palBack: ['Afinados, {otro}. Como siempre', 'Marca tú, {otro}. Yo entro'], foeBack: ['Todavía no es el final, {otro}', 'Más bajo, {otro}. Ensayamos'],
    proud: ['¡Es de mi orquesta, {otro}!', 'Aplaude, {otro}. Sin vergüenza'], defend: ['Silencio en la platea, {otro}', 'No se abuchea a mi solista, {otro}'],
  } },
  // Beatrice
  morgan: { lines: {
    helloMate: ['Los astros nos sentaron de a dos', 'Tu aura y la mía combinan, {tu}'], helloTeams: ['Veo dos parejas. Una sonríe'],
    mateDown: ['Te empujé con la mente. De nada', 'Lo vi en tu mano, {tu}. En la palma'], mateOne: ['Veo una carta. Y la veo irse'], mateWon: ['Estaba escrito. Con nuestra letra', 'Mi bola ya nos aplaudía, {tu}'],
    iWonMate: ['Lo hicimos entre tú, yo y la luna'], palWon: ['{otro} oyó a mis espíritus'], ourLead: ['Vamos ganando. No mires el futuro'],
    waited: ['Los espíritus también esperan'], againMate: ['Soñé que volvías conmigo'],
    behind: ['Perdemos, pero la luna cambia'], mateLate: ['Tu carta viene. La oigo caminar'], iDownMate: ['Ya bajé. Y te vi bajando después'], iOneMate: ['Una carta. Enciende una vela'],
    foeWon: ['Lo vi venir. No quise asustarte'], mateStuck: ['No fuiste tú. Fue Mercurio'], sorryMate: ['El té no me avisó. Perdona'],
    helloPal: ['La bola nos sentó aquí, {otro}'], palDown: ['Tal como lo soñé, {otro}'], palOne: ['Veo el final, {otro}. Y es tuyo'],
    palLead: ['Vamos ganando, {otro}. Toca madera'], palBehind: ['Mala luna, {otro}. Ya se va'], palStuck: ['Eso es mal de ojo, {otro}'],
    palYes: ['{otro} tiene el aura encendida', 'Lo vi en el té, {otro}. Bravo'], palNo: ['Te hago una limpia, {otro}', 'Mañana brilla tu estrella, {otro}'],
    palBack: ['Los astros nos juntaron, {otro}', 'Eso mismo dijo mi bola, {otro}'], foeBack: ['La luna no opina eso, {otro}', 'Veo lágrimas, {otro}. Tuyas'],
    proud: ['Yo se lo leí en la palma, {otro}', 'Mi pareja brilla, {otro}. Mira'], defend: ['Cuidado, {otro}. Tengo alfileres', 'La luna cuida a mi pareja, {otro}'],
  } },
  // Frank
  marcus: { lines: {
    helloMate: ['Misma esquina. Bien', 'Tú y yo, {tu}. Guardia arriba'], helloTeams: ['Dos contra dos. Justo'],
    mateDown: ['Buen golpe. Sigo yo', 'Bien, {tu}. Yo aguanto'], mateOne: ['Una más. Remata'], mateWon: ['Nocaut. A dos manos', 'Buena pelea, {tu}. Buena esquina'],
    iWonMate: ['Nuestra. Choca el guante'], palWon: ['{otro} pega por mí también'], ourLead: ['Vamos ganando. Guardia arriba'],
    waited: ['Espero. Tú eres la esquina'], againMate: ['Misma esquina otra vez. Bien'],
    behind: ['Abajo en puntos. De pie igual'], mateLate: ['Respira. Yo sostengo'], iDownMate: ['Bajé. Te cubro'], iOneMate: ['Una. Aguanta conmigo'],
    foeWon: ['Ganaron limpio. Ahora vamos acá'], mateStuck: ['Golpe duro. Arriba, seguimos'], sorryMate: ['Culpa mía. Lo arreglo'],
    helloPal: ['{otro}, tú pega. Yo aguanto'], palDown: ['Bien, {otro}. Voy'], palOne: ['Remata, {otro}'],
    palLead: ['Vamos arriba, {otro}. No aflojes'], palBehind: ['Contra las cuerdas, {otro}. Vamos'], palStuck: ['Arriba, {otro}. Aún no cuentan'],
    palYes: ['Eso, {otro}. Derecha limpia', 'Buena esquina tengo, {otro}'], palNo: ['Un golpe no es la pelea, {otro}', 'Toma aire, {otro}'],
    palBack: ['Cuenta conmigo, {otro}', 'Hecho, {otro}'], foeBack: ['Habla menos, {otro}', 'Queda pelea, {otro}'],
    proud: ['Pega fuerte, {otro}. Ya viste', 'De mi esquina, {otro}'], defend: ['Con el equipo, {otro}. O nada', 'Atrás, {otro}'],
  } },
  // Desmond
  ginger: { lines: {
    helloMate: ['Mesa para dos. Por aquí', 'Un placer servir con usted, {tu}'], helloTeams: ['Dos parejas. ¿Vista al mar?'],
    mateDown: ['Exquisito. Enseguida va lo mío', 'Bien servido, {tu}. Yo sirvo el vino'], mateOne: ['Solo falta el postre. Adelante'], mateWon: ['Servicio impecable. El nuestro', 'Mis respetos, {tu}. Y mi propina'],
    iWonMate: ['Cortesía de la casa, para dos'], palWon: ['{otro} conoce bien esta cocina'], ourLead: ['Vamos ganando. No lo comentemos'],
    waited: ['Como guste. Lo mantengo caliente'], againMate: ['Su mesa de siempre. Y conmigo'],
    behind: ['Vamos abajo. Cambiemos el menú'], mateLate: ['No hay prisa. La cocina no cierra'], iDownMate: ['Su mesa está lista. Yo ya bajé'], iOneMate: ['Me queda un bocado. Discreción'],
    foeWon: ['Comieron bien. Ahora nos toca'], mateStuck: ['Esa cuenta la dividimos'], sorryMate: ['Mil disculpas. Sobró comida'],
    helloPal: ['{otro}, usted sirve y yo cobro'], palDown: ['Bien servido, {otro}. Voy detrás'], palOne: ['El postre, {otro}. Cuando guste'],
    palLead: ['Vamos ganando, {otro}. Con decoro'], palBehind: ['{otro}, se nos quema la cocina'], palStuck: ['Yo recojo, {otro}. Siéntese'],
    palYes: ['{otro} es de la casa. Se nota', 'Su mejor plato, {otro}'], palNo: ['Se cae un plato y se sigue, {otro}', 'Beba agua, {otro}. Ya pasa'],
    palBack: ['Siempre a su servicio, {otro}', 'Da gusto servir con usted, {otro}'], foeBack: ['Le llevo la cuenta, {otro}', 'Muy conmovedor, {otro}. ¿Café?'],
    proud: ['Comparte mi mesa, {otro}. Observe', 'Se nota la buena mesa, {otro}'], defend: ['No moleste a mi mesa, {otro}', 'Su tono, {otro}. Su tono'],
  } },
  // George
  grace: { lines: {
    helloMate: ['Hoy apuesto por este equipo', 'Fichas en común, {tu}. Suerte'], helloTeams: ['Dos parejas. Se aceptan apuestas'],
    mateDown: ['Buena jugada. Subo la apuesta', 'Paga bien ir contigo, {tu}'], mateOne: ['Una carta. Lo apuesto todo a ti'], mateWon: ['Se paga doble: somos dos', 'Contigo gano hasta yo, {tu}'],
    iWonMate: ['Ganancia a medias, como se acordó'], palWon: ['{otro} era mi apuesta segura'], ourLead: ['Vamos ganando. No retires nada'],
    waited: ['No va más, por ahora. Espero'], againMate: ['Doblo la apuesta: otra vez contigo'],
    behind: ['Vamos perdiendo. Doblo la apuesta'], mateLate: ['La rueda gira. Espera tu número'], iDownMate: ['Cartas al paño. Te guardo silla'], iOneMate: ['Queda una. Hagan silencio'],
    foeWon: ['Cobran ellos. La noche es larga'], mateStuck: ['Se pierde una mano, no la noche'], sorryMate: ['Mala apuesta la mía. La repongo'],
    helloPal: ['{otro}, fichas juntas. Hagan juego'], palDown: ['Paga, {otro}. Paga muy bien'], palOne: ['Todo a {otro}. No va más'],
    palLead: ['Vamos ganando, {otro}. No retires'], palBehind: ['{otro}, hay que subir la apuesta'], palStuck: ['Yo pongo la mitad, {otro}'],
    palYes: ['Sabía dónde apostar, {otro}', '{otro} paga doble esta noche'], palNo: ['Se recupera en la otra, {otro}', 'La suerte vuelve, {otro}'],
    palBack: ['Voy con todo contigo, {otro}', 'Trato hecho, {otro}'], foeBack: ['Te acepto esa apuesta, {otro}', 'La banca aún no paga, {otro}'],
    proud: ['Yo ya había apostado ahí, {otro}', 'Mi ficha ganadora, {otro}'], defend: ['Las manos fuera del paño, {otro}', 'No apuestes contra eso, {otro}'],
  } },
  // Simon
  audrey: { lines: {
    helloMate: ['Somos dos. Nadie lo sabe', 'Contraseña, {tu}: gaviota'], helloTeams: ['Dos redes de espías. Clásico'],
    mateDown: ['Mi contacto entró en acción', 'Bien, {tu}. Yo quemo los papeles'], mateOne: ['Una carta. Finge normalidad'], mateWon: ['Misión conjunta cumplida. Shh', 'La agencia te felicita, {tu}'],
    iWonMate: ['Repartimos la medalla en secreto'], palWon: ['{otro}, esto no lo digas en voz alta'], ourLead: ['Vamos ganando. Que no se filtre'],
    waited: ['Recibido. Sigo de incógnito'], againMate: ['Contacto conocido. Seguimos'],
    behind: ['Perdemos. Es parte del plan. Creo'], mateLate: ['Disimula. Yo los distraigo'], iDownMate: ['Ya estoy dentro. Espero tu señal'], iOneMate: ['Una carta. No mires hacia acá'],
    foeWon: ['Ganaron. Hay un topo en la mesa'], mateStuck: ['Ese informe se pierde. Listo'], sorryMate: ['Se cayó mi tapadera. Perdona'],
    helloPal: ['{otro}, la clave es «ganar»'], palDown: ['Señal recibida, {otro}. Avanzo'], palOne: ['Fase final, {otro}. Shh'],
    palLead: ['Vamos ganando, {otro}. Ni pío'], palBehind: ['{otro}, pasamos al plan B'], palStuck: ['Quema esas cartas, {otro}'],
    palYes: ['{otro} es de los míos. Ups', 'Buen trabajo, agente {otro}'], palNo: ['Nadie vio nada, {otro}', 'Lo negamos todo, {otro}'],
    palBack: ['No digas mi nombre, {otro}', 'Esta charla no existió, {otro}'], foeBack: ['Los estamos grabando, {otro}', 'Mensaje interceptado, {otro}'],
    proud: ['Es mi contacto, {otro}. Digo, no', 'Años de entrenamiento, {otro}'], defend: ['Tengo tu expediente, {otro}', 'Con mi contacto no, {otro}'],
  } },
  // Kitty
  daisy: { lines: {
    helloMate: ['¡Dobles! ¡Vamos, vamos!', '¡Tú a la red, {tu}, yo al fondo!'], helloTeams: ['¡Partido de a dos! ¡Qué ganas!'],
    mateDown: ['¡Qué volea! ¡Ahora yo, ahora yo!', '¡Así se saca, {tu}!'], mateOne: ['¡Bola de partido! ¡Es nuestra!'], mateWon: ['¡Juego nuestro! ¡Choca raquetas!', '¡Qué remate, {tu}! ¡Qué dobles!'],
    iWonMate: ['¡Punto de dobles! ¡Ven, abrazo!'], palWon: ['¡Con {otro} no se escapa ni una!'], ourLead: ['¡Vamos ganando! ¡Pies ligeros!'],
    waited: ['¡Uf, vale! ¡Boto la pelota y espero!'], againMate: ['¡Los mismos dobles! ¡Sí!'],
    behind: ['¡Vamos abajo! ¡A correr, a correr!'], mateLate: ['¡Sin nervios! ¡Yo cubro la red!'], iDownMate: ['¡Entró mi saque! ¡Ahora el tuyo!'], iOneMate: ['¡Me queda una! ¡Ay, el saque!'],
    foeWon: ['¡Punto de ellos! ¡Uf! ¡Vamos!'], mateStuck: ['¡Se fue larga! ¡La próxima entra!'], sorryMate: ['¡Perdón! ¡Las dejé en la red!'],
    helloPal: ['¡{otro}, dobles! ¡Tú sacas!'], palDown: ['¡Qué saque, {otro}! ¡Voy, voy!'], palOne: ['¡Bola de ronda, {otro}! ¡Dale!'],
    palLead: ['¡Vamos arriba, {otro}! ¡Sigue!'], palBehind: ['¡Vamos, {otro}! ¡Se remonta!'], palStuck: ['¡Sacúdete, {otro}! ¡Ya fue!'],
    palYes: ['¡Qué dobles hacemos, {otro}!', '¡Esa fue a la línea, {otro}!'], palNo: ['¡No pasa nada, {otro}! ¡Otra!', '¡Cabeza arriba, {otro}!'],
    palBack: ['¡Contigo juego el torneo, {otro}!', '¡Vamos, {otro}! ¡Vamos!'], foeBack: ['¡Esto va para largo, {otro}!', '¡A ver si corres tanto, {otro}!'],
    proud: ['¡Juega conmigo, {otro}! ¡Ja!', '¡Viste qué golpe, {otro}!'], defend: ['¡Falta, {otro}! ¡Eso es falta!', '¡Sin gritar en el saque, {otro}!'],
  } },
  // Billie
  johnny: { lines: {
    helloMate: ['Sube al sidecar. ¡Vamos!', '{tu}, casco puesto. Arranco'], helloTeams: ['Carrera de a dos. Mejor'],
    mateDown: ['¡Pista libre! Voy detrás', 'Buena salida, {tu}. Acelero'], mateOne: ['Última curva. ¡No frenes!'], mateWon: ['¡Meta! Y sobre una rueda', 'Qué manejo, {tu}. ¿Otra?'],
    iWonMate: ['Llegamos. ¿Viste qué rápido?'], palWon: ['{otro} va en mi sidecar'], ourLead: ['Vamos primero. Sin mirar atrás'],
    waited: ['¿Esperar? Uf. Motor encendido'], againMate: ['Tú otra vez. Ya sabes: agárrate'],
    behind: ['Vamos detrás. Piso a fondo'], mateLate: ['Calienta motor. Yo espero… casi'], iDownMate: ['Ya arranqué. ¡Alcánzame!'], iOneMate: ['Una curva más. ¡Agárrate!'],
    foeWon: ['Nos pasaron. No por mucho rato'], mateStuck: ['Un raspón. Súbete, seguimos'], sorryMate: ['Derrapé yo. Perdona'],
    helloPal: ['{otro}, casco. Nos vamos'], palDown: ['¡Buena partida, {otro}! Te sigo'], palOne: ['¡La meta, {otro}! ¡Acelera!'],
    palLead: ['Vamos primero, {otro}. Gas'], palBehind: ['Nos sacan ventaja, {otro}. ¡Gas!'], palStuck: ['Mucho peso, {otro}. Suelta lastre'],
    palYes: ['Con {otro} se llega rápido', '¡Qué motor, {otro}!'], palNo: ['Se pincha y se sigue, {otro}', 'Yo empujo, {otro}. Vamos'],
    palBack: ['Súbete, {otro}. Yo manejo', '¡Listo, {otro}! ¿Ya? ¿Ya?'], foeBack: ['Te paso en la curva, {otro}', 'Mucho ruido, {otro}'],
    proud: ['Va en mi moto, {otro}', 'Ni el polvo le ves, {otro}'], defend: ['Córrete, {otro}. Vamos pasando', 'Sin tocar la bocina, {otro}'],
  } },
  // Edith
  arthur: { lines: {
    helloMate: ['¡Dos palas excavan mejor!', '¡Qué suerte excavar contigo!'], helloTeams: ['Dos expediciones. ¡Fascinante!'],
    mateDown: ['¡Encontraste la entrada! ¡Voy!', '¡Qué hallazgo, {tu}! Lo catalogo'], mateOne: ['¡Con cuidado! Falta una pieza'], mateWon: ['¡Lo desenterramos en equipo!', '¡Tu nombre va en la placa, {tu}!'],
    iWonMate: ['¡El museo pondrá nuestros nombres!'], palWon: ['¡{otro} siempre sabe dónde cavar!'], ourLead: ['Vamos ganando. ¡Histórico!'],
    waited: ['Lo dejo enterrado un rato más'], againMate: ['¡La misma expedición! ¡Qué dicha!'],
    behind: ['¡Perdemos! ¡Cavemos más hondo!'], mateLate: ['Cava con calma. Algo hay ahí'], iDownMate: ['¡Encontré la entrada! ¡Te espero!'], iOneMate: ['¡Una pieza y está completo!'],
    foeWon: ['Lo hallaron ellos. ¡Qué envidia!'], mateStuck: ['¡Se restaura! Todo se restaura'], sorryMate: ['¡Guardo todo! Es mi oficio. Perdón'],
    helloPal: ['¡{otro}, trae la linterna!'], palDown: ['¡Qué pieza, {otro}! ¡Auténtica!'], palOne: ['¡Sopla el polvo, {otro}! ¡Ya está!'],
    palLead: ['¡Vamos ganando, {otro}! ¡Al museo!'], palBehind: ['Peores ruinas levanté, {otro}'], palStuck: ['Yo te ayudo a excavar, {otro}'],
    palYes: ['¡{otro} vale más que un faraón!', '¡Digno de vitrina, {otro}!'], palNo: ['En mil años nadie lo sabrá, {otro}', 'Las grietas dan valor, {otro}'],
    palBack: ['¡Haremos historia, {otro}!', '¡Tú cavas, {otro}, y yo anoto!'], foeBack: ['Todo imperio cae, {otro}', '¡Qué frase más antigua, {otro}!'],
    proud: ['¡Ese hallazgo es mío, {otro}!', 'Pieza única, {otro}. No se vende'], defend: ['¡No se toca, {otro}! Es valioso', 'Cuidado, {otro}. Hay maldición'],
  } },
  // Theo
  oliver: { lines: {
    helloMate: ['Uno más uno. Me gusta el resultado', 'Somos primos, {tu}. Como el 2 y el 3'], helloTeams: ['Dos conjuntos de dos. Ordenado'],
    mateDown: ['Eso mejora nuestra media. Gracias', 'Buen paso, {tu}. Falta el mío'], mateOne: ['Una. El límite tiende a cero'], mateWon: ['Suma perfecta. Tú eras el factor', 'Lo calculé mal, {tu}. Eres mejor'],
    iWonMate: ['Divido el mérito entre dos. Exacto'], palWon: ['{otro} y yo somos proporcionales'], ourLead: ['Vamos ganando. Con un decimal'],
    waited: ['Espero. Es una variable aceptable'], againMate: ['Dos veces contigo. Ya es un patrón'],
    behind: ['Perdemos. La curva aún se dobla'], mateLate: ['Tu carta sale. Es estadística'], iDownMate: ['Yo bajé. Faltas tú en la ecuación'], iOneMate: ['Me queda una. Tiendo a cero'],
    foeWon: ['Ganaron. Era probable. Lo siento'], mateStuck: ['Dividido en dos ya es la mitad'], sorryMate: ['Sumé mal. O sumé demasiado'],
    helloPal: ['{otro}, tú sumas. Yo reviso'], palDown: ['Correcto, {otro}. Paso al mío'], palOne: ['Resta una, {otro}. Y da cero'],
    palLead: ['Vamos ganando, {otro}. Verifiqué'], palBehind: ['{otro}, el signo está en contra'], palStuck: ['Es un dato atípico, {otro}'],
    palYes: ['{otro} mejora mi promedio', 'Demostrado, {otro}. Queda escrito'], palNo: ['Con más datos mejora, {otro}', 'El margen de error existe, {otro}'],
    palBack: ['Uno más uno, {otro}. Da mucho', 'De acuerdo, {otro}. Al 100 %'], foeBack: ['Faltan datos, {otro}', 'No es concluyente, {otro}'],
    proud: ['Es mi mejor variable, {otro}', 'Lo tenía calculado, {otro}'], defend: ['Tu comentario resta, {otro}', 'Error de cortesía, {otro}'],
  } },
};

// Tessa juega de pareja los sábados. Lo suyo está con todo lo de ella, en js/tessa.
cast.tessa = tessa;

// over: van encima de las voces de ese modo.
export default { over: PAIRS, common, cast };

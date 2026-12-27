// Las cartas de Tessa: quince, en orden. Es una sola historia y aquí sólo hay textos; cuándo llega cada una lo dice engine.js y cómo se arma, compose.js.
//   id       también es su postal: img/letters/<id>.webp
//   with     quiénes firman con ella, si alguien
//   text     sus párrafos. {tu}: el nombre de quien juega; si no lo puso, la frase se arregla sola
//   replies  lo que se le puede contestar: { id: lo que se guarda, say: lo que se lee en el botón, back: con qué parte la carta siguiente }
//   silence  con qué parte la siguiente si no se le contestó: con cariño y sin reproche
// Ninguna dice que es la última, porque se van a sumar más (Victor): la que va al final deja algo por contar y no promete un día. Contesta al tiro, en una posdata, y sus respuestas sirven también para partir la que venga cuando se escriba otra.
// Van dirigidas a una mujer. Los id no se cambian: están en lo guardado. Para sumar una carta se agrega al final, con su postal, y `npm test` avisa si le falta algo: a quien ya leyó todas le llega sola.
// La historia: Tessa encuentra una carta que su abuela nunca le mandó a su mejor amiga, W., la que conoció jugando en Londres (talk/cities.js), y la busca por el mundo para entregársela.
// W. deja un paragüitas violeta donde pasa: hay un paraguas violeta en cada postal. Lo que Tessa no sabe, hasta Samarcanda, es que W. también la busca a ella; en Hoi An y en Katmandú va por el fondo del dibujo.
// Cómo están escritas (lo pidió Victor: naturales, que se entiendan a la primera): una escena por carta, contada en orden, con frases completas, alguien que habla y un final que deja con ganas de la próxima.
export const LETTERS = [
  { id: 'atenas', place: 'Atenas', country: 'Grecia',
    text: [
      '¡Estoy en Atenas! Vine porque encontré algo entre las cosas de mi abuela: una carta que le escribió a su mejor amiga y que nunca le mandó. Quiero encontrar a esa amiga y entregársela yo misma. Solo sé que su nombre empieza con W y que siempre andaba con un paraguas violeta.',
      'Hoy jugué con un pescador que baraja con una sola mano. Me ganó tres veces seguidas y se rió tanto que casi se cae de la silla. Pero cuando le mostré el sobre, se puso serio y me dijo: «Yo conozco a esa mujer».',
      'En tres días te cuento qué más me dijo. Todavía no me lo creo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó mi primera carta. Así siento que este viaje lo hacemos juntas.' },
      { id: 'sobre', say: '¿Qué dirá la carta?', back: 'Me preguntaste qué dirá la carta de mi abuela. No lo sé, y me muero de ganas de abrirla. Pero no es para mí, así que sigue cerrada.' },
      { id: 'mano', say: '¿Aprendiste a barajar así?', back: 'Me preguntaste si aprendí a barajar con una mano. Practiqué toda la noche en el hotel y boté un florero. Mejor sigo usando las dos.' },
    ],
    silence: 'No sé si te llegó mi primera carta, pero te sigo contando igual, porque esto se puso bueno.' },

  { id: 'napoles', place: 'Nápoles', country: 'Italia',
    text: [
      'El pescador me contó que la amiga de mi abuela viaja por el mundo jugando cartas, y que siempre pasa por una pizzería de Nápoles. Así que vine. «¡Claro que la conozco!», me dijo el cocinero. «Pide limonada y deja un paragüitas violeta en el vaso. Se fue ayer».',
      'Me senté a pensar qué hacer, y de repente un perro callejero me robó el joker de la mano. Lo perseguí seis cuadras, con toda la calle gritándome por dónde iba. Cuando por fin lo alcancé, dejó la carta en mis zapatos y se sentó a mirarme, muy orgulloso.',
      'Me siguió hasta el hotel y no se quiere ir. Le puse Comodín. ¿Tú crees que me dejen viajar con él? En tres días te cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Me alegra que te haya gustado. Le leí a Comodín la parte donde sale él y movió la cola.' },
      { id: 'quedate', say: '¡Quédate con él!', back: 'Me dijiste que me quedara con Comodín y te hice caso. Ya tiene pañuelo propio y duerme en mi cama. Yo duermo en la orilla.' },
      { id: 'joker', say: '¿Y el joker se salvó?', back: 'Sí, el joker se salvó, pero quedó con la marca de dos colmillos. Ahora, cada vez que me sale, todos saben que lo tengo.' },
    ],
    silence: '¿Te acuerdas del perro que me robó el joker? Se quedó conmigo. Ya tiene pañuelo propio y duerme en mi cama. Yo duermo en la orilla.' },

  { id: 'amsterdam', place: 'Ámsterdam', country: 'Países Bajos', with: 'Comodín',
    text: [
      'Estamos en Ámsterdam. Ningún hotel aceptaba perros, pero una señora nos arrendó una pieza en su barco. Esa noche había un torneo de cartas en la cubierta y me inscribí solo para pasar el rato.',
      '¡Y gané! ¡Es mi primer torneo, {tu}! Me puse a gritar, Comodín se puso a ladrar y los vecinos salieron a las ventanas a ver qué pasaba. El premio era un queso tan grande que tuve que levantarlo con las dos manos.',
      'Después me pidieron firmar el libro de ganadores, y casi me caigo al canal. En la línea de arriba decía: «W., camino a Escocia». ¡Es ella! Mañana mismo partimos. Te escribo en tres días.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó lo del torneo. Yo todavía se lo cuento a gente que ni me preguntó.' },
      { id: 'campeona', say: '¡Felicitaciones, campeona!', back: 'Gracias por felicitarme. Leí tu respuesta en voz alta en el tren, y una señora que no conozco también me aplaudió.' },
      { id: 'queso', say: '¿Qué hiciste con el queso?', back: 'Me preguntaste por el queso. Lo repartí entre los vecinos y guardé un pedazo para el viaje. Comodín lo encontró antes que yo.' },
    ],
    silence: 'Espero que estés muy bien. Yo sigo tan feliz por el torneo que ya se lo conté a todo el tren.' },

  { id: 'edimburgo', place: 'Edimburgo', country: 'Escocia', with: 'Comodín',
    text: [
      'En Edimburgo hay tanto viento que hoy se me volaron las cartas en plena partida. Salí corriendo detrás de ellas cerro abajo. Comodín me trajo casi todas, y de pasada volvió con el sombrero de un señor. Todavía no encontramos al dueño.',
      'Un gaitero se rió un buen rato de nosotros y después nos convidó té. Le pregunté por una señora de paraguas violeta. «Estuvo aquí la semana pasada», me dijo. «Siempre pide dos tazas: una para ella y otra para una amiga que ya no puede venir».',
      'Esa amiga es mi abuela, {tu}. No supe qué decir. El gaitero cree que se fue a Islandia, a ver las luces del cielo. En tres días te cuento si la alcanzamos.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Me alegró mucho tu respuesta. Con el frío que hace aquí, saber de ti abriga.' },
      { id: 'abrigo', say: '¡Abrígate, por favor!', back: 'Me pediste que me abrigara y te hice caso. Llevo tanta ropa encima que Comodín me ladró, porque no me reconoció.' },
      { id: 'taza', say: 'Qué linda la segunda taza', back: 'A mí también me emocionó lo de la segunda taza. Desde ese día yo también pido dos, y le cuento a mi abuela cómo vamos.' },
    ],
    silence: 'Sigo pensando en esa segunda taza de té. Qué ganas de encontrar luego a esa señora y darle un abrazo.' },

  { id: 'reikiavik', place: 'Reikiavik', country: 'Islandia', with: 'Comodín',
    text: [
      'Llegamos a Islandia de noche y con nieve hasta las rodillas. Compré dos chocolates calientes, me senté en un trineo y me puse a jugar cartas con los guantes puestos.',
      'De repente Comodín empezó a aullar. Miré para arriba y el cielo entero se había puesto verde y rosado, y se movía despacito, como una cortina. Se me cayeron las cartas y también unas lágrimas. Mi abuela siempre quiso ver esto y nunca pudo.',
      'Recién después vi que mi taza tenía un paragüitas violeta. La niña del café me explicó: «Me lo regaló una señora hace dos noches. Ella también lloró mirando el cielo. Iba a La Habana». ¡Nos vamos mañana! Te escribo en tres días.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustaron las luces de Islandia. Me quedé mirándolas un rato más por ti.' },
      { id: 'contigo', say: 'Me habría encantado verlo', back: 'Me dijiste que te habría encantado ver ese cielo. Un día vamos juntas, y tú invitas el chocolate caliente.' },
      { id: 'abuela', say: 'Tu abuela lo vio contigo', back: 'Me escribiste que mi abuela vio las luces conmigo. Leí esa frase muchas veces, {tu}. Gracias.' },
    ],
    silence: 'Cierro los ojos y todavía veo el cielo verde de Islandia. Ojalá lo conozcas algún día, te va a encantar.' },

  { id: 'habana', place: 'La Habana', country: 'Cuba', with: 'Comodín',
    text: [
      'De la nieve pasamos al calor de La Habana, y yo todavía con el abrigo puesto. Aquí conocí a cuatro hermanas que juegan todas las tardes en el patio de su casa y se acusan de hacer trampa en cada vuelta. Entre las cuatro suman más de trescientos años.',
      'Me ganaron, me sirvieron comida y me volvieron a ganar. Después llegaron los músicos y nos pusimos a bailar. Comodín se paró en dos patas para bailar conmigo, y las cuatro dijeron que él lo hace mejor.',
      'Al despedirme les mostré el sobre, y la mayor reconoció la letra. «Tu señora del paraguas lleva una caja llena de cartas con esta misma letra», me dijo. ¡Guardó todas las cartas de mi abuela, {tu}! Ahora va camino a México, y nosotros también. En tres días te cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Les conté a las cuatro hermanas que te gustó mi carta y te mandan un beso cada una.' },
      { id: 'caja', say: '¡Guardó todas las cartas!', back: 'Yo tampoco puedo creer que haya guardado todas las cartas. Hay que querer mucho a alguien para hacer eso.' },
      { id: 'baile', say: 'Quiero verte bailar', back: 'Me dijiste que querías verme bailar. Mejor pídeselo a Comodín, que tiene mucho más futuro que yo.' },
    ],
    silence: 'Todavía ando con la música de La Habana en la cabeza. Creo que Comodín también, porque mueve la cola con ritmo.' },

  { id: 'oaxaca', place: 'Oaxaca', country: 'México', with: 'Comodín',
    text: [
      'En Oaxaca entré a una panadería porque olía a pan recién hecho. Mientras esperaba, me puse a mirar las fotos de la pared, y en una estaba mi abuela. Tenía más o menos mi edad. Se reía a carcajadas con un joker pegado en la frente, y una amiga la tapaba con un paraguas.',
      'Yo la conocí viejita y muy seria, {tu}. Nunca la había visto reírse así. Me puse a llorar ahí mismo, en medio de la panadería.',
      'La dueña me abrazó, descolgó la foto y me la regaló. «Su amiga pasó el lunes», me dijo. «Me contó que la echa de menos todos los días». Tengo que encontrarla pronto. Me dijeron que iba a Perú. En tres días te escribo desde allá.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Me alegra que te haya gustado lo de la foto. La llevo siempre conmigo, junto con tu respuesta.' },
      { id: 'parecida', say: 'Seguro te pareces a ella', back: 'Me dijiste que seguro me parezco a mi abuela. Me miré al espejo con un joker en la frente, ¡y tienes razón!' },
      { id: 'abrazo', say: 'Te mando un abrazo', back: 'Gracias por el abrazo que me mandaste, {tu}. Me llegó justo cuando lo necesitaba.' },
    ],
    silence: 'Todas las noches miro un ratito la foto de mi abuela riéndose. Me da ánimo para seguir buscando a su amiga.' },

  { id: 'cusco', place: 'Cusco', country: 'Perú', with: 'Comodín',
    text: [
      'Cusco está tan alto que subí una escalera y tuve que sentarme a respirar. Ahí conocí a un tejedor que juega cartas en la calle, con su llama al lado. Íbamos empatados y a mí me faltaba una sola carta para ganar: el cuatro de corazones.',
      'Por fin salió. Y cuando estiré la mano para tomarlo, la llama se lo comió. ¡Se lo comió mirándome a los ojos, {tu}! El tejedor levantó los hombros y me dijo: «Ella siempre juega así». Me reí tanto que me quedé sin aire otra vez.',
      'Lo malo es que llegamos tarde. La señora del paraguas violeta se había ido esa misma mañana a Vietnam. ¡Nos ganó por unas horas! Vamos para allá, y en tres días te cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó lo de la llama. Yo todavía sueño que me mira mientras mastica.' },
      { id: 'corre', say: '¡Falta poco, corre!', back: 'Me dijiste que corriera y corrí. Llegué al avión con un zapato en la mano, pero llegué.' },
      { id: 'partida', say: '¿Y quién ganó la partida?', back: 'Me preguntaste quién ganó la partida en Cusco. El tejedor dice que ganó la llama, y no supe qué contestarle.' },
    ],
    silence: 'Te cuento que ya respiro normal. Eso sí, desde lo de la llama escondo las cartas cada vez que pasa un animal.' },

  { id: 'hoi-an', place: 'Hoi An', country: 'Vietnam', with: 'Comodín',
    text: [
      'En Hoi An, de noche, la gente suelta farolitos de papel en el río y pide un deseo. Yo solté tres: uno por mi abuela, uno por su amiga y uno por ti. No te digo qué pedí, para que se cumpla.',
      'También gané otro torneo. La final fue contra una niña de ocho años que no se rió ni una sola vez. Al terminar me dio la mano y me dijo, muy seria: «Jugaste bien. Mañana te gano yo». Y al otro día me ganó.',
      'Pero aquí nadie ha visto a la señora del paraguas violeta. Le pregunté a medio pueblo. ¿Y si me equivoqué de camino, {tu}? Me queda probar en Nepal, donde también se juega mucho. En tres días te escribo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Me alegra que te hayan gustado los farolitos. El tuyo fue el que llegó más lejos.' },
      { id: 'deseo', say: '¿Qué pediste para mí?', back: 'Sé que quieres saber qué deseo pedí para ti. Solo te digo que era muy bueno, y que te lo mereces.' },
      { id: 'pista', say: 'La vas a encontrar', back: 'Me escribiste que la voy a encontrar. Me lo repito en voz baja cada vez que me desanimo.' },
    ],
    silence: '¿Sabes que tu farolito fue el que llegó más lejos? Lo seguí con la mirada hasta que se perdió en el río.' },

  { id: 'katmandu', place: 'Katmandú', country: 'Nepal', with: 'Comodín',
    text: [
      'Hoy tuve un día difícil. Llegamos a Katmandú y nadie sabía nada de la amiga de mi abuela. Me senté en la calle, cansada y con frío, y pensé en volver a mi casa con el sobre sin entregar.',
      'Una señora que vendía té me vio la cara y me sirvió un vaso sin que se lo pidiera. No hablamos el mismo idioma, pero sacó unas cartas y jugamos toda la tarde. Antes de irme me amarró una cinta roja en la muñeca y me acarició la cara, igual que mi abuela cuando yo era chica.',
      'Ahí decidí que no me voy a rendir, {tu}. Esta carta ya esperó demasiado. Mañana partimos a Samarcanda. Te escribo en tres días, ojalá con buenas noticias.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Gracias por contestarme. Ese día me hacía falta una amiga, y ahí estabas tú.' },
      { id: 'cuenta', say: 'Cuenta conmigo', back: 'Me dijiste que contara contigo, y no sabes el bien que me hizo. Al otro día me levanté temprano y partí con ganas.' },
      { id: 'sigue', say: '¡No te rindas, Tessa!', back: 'Me pediste que no me rindiera y no me rendí. ¡Menos mal, porque mira lo que pasó!' },
    ],
    silence: 'Ya estoy mucho mejor, y sigo con mi cinta roja puesta. ¡Menos mal que no me rendí, porque mira lo que pasó!' },

  { id: 'samarcanda', place: 'Samarcanda', country: 'Uzbekistán', with: 'Comodín',
    text: [
      'Iba entrando al mercado de Samarcanda cuando un vendedor de melones me apuntó con el dedo y gritó: «¡La pelirroja del perro! ¡Por fin llegaste!». Yo no lo había visto en mi vida.',
      'Me explicó que una señora de paraguas violeta anda preguntando por mí. El pescador de Atenas le contó que yo la buscaba, y ahora ella me busca a mí. ¿Te das cuenta? ¡Llevamos semanas persiguiéndonos! Cuando yo llego a una ciudad, ella ya partió a buscarme a otra.',
      'Me dio tanta risa que me apoyé en los melones y se vinieron todos abajo. Comodín salió andando arriba de uno. El señor dice que ella se fue ayer a Zanzíbar. ¡Ahora sí que la encuentro, {tu}! En tres días te cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó la noticia. Yo salté de felicidad, y después tuve que pagar tres melones.' },
      { id: 'quieta', say: '¡Quédate quieta y te encuentra!', back: 'Me dijiste que me quedara quieta para que ella me encontrara. Tenías toda la razón, {tu}. Debí hacerte caso.' },
      { id: 'increible', say: '¡No lo puedo creer!', back: 'Yo tampoco lo podía creer. Se lo conté a todos en el avión, y hasta el piloto me deseó suerte.' },
    ],
    silence: '¿Te imaginas? Ella me busca a mí y yo la busco a ella. Se lo conté a todos en el avión, y hasta el piloto me deseó suerte.' },

  { id: 'zanzibar', place: 'Zanzíbar', country: 'Tanzania', with: 'Comodín',
    text: [
      '¡La vi, {tu}! Llegué al muelle de Zanzíbar justo cuando salía un barco, y atrás iba una señora con un paraguas violeta. Corrí gritando con el sobre en la mano, y Comodín corría ladrando a mi lado.',
      'Ella se dio vuelta, me vio y empezó a hacerme señas con el paraguas. Yo iba tan contenta que no me di cuenta de que el muelle se había acabado. Me caí al agua con ropa, zapatos y todo. Pero levanté el sobre bien alto y no se mojó.',
      'Un marinero me pasó una toalla y me dio un consejo: «Si las dos se buscan, una tiene que quedarse quieta». Tiene razón. Y creo que ya sé dónde esperarla. En tres días te digo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: '¿Te gustó mi carta? ¡Pero si me caí al mar! Bueno, reconozco que ahora a mí también me da risa.' },
      { id: 'bien', say: '¿Estás bien?', back: 'Gracias por preguntar si estoy bien. Ya estoy seca, aunque mis zapatos todavía suenan al caminar.' },
      { id: 'vio', say: '¡Ella te vio!', back: 'Sí, me vio y me hizo señas. Pienso en eso todo el día, mientras la espero.' },
    ],
    silence: 'Por si quedaste preocupada con mi caída al agua, ya estoy seca. Eso sí, mis zapatos todavía suenan al caminar.' },

  { id: 'brighton', place: 'Brighton', country: 'Inglaterra', with: 'Comodín',
    text: [
      'Mi abuela guardaba en su libreta una postal de Brighton, con una banca frente al mar. Atrás dice: «Aquí te espero siempre. W.». ¡Cómo no se me ocurrió antes! Vine, encontré la banca y me senté.',
      'Pedí té para dos, como hace ella, y llevo dos días aquí bajo la lluvia. Cada vez que aparece alguien, Comodín y yo nos paramos a mirar. Hasta ahora han pasado un cartero, una pareja de la mano y un señor con una torta.',
      'Me cuesta mucho esperar, {tu}. Pero me acuerdo de que tú esperas mis cartas cada tres días, y me digo que yo también puedo. Me voy a quedar hasta que llegue. En tres días te escribo, pase lo que pase.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Tu respuesta me llegó cuando estaba en la banca, y la espera se me hizo más corta. ¡Y no sabes lo que pasó!' },
      { id: 'llega', say: 'Va a llegar, ya verás', back: 'Me escribiste que iba a llegar. ¿Cómo sabías, {tu}? ¡Porque llegó!' },
      { id: 'espero', say: 'Yo espero contigo', back: 'Me dijiste que esperabas conmigo, y así lo sentí. Por eso eres la primera en saberlo: ¡llegó!' },
    ],
    silence: 'Quiero que seas la primera en saberlo, {tu}: ¡llegó!' },

  { id: 'encuentro', place: 'Brighton', country: 'Inglaterra', with: 'Comodín y Willa',
    text: [
      'Al tercer día me quedé dormida en la banca, y me despertó una voz: «Este té está frío, niña». Abrí los ojos y ahí estaba ella, sentada a mi lado con su paraguas violeta. Se llama Wilhelmina, pero mi abuela le decía Willa.',
      'Le entregué el sobre y lo abrimos juntas. Adentro había un joker viejo y una nota: «Willa, el día en que nos conocimos te dejé ganar. Boté este joker a propósito, porque quería una excusa para volver a verte».',
      'Willa se rió y lloró al mismo tiempo. «Siempre lo supe», me dijo. «Nadie bota un joker». Nos abrazamos hasta que paró de llover. ¡Lo logramos, {tu}! Y ahora Willa tiene una idea. En tres días te la cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Le leí tu respuesta a Willa y se emocionó. Dice que quiere conocerte.' },
      { id: 'llore', say: 'Yo también lloré', back: 'Le conté a Willa que tú también lloraste. Te manda un beso y uno de sus pañuelos.' },
      { id: 'joker', say: '¡Nadie bota un joker!', back: 'Willa se rió mucho con tu respuesta. Dice que si entiendes lo del joker, eres de las nuestras.' },
    ],
    silence: 'Le he hablado tanto de ti a Willa que ya pregunta cómo estás, como si te conociera.' },

  { id: 'montecarlo', place: 'Montecarlo', country: 'Mónaco', with: 'Comodín y Willa',
    text: [
      'La idea de Willa era que jugáramos juntas el Gran Torneo de Montecarlo. Yo me puse mi mejor chaqueta, ella se puso sus perlas y llevamos el joker de mi abuela para la suerte. ¡Y GANAMOS, {tu}! Levantamos la copa entre las dos, mientras Comodín dormía arriba de la mesa.',
      'Esa noche Willa me mostró su caja con las cartas de mi abuela. En una decía: «Ojalá mi nieta encuentre algún día una amiga a quien contarle todo, como yo te cuento a ti».',
      'Cuando leí eso pensé en ti, {tu}. Mi abuela puede estar tranquila, porque ya la encontré. Pero hay algo más: al fondo de la caja apareció una llave muy chica, y Willa tampoco sabe qué abre. Te escribo apenas lo averigüe.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'A mí me gustó más, porque te lo pude contar a ti.' },
      { id: 'adonde', say: '¿Y ahora adónde vamos?', back: 'Todavía no sé adónde vamos. Abrí el mapa en la mesa y Comodín se durmió encima. Cuando despierte, te aviso.' },
      { id: 'llave', say: '¿Qué abrirá esa llave?', back: 'Yo también quiero saber qué abre la llave. Willa dice que puede ser de cualquier parte del mundo. ¡Imagínate!' },
    ],
    silence: 'Espero que estés muy bien. Aquí te mandamos saludos los tres.' },
];

/**
 * El recuerdo: algo muy breve, al final de la carta, de lo que se jugó en el Tour desde la anterior. Si no se jugó, no va. {ciudad}: la última en que pasó; {n}: cuántas.
 * Cada carta usa la que le toca por su número, así no se repiten.
 */
export const RECALL = {
  campeona: ['¡Ganaste el Tour, {tu}! Estoy tan orgullosa que se lo cuento a todo el mundo.'],
  podio: ['¡Terminaste el Tour entre las tres mejores! Qué orgullo, {tu}.'],
  final: ['¡Terminaste el Tour! Recorrimos quince ciudades juntas, y mañana mismo las repetiría contigo.'],
  varias: ['Ganaste {n} fechas del Tour desde mi carta anterior. ¡Estás jugando increíble!', '¡Ya van {n} fechas ganadas desde que te escribí! Te dejo sola un rato y mira lo que haces.', 'Supe que ganaste {n} fechas desde mi carta anterior. Aquí las celebramos todas.'],
  gano: [
    'Todavía me acuerdo de cómo ganaste en {ciudad}. ¡Qué partida!',
    '¡Cómo celebré cuando ganaste en {ciudad}! Me quedé sin voz.',
    'Cuando me canso, me acuerdo de que ganaste en {ciudad} y se me pasa.',
    'Le conté a Comodín que ganaste en {ciudad}. Ya es tu admirador.',
    'Ganaste en {ciudad}, y yo ando contándolo por todas partes.',
    'Jugaste muy bien en {ciudad}. Quería decírtelo por escrito.',
    'Qué alegría me dio verte ganar en {ciudad}, {tu}.',
  ],
  segunda: [
    'Quedaste segunda en {ciudad}. ¡Estuviste tan cerca! La próxima es tuya.',
    'Qué bien jugaste en {ciudad}. Ese segundo lugar también lo celebré.',
    'En {ciudad} te faltó poquito para ganar. Creo que yo sufrí más que tú.',
    'Ese segundo lugar en {ciudad} vale mucho. Que no se te olvide.',
    'Sigo pensando en {ciudad}. Con un poco más de suerte, ganabas tú.',
  ],
  tercera: [
    'Lo de {ciudad} no salió como queríamos, pero me encantó acompañarte.',
    'En {ciudad} no tuvimos suerte. A todas nos pasa, y ya viene la revancha.',
    'No se pudo en {ciudad}, y no importa nada. Te mando un abrazo.',
    'No te quedes pensando en {ciudad}. La próxima parte de cero.',
    'Perdimos en {ciudad}, pero lo pasamos bien, ¿o no?',
  ],
};

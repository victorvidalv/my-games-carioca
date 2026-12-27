// Las cartas de Tessa: quince, en orden. Es una sola historia y aquí sólo hay textos; cuándo llega cada una lo dice engine.js y cómo se arma, compose.js.
//   id       también es su postal: img/letters/<id>.webp
//   with     quiénes firman con ella, si alguien
//   text     sus párrafos. {tu}: el nombre de quien juega; si no lo puso, la frase se arregla sola
//   replies  lo que se le puede contestar: { id: lo que se guarda, say: lo que se lee en el botón, back: con qué parte la carta siguiente }
//   silence  con qué parte la siguiente si no se le contestó: con cariño y sin reproche
// Ninguna dice que es la última, porque se van a sumar más (Victor): la que va al final deja algo por contar y no promete un día. Contesta al tiro, en una posdata, y sus respuestas sirven también para partir la que venga cuando se escriba otra.
// Van dirigidas a una mujer. Los id no se cambian: están en lo guardado. Para sumar una carta se agrega al final, con su postal, y `npm test` avisa si le falta algo: a quien ya leyó todas le llega sola.
// La historia: en las primeras quince, Tessa encuentra una carta que su abuela nunca le mandó a su mejor amiga, W., la que conoció jugando en Londres (tessa/cities.js), y la busca por el mundo para entregársela.
// W. deja un paragüitas violeta donde pasa: hay un paraguas violeta en cada postal. Lo que Tessa no sabe, hasta Samarcanda, es que W. también la busca a ella; en Hoi An y en Katmandú va por el fondo del dibujo.
// Desde Lucerna, la llave que apareció en la caja de Willa abre un baúl con una baraja que pintó la abuela: en cada carta, una amiga. Tessa y Willa las invitan a jugar juntas, como la abuela les prometió. La carta en blanco es para quien juega, y desde Capadocia Tessa pinta su propia baraja.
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
      'Un gaitero se rió un buen rato de nosotros y después nos convidó té. Le pregunté por una señora de paraguas violeta. «Estuvo aquí hace unos días», me dijo. «Siempre pide dos tazas: una para ella y otra para una amiga que ya no puede venir».',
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
      'Me explicó que una señora de paraguas violeta anda preguntando por mí. El pescador de Atenas le contó que yo la buscaba, el cocinero de Nápoles le habló de Comodín, y ahora ella me busca a mí. ¿Te das cuenta? ¡Llevamos semanas persiguiéndonos! Cuando yo llego a una ciudad, ella ya partió a buscarme a otra.',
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

  { id: 'encuentro', place: 'Brighton', country: 'Inglaterra', with: 'Comodín',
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

  { id: 'montecarlo', place: 'Montecarlo', country: 'Mónaco', with: 'Comodín',
    text: [
      'La idea de Willa era que jugáramos juntas el Gran Torneo de Montecarlo. Yo me puse mi mejor chaqueta, ella se puso sus perlas y llevamos el joker de mi abuela para la suerte. ¡Y GANAMOS, {tu}! Levantamos la copa entre las dos, mientras Comodín dormía arriba de la mesa.',
      'Esa noche Willa me mostró su caja con las cartas de mi abuela. En una decía: «Ojalá mi nieta encuentre algún día una amiga a quien contarle todo, como yo te cuento a ti».',
      'Cuando leí eso pensé en ti, {tu}. Mi abuela puede estar tranquila, porque ya la encontré. Pero hay algo más: al fondo de la caja apareció una llave muy chica, y Willa tampoco sabe qué abre. Vamos a averiguarlo. En tres días te cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó lo de Montecarlo. A mí me gustó más contártelo que ganarlo.' },
      { id: 'adonde', say: '¿Y ahora adónde vamos?', back: 'Me preguntaste adónde vamos ahora. Abrimos el mapa en la mesa y Comodín se durmió encima de Suiza, así que partimos por ahí.' },
      { id: 'llave', say: '¿Qué abrirá esa llave?', back: 'Me preguntaste qué abrirá la llave. Willa cree que un candado de bicicleta, y yo creo que un tesoro. Apostamos un helado.' },
    ],
    silence: 'Todavía no sabemos qué abre la llave. Willa cree que un candado de bicicleta, y yo creo que un tesoro. Apostamos un helado.' },

  { id: 'lucerna', place: 'Lucerna', country: 'Suiza', with: 'Comodín',
    text: [
      'Estamos en Lucerna, y Willa viaja con nosotros. Se acordó de que la llave venía dentro de una de las cartas de mi abuela, y que la guardó sin saber para qué era. Así que fuimos donde el mejor relojero de la ciudad, que de llaves también sabe.',
      'Justo cuando la miraba con la lupa dieron las doce. ¿Sabes cuántos relojes cucú tiene ese señor? ¡Ochenta! Salieron todos los pajaritos a la vez, Comodín se metió debajo del abrigo de Willa y ella, muy tranquila, dijo: «Van atrasados».',
      'El relojero limpió la llave y apareció algo grabado: «Oporto, estación, baúl 22». ¡Mi abuela dejó un baúl guardado, {tu}! Partimos esta misma noche. En tres días te cuento qué hay adentro.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó lo de los cucús. Yo todavía los escucho cuando cierro los ojos.' },
      { id: 'susto', say: '¿Comodín se asustó mucho?', back: 'Me preguntaste si Comodín se asustó mucho. Bastante, pero ya se le pasó. Eso sí, ahora les ladra a todos los relojes, incluso al mío.' },
      { id: 'tesoro', say: '¡Ojalá sea un tesoro!', back: 'Me escribiste que ojalá fuera un tesoro. Espera a leer lo que encontramos, porque yo creo que acertaste.' },
    ],
    silence: 'Pasé todo el viaje adivinando qué habría en el baúl. Willa decía que ropa vieja, y yo decía que un tesoro.' },

  { id: 'oporto', place: 'Oporto', country: 'Portugal', with: 'Comodín',
    text: [
      'En la estación de Oporto guardan todo lo que nadie vuelve a buscar. El encargado nos mostró un baúl azul, lleno de polvo. «Lo dejó una señora muy simpática», nos dijo. «Me ganó a las cartas y me hizo prometer que no lo botaría nunca».',
      'La llave abrió a la primera. Adentro, envueltas en un pañuelo, había nueve naipes que mi abuela pintó a mano. En cada uno hay una amiga suya, con su nombre y su ciudad. La reina de corazones es Willa, {tu}, con paraguas y todo.',
      'También había una nota: «Les prometí que un día jugaríamos todas en la misma mesa». No alcanzó a cumplirlo. Willa me miró, yo la miré y Comodín ladró. ¡Vamos a invitarlas a todas! En tres días te cuento de la primera.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Me alegra que te haya gustado lo de la baraja. La llevo en el bolsillo de adentro, para que no le pase nada.' },
      { id: 'todas', say: '¡Hay que juntarlas a todas!', back: 'Me escribiste que hay que juntarlas a todas, y en eso estamos. ¡Ya tengo la primera respuesta!' },
      { id: 'abuela', say: 'Qué linda tu abuela', back: 'Me dijiste que mi abuela era linda. Sí que lo era, {tu}, y en este viaje la estoy conociendo de nuevo.' },
    ],
    silence: 'Todas las noches miro la baraja de mi abuela y me imagino cómo será cada una de sus amigas.' },

  { id: 'masai-mara', place: 'Masái Mara', country: 'Kenia', with: 'Comodín',
    text: [
      'La primera amiga de la baraja se llama Wanjiru, tiene setenta y nueve años y es piloto de avioneta. Nos fue a buscar ella misma, con sus anteojos de volar y una sonrisa enorme. «Suban rápido», nos dijo, «antes de que el motor se arrepienta».',
      'Volamos tan bajo que casi le peino el pelo a una jirafa. Cuando aterrizamos, otra metió la cabeza por la ventana y se quedó mirando mis cartas, como si quisiera opinar. Wanjiru me contó que mi abuela gritó durante todo su primer vuelo. Yo también, {tu}. Es de familia.',
      'Después le mostramos su retrato. «Me pintó sin arrugas», dijo, muerta de la risa, y al ratito se estaba secando los ojos. ¡Dijo que sí! Ya tenemos a la primera. En tres días te escribo desde la India.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Me alegra que te haya gustado el vuelo con Wanjiru. Yo ya recuperé la voz, que se me quedó casi toda en el aire.' },
      { id: 'jirafa', say: '¿Y qué opinó la jirafa?', back: 'Me preguntaste qué opinó la jirafa. Miró mis cartas, suspiró y se fue. Creo que iba perdiendo.' },
      { id: 'gritar', say: 'Yo también habría gritado', back: 'Me dijiste que tú también habrías gritado. Entonces un día volamos las dos con Wanjiru y gritamos a coro.' },
    ],
    silence: 'Willa jura que no gritó en la avioneta de Wanjiru. Puede ser, pero todavía tengo sus uñas marcadas en el brazo.' },

  { id: 'jaipur', place: 'Jaipur', country: 'India', with: 'Comodín',
    text: [
      'En Jaipur vive Indira, que tiñe telas en un patio lleno de baldes de colores. Nos recibió con té y con una condición: «Yo juego cuando termino de trabajar». Así que nos pasó delantales y nos puso a ayudar.',
      'Todo iba muy bien hasta que Comodín persiguió una mariposa y cayó de cabeza en el balde rosado. Salió rosado entero, {tu}, desde la nariz hasta la cola, y se sacudió al lado de las sábanas blancas. Nadie respiraba. Indira miró las manchas, lo pensó un poco y dijo: «Quedaron mejor».',
      'En la noche nos ganó a las dos sin levantar la vista de su costura. Resulta que mi abuela le quedó debiendo una revancha hace treinta años. «Entonces me la pagas tú», me dijo. ¡También viene! En tres días te cuento más.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó mi carta. Comodín sigue un poco rosado, pero lo lleva con mucha dignidad.' },
      { id: 'color', say: '¿Y se le salió el color?', back: 'Me preguntaste si a Comodín se le salió el color. Casi todo. Le queda la punta de la cola, y yo creo que le gusta.' },
      { id: 'sabana', say: 'Quiero una de esas sábanas', back: 'Le conté a Indira que querías una de sus sábanas y se rió mucho. Dice que ahora se las piden así, con patitas.' },
    ],
    silence: 'Ya bañé cuatro veces a Comodín y todavía tiene rosada la punta de la cola. Yo creo que le gusta.' },

  { id: 'bangkok', place: 'Bangkok', country: 'Tailandia', with: 'Comodín',
    text: [
      'En Bangkok hay un mercado que flota. Cada puesto es un bote, y yo arrendé uno para buscar a Malee, que vende sopa. A los cinco minutos tenía todo el mercado atascado y a un señor de los mangos dándome instrucciones.',
      'Cuando por fin encontré a Malee, jugamos una partida en su bote. Yo iba ganando, ella entró a buscar más sopa, volvió y me dio vuelta el juego. Pasó tres veces, {tu}. A la cuarta, Willa se asomó detrás de la cortina y se largó a reír.',
      '¡Eran dos! Malee tiene una hermana gemela, Mali, y se iban turnando. «Con tu abuela lo hicimos durante años», me dijeron, «y nunca se dio cuenta». Vienen las dos, y esta vez se van a sentar juntas. En tres días te cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó lo de las gemelas. Yo todavía no sé con cuál de las dos hablé primero.' },
      { id: 'sabia', say: 'Yo creo que tu abuela sabía', back: 'Me dijiste que mi abuela sabía lo de las gemelas, ¡y tenías razón! En una esquina de su carta escribió, muy chiquitito: «Son dos. No decir nada».' },
      { id: 'remar', say: '¿Y aprendiste a remar?', back: 'Me preguntaste si aprendí a remar. Digamos que el señor de los mangos me regaló una bolsa entera para que me fuera.' },
    ],
    silence: '¿Sabes que mi abuela sí se había dado cuenta de lo de las gemelas? En una esquina de su carta escribió: «Son dos. No decir nada».' },

  { id: 'kioto', place: 'Kioto', country: 'Japón', with: 'Comodín',
    text: [
      'Haruko vive en Kioto, en una casa de madera con un cerezo en el patio. Nos abrió la puerta, hizo una reverencia y nos llevó a tomar el té sin decir una palabra. Willa me susurró: «Ni se te ocurra hablar». ¡A mí, {tu}! Casi exploto.',
      'Jugamos en silencio toda la tarde. Se escuchaban las hojas, el agua y, de vez en cuando, la guata de Comodín. Y como no hablaba, empecé a fijarme en todo. Al lado de Haruko había un cojín vacío, con una flor encima.',
      'Al final le mostré su retrato. Lo miró mucho rato, tomó la flor y la puso en mis manos. «Era el lugar de tu abuela», me dijo. «Ahora es tuyo». Después sonrió y dijo: «Voy». En tres días te escribo. Tengo mucha conversación guardada.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Me alegra que te haya gustado conocer a Haruko. Su flor está en la libreta de mi abuela, en la primera página.' },
      { id: 'callada', say: '¿Tú, callada una tarde?', back: 'Sí, estuve callada una tarde entera, aunque no lo creas. Willa anotó el día y la hora, porque dice que nadie le va a creer.' },
      { id: 'flor', say: 'Me emocionó lo de la flor', back: 'A mí también me emocionó lo de la flor, {tu}. La guardé en la libreta de mi abuela, y al abrirla todavía huele.' },
    ],
    silence: 'Después de esa tarde en silencio hablé tres horas seguidas. Willa dice que fue el viaje en tren más largo de su vida.' },

  { id: 'karakorum', place: 'Karakórum', country: 'Mongolia', with: 'Comodín',
    text: [
      'Sarnai tiene ochenta y un años y vive en la estepa de Mongolia, donde no llegan los autos. Nos mandó dos caballos. Yo le dije a Willa que mejor esperara en el pueblo, por su edad. No me contestó. Se subió de un salto y partió al galope.',
      'Yo llegué mucho después, abrazada al cuello del mío y con los ojos cerrados. Willa ya iba en la tercera vuelta alrededor de la carpa, saludando con el paraguas, y Sarnai se reía tanto que botó el té.',
      'Sarnai y mi abuela se conocieron en una tormenta de nieve, y pasaron cinco días encerradas jugando cartas. «Nos quedamos sin leña, pero no sin conversación», me dijo. Viene feliz, {tu}. El problema es que quiere venir con el caballo, y lo estamos conversando. En tres días te escribo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó mi carta. A Sarnai la convencimos de venir sin caballo, pero va a traer la montura, por si acaso.' },
      { id: 'idola', say: '¡Willa es mi ídola!', back: 'Le conté a Willa que es tu ídola. Lo ha repetido todo el día, y ahora quiere que yo le lleve la maleta.' },
      { id: 'adolorida', say: '¿Quedaste muy adolorida?', back: 'Me preguntaste si quedé adolorida. Llevo dos días comiendo de pie, {tu}. El caballo, en cambio, está perfecto.' },
    ],
    silence: 'A Sarnai la convencimos de venir sin caballo, pero va a traer la montura, por si acaso. Yo todavía camino raro.' },

  { id: 'nueva-orleans', place: 'Nueva Orleans', country: 'Estados Unidos', with: 'Comodín',
    text: [
      'En Nueva Orleans hay música en todas las esquinas. Ruby canta tan lindo que Comodín se quedó quieto dos canciones enteras. Cuando terminó, me acerqué feliz a mostrarle su retrato.',
      'Lo miró un segundo y me lo devolvió. «Tu abuela prometió volver y no volvió», me dijo. «Le guardé un asiento en la primera fila durante años». Y se fue. Es la primera que nos dice que no, {tu}, y me quedé ahí parada, sin saber qué hacer.',
      'Willa me tomó del brazo. «Nadie se enoja tanto con alguien que no quiso», me dijo. Le dejé a Ruby una nota debajo de la puerta, con el día y el lugar de la partida: «Esta vez el asiento en la primera fila es para usted». Ojalá la lea. En tres días te escribo desde Chile.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Gracias por contestarme. Me quedé triste con lo de Ruby, y saber de ti me hizo bien.' },
      { id: 'viene', say: 'Ruby va a ir, ya verás', back: 'Me escribiste que Ruby va a ir. Quiero creerte, {tu}, así que ya le reservé la silla.' },
      { id: 'nota', say: 'Qué linda la nota', back: 'Me dijiste que te gustó la nota para Ruby. La escribí cinco veces, porque en las primeras se me corrió la tinta por llorona.' },
    ],
    silence: 'Todavía no sabemos nada de Ruby. Igual le reservé la silla, porque una nunca sabe.' },

  { id: 'valparaiso', place: 'Valparaíso', country: 'Chile', with: 'Comodín',
    text: [
      'Valparaíso está lleno de casas de colores que parecen colgadas de los cerros. Subimos en un ascensor que cruje entero, y Willa y yo nos dimos la mano haciéndonos las valientes. Arriba, en una casa amarilla, vivía Rosa.',
      'Nos abrió su nieta, Antonia. Rosa murió el invierno pasado, {tu}. Yo no supe qué decir. Antonia nos hizo pasar y me mostró un cuadrito que Rosa tuvo siempre al lado de la cama. Era un naipe con el retrato de mi abuela. ¡Rosa también la había pintado!',
      'Nos quedamos hasta la noche contándonos cosas de nuestras abuelas. Las dos roncaban, las dos lo negaban y las dos escondían chocolates en el costurero. Al despedirnos, Antonia descolgó el cuadrito. «Voy yo», me dijo, «y la llevo a ella». En tres días te cuento más.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Gracias por tu respuesta, {tu}. Fue una tarde triste y linda a la vez, y me hizo bien contártela.' },
      { id: 'abrazo', say: 'Un abrazo para Antonia', back: 'Le di a Antonia el abrazo que le mandaste. Me pidió que te devolviera otro, así que aquí va.' },
      { id: 'abuelas', say: 'Las abuelas no se van', back: 'Me escribiste que las abuelas no se van. Se lo leí a Antonia por teléfono, y nos quedamos las dos calladas un buen rato.' },
    ],
    silence: 'Antonia me llamó para contarme que hizo el pan de su abuela y le quedó igualito. Encontró la receta en el costurero, debajo de los chocolates.' },

  { id: 'ushuaia', place: 'Ushuaia', country: 'Argentina', with: 'Comodín',
    text: [
      'Estamos en Ushuaia, donde se acaba el mapa. Elvira cuida el faro hace cuarenta años y no ha faltado ni una noche. Nos recibió una fila de pingüinos muy elegantes, y uno se enamoró de Comodín. No se le despegó en todo el día.',
      'Elvira se rió a carcajadas con su retrato, porque mi abuela la pintó con el gorro al revés. Pero cuando la invitamos se puso seria. «No puedo», nos dijo. «¿Quién va a prender el faro?».',
      'Ya nos íbamos cuando golpearon la puerta. Eran los pescadores del pueblo, todos, con el gorro en la mano. «Usted nos cuidó cuarenta años», le dijeron. «Nosotros le cuidamos el faro unos días». ¡Viene, {tu}! El que no viene es el pingüino, y no está nada de acuerdo. En tres días te escribo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó mi carta. Elvira ya va en camino, y llama al faro todas las noches para saber cómo está.' },
      { id: 'pinguino', say: '¡Tráete al pingüino!', back: 'Me pediste que me trajera al pingüino. Lo conversamos en serio, pero su mamá no le dio permiso.' },
      { id: 'pescadores', say: 'Qué lindos los pescadores', back: 'Les mandé a decir a los pescadores que los encontraste lindos. Me cuentan que se pusieron colorados y que ahora se peinan para prender el faro.' },
    ],
    silence: 'Los pescadores prenden el faro todas las noches. Elvira los llama igual, para revisar que lo estén haciendo bien.' },

  { id: 'toscana', place: 'La Toscana', country: 'Italia', with: 'Comodín',
    text: [
      'Ya invitamos a todas. La gran partida va a ser en la casa de Willa, en Francia, y vamos para allá en una moto con sidecar. Yo manejo, Willa lleva el mapa al revés y Comodín va con sus propios anteojos.',
      'En medio de los girasoles se murió el motor, y nos sentamos a comer pan con tomate. De repente Willa me dijo, bajito: «¿Y si no viene nadie? Llevo tantos años viajando sola que ya no sé recibir visitas».',
      'Nunca la había visto con miedo, {tu}. Le tomé la mano y le dije lo que me decía mi abuela: «Tú pon la mesa, que lo demás llega solo». Y en ese momento la moto partió sola. Willa dice que fue el calor. Yo tengo otra teoría. En tres días te cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó mi carta. La moto no ha vuelto a fallar, pero yo la miro con respeto.' },
      { id: 'abuela', say: 'Fue tu abuela', back: 'Le conté a Willa que tú también crees que la moto la hizo partir mi abuela. No dijo nada, pero ahora le da las gracias cada vez que se baja.' },
      { id: 'vienen', say: 'Van a llegar todas', back: 'Me dijiste que iban a llegar todas. Se lo leí a Willa esa misma noche y durmió de un tirón, roncando igual que la moto.' },
    ],
    silence: 'Llegamos bien. Willa le da las gracias a la moto cada vez que pasa por el lado, y yo hago como que no la escucho.' },

  { id: 'provenza', place: 'Provenza', country: 'Francia', with: 'Comodín',
    text: [
      'La casa de Willa está en Provenza, en medio de la lavanda. Pusimos la mesa debajo del árbol más grande, con platos todos distintos y una torta de tres pisos que hice yo solita.',
      'Fui a buscar flores, y cuando volví la torta tenía dos pisos. Comodín estaba sentado al lado, con crema hasta en las orejas, mirando para otro lado. Lo iba a retar cuando escuché un motor en el cielo. ¡Wanjiru aterrizó en la lavanda, {tu}! Y se empezaron a bajar Indira, las gemelas, Haruko, Sarnai con su montura, Elvira y Antonia. No me preguntes cómo cabían.',
      'Se saludaron como si se conocieran de toda la vida. Willa no paraba de llorar ni de servir limonada. Solo quedó una silla vacía, la de Ruby. Esta noche jugamos. En tres días te cuento todo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Me alegra que te haya gustado la llegada. Las gemelas todavía discuten por quién iba en la ventana.' },
      { id: 'torta', say: '¿Y qué hiciste con la torta?', back: 'Me preguntaste por la torta. Le puse flores donde faltaba el piso, y todas me felicitaron por el diseño.' },
      { id: 'ruby', say: '¿Y si Ruby llega tarde?', back: 'Me preguntaste qué pasaba si Ruby llegaba tarde. Por eso le dejamos la silla puesta, y yo miraba el camino a cada rato.' },
    ],
    silence: 'A la torta le puse flores donde faltaba el piso, y todas me felicitaron por el diseño. No le cuentes a nadie.' },

  { id: 'gran-mesa', place: 'Provenza', country: 'Francia', with: 'Comodín',
    text: [
      'Jugamos debajo de los faroles, todas en la misma mesa, como quería mi abuela. Pusimos su retrato en la cabecera. Las gemelas se turnaban igual, por pura costumbre, y Haruko ganó dos rondas sin decir ni pío.',
      'Íbamos a empezar otra ronda cuando escuchamos a alguien que venía cantando por el camino. Era Ruby, con una maleta en una mano y mi nota en la otra. Nos quedamos todas mudas. Se paró frente al retrato de mi abuela, lo miró un buen rato y le dijo: «Al final, el asiento me lo guardaste tú».',
      'Después cantó hasta que se apagaron las velas, {tu}, y todas cantamos con ella, cada una en su idioma y Comodín en el suyo. Mi abuela cumplió su promesa. ¡Y me falta contarte lo mejor! En tres días te escribo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó esa noche. Yo la voy a contar hasta que sea viejita, así que ve preparándote.' },
      { id: 'ruby', say: '¡Yo sabía que Ruby iba a ir!', back: 'Le conté a Ruby que tú sabías que iba a venir. Dice que a ella le habría gustado que le avisaran.' },
      { id: 'abuela', say: 'Tu abuela las estaba mirando', back: 'Me escribiste que mi abuela nos estaba mirando. Yo también lo creo, {tu}. Esa noche me salió el joker tres veces.' },
    ],
    silence: 'Seguimos todas en la casa de Willa. Nadie quiere ser la primera en hacer la maleta.' },

  { id: 'retrato', place: 'Provenza', country: 'Francia', with: 'Comodín',
    text: [
      'Estaba ordenando la baraja de mi abuela y encontré algo que no había visto. Dos cartas venían pegadas, y al separarlas apareció una más. Tenía el marco pintado, con flores y estrellas, pero adentro no había nadie. Le pregunté a Willa si a mi abuela se le había olvidado terminarla.',
      'Willa se sacó los anteojos. «A tu abuela no se le olvidaba nada», me dijo. «Dala vuelta». Atrás, con su letra, decía: «Para la amiga que encuentre mi nieta. Que la pinte ella».',
      'Pasé toda la noche en la ventana, con los pinceles de Indira. ¿Sabes a quién pinté? A ti, {tu}. La nariz me quedó un poco chueca, pero eres tú. Ahora estás en la baraja, al lado de Willa. Y esa carta no la boto nunca. En tres días te escribo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Me alegró mucho tu respuesta. Tu retrato ya se secó, y todas pasaron a conocerte.' },
      { id: 'llorar', say: 'Me hiciste llorar', back: 'Perdón por hacerte llorar. Para que te rías, te cuento que Comodín pasó la cola por tu retrato y casi quedas con bigotes.' },
      { id: 'nariz', say: '¿Cómo que chueca la nariz?', back: 'Reclamaste por lo de la nariz, y con toda razón. Ya la arreglé, y te quedó mejor que la mía.' },
    ],
    silence: 'Tu retrato ya se secó. Las gemelas lo miraron un buen rato y dicen que tienes cara de ganar seguido.' },

  { id: 'capadocia', place: 'Capadocia', country: 'Turquía', with: 'Comodín',
    text: [
      '¡Te escribo desde un globo, {tu}! Vamos sobre Capadocia y está saliendo el sol. Yo estoy a cargo del mapa, Willa de los sándwiches y Comodín de que no sobre ninguno.',
      'El viaje nos lo regalaron las amigas de mi abuela, y al despedirse cada una me dio un naipe en blanco. «Tu abuela hizo su baraja», me dijo Haruko, que ese día habló muchísimo. «Ahora te toca hacer la tuya». Así que tengo un montón de naipes sin pintar, y el primero ya sabes de quién es.',
      'Le pregunté al piloto adónde íbamos. «Adonde quiera el viento», me contestó. Y el viento acaba de cambiar. Vamos derechito a un pueblo que no sale en mi mapa, y abajo hay alguien haciéndonos señas con una sábana. ¡Tengo que dejarte! Te escribo apenas sepa quién es.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó. Con tanto viento, tenía miedo de que la carta no te llegara.' },
      { id: 'pintar', say: '¿A quién vas a pintar ahora?', back: 'Me preguntaste a quién voy a pintar ahora. Todavía no lo sé, pero tengo los pinceles listos y tú me vas a ayudar a elegir.' },
      { id: 'firme', say: '¡Agárrate firme!', back: 'Me dijiste que me agarrara firme y te hice caso. Comodín, por si acaso, se agarró de mí.' },
    ],
    silence: 'Con tanto viento no sé si te llegó mi carta del globo. Ya estamos en tierra, y Comodín le dio un beso al suelo.' },
];

/**
 * El recuerdo: algo muy breve, al final de la carta, de lo que se jugó en el Tour desde la anterior. Si no se jugó, no va. {ciudad}: la última en que pasó; {n}: cuántas.
 * Cada carta usa la que le toca por su número, así no se repiten.
 */
export const RECALL = {
  campeona: ['¡Ganaste el Tour, {tu}! Estoy tan orgullosa que se lo cuento a todo el mundo.', '¡Eres la campeona del Tour! Di tantos saltos que me retaron en el hotel.', '¡Campeona del Tour, {tu}! Lo anoté en la libreta con letra grande.'],
  podio: ['¡Terminaste el Tour entre las tres mejores! Qué orgullo, {tu}.', 'Terminaste el Tour en el podio, y eso se celebra. Yo ya me comí un pastel a tu salud.'],
  final: ['¡Terminaste el Tour! Recorrimos quince ciudades juntas, y mañana mismo las repetiría contigo.', 'Llegaste a la meta del Tour, {tu}, y eso no lo hace cualquiera. Cuando quieras partimos de nuevo.'],
  varias: ['Ganaste {n} fechas del Tour desde mi carta anterior. ¡Estás jugando increíble!', '¡Ya van {n} fechas ganadas desde que te escribí! Te dejo sola un rato y mira lo que haces.', 'Supe que ganaste {n} fechas desde mi carta anterior. Aquí las celebramos todas.', '¡Ganaste {n} fechas desde la otra carta! Voy a tener que pedirte consejos yo a ti.', 'Con {n} fechas ganadas desde que te escribí, tus rivales deben estar preocupados.'],
  gano: [
    'Todavía me acuerdo de cómo ganaste en {ciudad}. ¡Qué partida!',
    '¡Cómo celebré cuando ganaste en {ciudad}! Me quedé sin voz.',
    'Cuando me canso, me acuerdo de que ganaste en {ciudad} y se me pasa.',
    'Le conté a Comodín que ganaste en {ciudad}. Ya es tu admirador.',
    'Ganaste en {ciudad}, y yo ando contándolo por todas partes.',
    'Jugaste muy bien en {ciudad}. Quería decírtelo por escrito.',
    'Qué alegría me dio verte ganar en {ciudad}, {tu}.',
    'Tengo guardada una servilleta de {ciudad}, del día en que ganaste.',
    'Si te sientes cansada, acuérdate de {ciudad}. Esa partida la ganaste tú.',
    'Me preguntaron por ti y conté lo de {ciudad}. Quizás exageré un poquito.',
    'Ganaste en {ciudad} con una calma que yo no he tenido nunca.',
  ],
  segunda: [
    'Quedaste segunda en {ciudad}. ¡Estuviste tan cerca! La próxima es tuya.',
    'Qué bien jugaste en {ciudad}. Ese segundo lugar también lo celebré.',
    'En {ciudad} te faltó poquito para ganar. Creo que yo sufrí más que tú.',
    'Ese segundo lugar en {ciudad} vale mucho. Que no se te olvide.',
    'Sigo pensando en {ciudad}. Con un poco más de suerte, ganabas tú.',
    'Segunda en {ciudad}, y con la frente en alto. Así se juega.',
    'Lo de {ciudad} fue por un pelito. Ya vas a ver la próxima.',
  ],
  tercera: [
    'Lo de {ciudad} no salió como queríamos, pero me encantó acompañarte.',
    'En {ciudad} no tuvimos suerte. A todas nos pasa, y ya viene la revancha.',
    'No se pudo en {ciudad}, y no importa nada. Te mando un abrazo.',
    'No te quedes pensando en {ciudad}. La próxima parte de cero.',
    'Perdimos en {ciudad}, pero lo pasamos bien, ¿o no?',
    'Por lo de {ciudad} te debo un helado. Los malos días se pasan con helado.',
    'En {ciudad} no hubo caso, {tu}. Mañana barajamos de nuevo.',
  ],
};

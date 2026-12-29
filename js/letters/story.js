// Las cartas de Tessa, en orden. Es una sola historia y aquí sólo hay textos; cuándo llega cada una lo dice engine.js y cómo se arma, compose.js.
//   id       también es su postal: img/letters/<id>.webp
//   with     quiénes firman con ella, si alguien
//   text     sus párrafos. {tu}: el nombre de quien juega; si no lo puso, la frase se arregla sola. {dia}: martes o viernes, el que venga después de abrirla
//   replies  lo que se le puede contestar: { id: lo que se guarda, say: lo que se lee en el botón, back: con qué parte la carta siguiente }
//   silence  con qué parte la siguiente si no se le contestó: con cariño y sin reproche
// Ninguna dice que es la última, porque se van a sumar más (Victor): la que va al final deja algo por contar y no promete un día. Contesta al tiro, en una posdata, y sus respuestas sirven también para partir la que venga cuando se escriba otra.
// Van dirigidas a una mujer. Los id no se cambian: están en lo guardado. Para sumar una carta se agrega al final, con su postal, y `npm test` avisa si le falta algo: a quien ya leyó todas le llega sola.
// La historia: en las primeras quince, Tessa encuentra una carta que su abuela nunca le mandó a su mejor amiga, W., la que conoció jugando en Londres (tessa/cities.js), y la busca por el mundo para entregársela.
// W. deja un paragüitas violeta donde pasa: hay un paraguas violeta en cada postal. Lo que Tessa no sabe, hasta Samarcanda, es que W. también la busca a ella; en Hoi An y en Katmandú va por el fondo del dibujo.
// Desde Lucerna, la llave que apareció en la caja de Willa abre un baúl con una baraja que pintó la abuela: en cada carta, una amiga. Tessa y Willa las invitan a jugar juntas, como la abuela les prometió. La carta en blanco es para quien juega, y desde Capadocia Tessa pinta su propia baraja.
// Cómo están escritas (lo pidió Victor: naturales, breves, que se entiendan a la primera): unas 65 palabras y a lo más 80, una escena por carta, contada en orden, con frases completas, alguien que habla y un final que deja con ganas de la próxima.
export const LETTERS = [
  { id: 'atenas', place: 'Atenas', country: 'Grecia',
    text: [
      '¡Estoy en Atenas! Encontré una carta que mi abuela nunca le mandó a su mejor amiga, y quiero entregársela yo. Solo sé que su nombre empieza con W y que anda con un paraguas violeta.',
      'Le mostré el sobre a un pescador que baraja con una sola mano. Se puso serio: «Yo conozco a esa mujer».',
      'El {dia} te cuento qué más me dijo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó mi primera carta. Así este viaje lo hacemos juntas.' },
      { id: 'sobre', say: '¿Qué dirá la carta?', back: '¿Qué dirá la carta de mi abuela? Me muero de ganas de abrirla, pero no es para mí.' },
      { id: 'mano', say: '¿Aprendiste a barajar así?', back: 'Practiqué lo de barajar con una mano y boté un florero. Mejor sigo usando las dos.' },
    ],
    silence: 'No sé si te llegó mi primera carta, pero te sigo contando, porque esto se puso bueno.' },

  { id: 'napoles', place: 'Nápoles', country: 'Italia',
    text: [
      'El pescador me mandó a una pizzería de Nápoles. «¡Claro que la conozco!», me dijo el cocinero. «Se fue ayer».',
      'En eso, un perro callejero me robó el joker de la mano. Lo perseguí seis cuadras, y al final lo dejó en mis zapatos, muy orgulloso.',
      'Ahora no se quiere ir. Le puse Comodín. ¿Me dejarán viajar con él? El {dia} te cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Le leí a Comodín la parte donde sale él, y movió la cola.' },
      { id: 'quedate', say: '¡Quédate con él!', back: 'Te hice caso y me quedé con Comodín. Duerme en mi cama. Yo duermo en la orilla.' },
      { id: 'joker', say: '¿Y el joker se salvó?', back: 'El joker se salvó, pero quedó con la marca de dos colmillos.' },
    ],
    silence: '¿Te acuerdas del perro que me robó el joker? Se quedó conmigo, y duerme en mi cama.' },

  { id: 'amsterdam', place: 'Ámsterdam', country: 'Países Bajos', with: 'Comodín',
    text: [
      'En Ámsterdam dormimos en un barco. Esa noche había un torneo de cartas en la cubierta, y me inscribí para pasar el rato.',
      '¡Y gané mi primer torneo, {tu}! El premio era un queso tan grande que casi no lo pude levantar.',
      'En el libro de ganadores, justo arriba de mi nombre, decía: «W., camino a Escocia». ¡Es ella! Te escribo el {dia}.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó lo del torneo. Yo se lo cuento hasta a gente que no me preguntó.' },
      { id: 'campeona', say: '¡Felicitaciones, campeona!', back: 'Leí tus felicitaciones en voz alta en el tren, y una señora que no conozco también me aplaudió.' },
      { id: 'queso', say: '¿Qué hiciste con el queso?', back: 'Guardé un pedazo del queso para el viaje, y Comodín lo encontró antes que yo.' },
    ],
    silence: 'Sigo tan feliz por el torneo que ya se lo conté a todo el tren.' },

  { id: 'edimburgo', place: 'Edimburgo', country: 'Escocia', with: 'Comodín',
    text: [
      'En Edimburgo el viento me voló las cartas. Comodín me trajo casi todas, y también el sombrero de un señor.',
      'Un gaitero nos convidó té, y le pregunté por la señora del paraguas. «Siempre pide dos tazas», me dijo. «Una es para una amiga que ya no puede venir».',
      'Esa amiga es mi abuela, {tu}. Seguimos a la señora hasta Islandia. Te escribo el {dia}.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Con el frío que hace aquí, saber de ti abriga.' },
      { id: 'abrigo', say: '¡Abrígate, por favor!', back: 'Me abrigué, como me pediste. Llevo tanta ropa que Comodín me ladró.' },
      { id: 'taza', say: 'Qué linda la segunda taza', back: 'A mí también me emocionó la segunda taza. Desde ese día yo también pido dos.' },
    ],
    silence: 'Sigo pensando en esa segunda taza de té. Qué ganas de encontrar a esa señora y abrazarla.' },

  { id: 'reikiavik', place: 'Reikiavik', country: 'Islandia', with: 'Comodín',
    text: [
      'Anoche, en Islandia, el cielo entero se puso verde y rosado, y se movía como una cortina. Lloré, porque mi abuela siempre quiso ver esto y nunca pudo.',
      'En mi chocolate caliente había un paragüitas violeta. «Me lo regaló una señora», me explicó la niña del café. «Ella también lloró. Iba a La Habana».',
      '¡Nos vamos mañana! Te escribo el {dia}.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustaron las luces de Islandia. Las miré un rato más por ti.' },
      { id: 'contigo', say: 'Me habría encantado verlo', back: 'Un día vamos juntas a ver ese cielo, y tú invitas el chocolate.' },
      { id: 'abuela', say: 'Tu abuela lo vio contigo', back: 'Mi abuela vio las luces conmigo. Leí muchas veces esa frase tuya, {tu}. Gracias.' },
    ],
    silence: 'Cierro los ojos y todavía veo el cielo verde de Islandia. Ojalá lo conozcas algún día.' },

  { id: 'habana', place: 'La Habana', country: 'Cuba', with: 'Comodín',
    text: [
      'En La Habana conocí a cuatro hermanas que juegan en su patio y se acusan de hacer trampa. Me ganaron, me dieron de comer y me sacaron a bailar.',
      'Al ver el sobre, la mayor reconoció la letra. «Tu señora del paraguas lleva una caja llena de cartas así», me dijo.',
      '¡Guardó todas las cartas de mi abuela, {tu}! Vamos detrás de ella a México. El {dia} te cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Les conté a las cuatro hermanas que te gustó mi carta, y te mandan un beso cada una.' },
      { id: 'caja', say: '¡Guardó todas las cartas!', back: 'Yo tampoco puedo creer que guardara todas las cartas. Hay que querer mucho a alguien.' },
      { id: 'baile', say: 'Quiero verte bailar', back: '¿Querías verme bailar? Mejor pídeselo a Comodín, que tiene más futuro que yo.' },
    ],
    silence: 'Todavía ando con la música de La Habana en la cabeza. Comodín mueve la cola con ritmo.' },

  { id: 'oaxaca', place: 'Oaxaca', country: 'México', with: 'Comodín',
    text: [
      'En una panadería de Oaxaca encontré una foto de mi abuela a mi edad. Se reía a carcajadas, con un joker pegado en la frente, al lado de una amiga con paraguas.',
      'Yo la conocí viejita y muy seria, {tu}. Me puse a llorar ahí mismo.',
      'La dueña me regaló la foto. «Su amiga la echa de menos todos los días», me dijo. Iba a Perú, y yo la sigo. Te escribo el {dia}.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Me alegra que te haya gustado lo de la foto. La llevo siempre conmigo.' },
      { id: 'parecida', say: 'Seguro te pareces a ella', back: 'Me miré al espejo con un joker en la frente, ¡y tienes razón! Me parezco a mi abuela.' },
      { id: 'abrazo', say: 'Te mando un abrazo', back: 'Gracias por el abrazo, {tu}. Me llegó justo cuando lo necesitaba.' },
    ],
    silence: 'Todas las noches miro la foto de mi abuela riéndose, y me da ánimo para seguir.' },

  { id: 'cusco', place: 'Cusco', country: 'Perú', with: 'Comodín',
    text: [
      'En Cusco jugué con un tejedor que tenía su llama al lado. A mí me faltaba una sola carta para ganar.',
      'Por fin salió. Estiré la mano, ¡y la llama se la comió mirándome a los ojos, {tu}! «Ella siempre juega así», me dijo el tejedor.',
      'La señora del paraguas se había ido esa mañana a Vietnam. ¡Nos ganó por unas horas! El {dia} te cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó lo de la llama. Yo todavía sueño que me mira mientras mastica.' },
      { id: 'corre', say: '¡Falta poco, corre!', back: 'Me dijiste que corriera y corrí. Llegué al avión con un zapato en la mano.' },
      { id: 'partida', say: '¿Y quién ganó la partida?', back: '¿Quién ganó en Cusco? El tejedor dice que ganó la llama.' },
    ],
    silence: 'Desde lo de la llama, escondo las cartas cada vez que pasa un animal.' },

  { id: 'hoi-an', place: 'Hoi An', country: 'Vietnam', with: 'Comodín',
    text: [
      'En Hoi An la gente suelta farolitos de papel en el río y pide un deseo. Yo solté tres: uno por mi abuela, uno por su amiga y uno por ti.',
      'Pero aquí nadie ha visto a la señora del paraguas. ¿Y si me equivoqué de camino, {tu}? Una niña me vio la cara y me mostró el río: «El tuyo todavía no se apaga».',
      'Mañana partimos a Nepal. Te escribo el {dia}.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Me alegra que te hayan gustado los farolitos. El tuyo fue el que llegó más lejos.' },
      { id: 'deseo', say: '¿Qué pediste para mí?', back: 'No te puedo contar el deseo que pedí para ti. Solo te digo que era muy bueno.' },
      { id: 'pista', say: 'La vas a encontrar', back: 'Me escribiste que la voy a encontrar. Me lo repito cada vez que me desanimo.' },
    ],
    silence: '¿Sabes que tu farolito fue el que llegó más lejos? Lo miré hasta que se perdió en el río.' },

  { id: 'katmandu', place: 'Katmandú', country: 'Nepal', with: 'Comodín',
    text: [
      'Hoy tuve un día difícil. En Katmandú nadie sabe nada de la amiga de mi abuela, y pensé en volver a mi casa.',
      'Una señora que vendía té me vio la cara y me sirvió un vaso. Jugamos cartas toda la tarde sin hablar el mismo idioma, y al irme me amarró una cinta roja en la muñeca.',
      'No me voy a rendir, {tu}. Mañana partimos a Samarcanda. Te escribo el {dia}.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Gracias por contestarme. Ese día me hacía falta una amiga, y ahí estabas tú.' },
      { id: 'cuenta', say: 'Cuenta conmigo', back: 'Me dijiste que contara contigo, y no sabes el bien que me hizo.' },
      { id: 'sigue', say: '¡No te rindas, Tessa!', back: 'No me rendí, como me pediste. ¡Menos mal, porque mira lo que pasó!' },
    ],
    silence: 'Ya estoy mucho mejor. ¡Menos mal que no me rendí, porque mira lo que pasó!' },

  { id: 'samarcanda', place: 'Samarcanda', country: 'Uzbekistán', with: 'Comodín',
    text: [
      'En el mercado de Samarcanda, un vendedor de melones me apuntó con el dedo y gritó: «¡La pelirroja del perro! ¡Por fin llegaste!».',
      'Resulta que la señora del paraguas anda preguntando por mí. ¡Llevamos semanas buscándonos la una a la otra, {tu}!',
      'De la risa me apoyé en los melones, y se vinieron todos abajo. Ella se fue ayer a Zanzíbar. El {dia} te cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó la noticia. Yo salté de felicidad, y después pagué tres melones.' },
      { id: 'quieta', say: '¡Quédate quieta y te encuentra!', back: 'Me dijiste que me quedara quieta para que ella me encontrara. Debí hacerte caso, {tu}.' },
      { id: 'increible', say: '¡No lo puedo creer!', back: 'Yo tampoco lo podía creer. Se lo conté hasta al piloto del avión.' },
    ],
    silence: '¿Te imaginas? Ella me busca a mí y yo la busco a ella. Se lo conté a todo el avión.' },

  { id: 'zanzibar', place: 'Zanzíbar', country: 'Tanzania', with: 'Comodín',
    text: [
      '¡La vi, {tu}! Llegué al muelle de Zanzíbar justo cuando salía un barco, y atrás iba ella con su paraguas violeta.',
      'Me hizo señas, y yo corrí tan contenta que se me acabó el muelle. Me caí al agua, pero el sobre no se mojó.',
      'Un marinero me pasó una toalla: «Si las dos se buscan, una tiene que quedarse quieta». Creo que ya sé dónde esperarla. El {dia} te digo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: '¿Te gustó mi carta? ¡Pero si me caí al mar! Bueno, ahora a mí también me da risa.' },
      { id: 'bien', say: '¿Estás bien?', back: 'Gracias por preguntar. Ya estoy seca, aunque mis zapatos todavía suenan al caminar.' },
      { id: 'vio', say: '¡Ella te vio!', back: 'Sí, me vio y me hizo señas. Pienso en eso todo el día, mientras la espero.' },
    ],
    silence: 'Ya estoy seca, por si quedaste preocupada. Eso sí, mis zapatos todavía suenan al caminar.' },

  { id: 'brighton', place: 'Brighton', country: 'Inglaterra', with: 'Comodín',
    text: [
      'Mi abuela guardaba una postal de Brighton, con una banca frente al mar. Atrás dice: «Aquí te espero siempre. W.».',
      'Encontré la banca, pedí té para dos y llevo dos días esperando bajo la lluvia. Cada vez que aparece alguien, Comodín y yo nos paramos a mirar.',
      'Me cuesta esperar, {tu}, pero tú también esperas mis cartas. El {dia} te escribo, pase lo que pase.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Con tu respuesta la espera se me hizo más corta. ¡Y no sabes lo que pasó!' },
      { id: 'llega', say: 'Va a llegar, ya verás', back: 'Me escribiste que iba a llegar. ¿Cómo sabías, {tu}? ¡Porque llegó!' },
      { id: 'espero', say: 'Yo espero contigo', back: 'Sentí que esperabas conmigo. Por eso eres la primera en saberlo: ¡llegó!' },
    ],
    silence: 'Quiero que seas la primera en saberlo, {tu}: ¡llegó!' },

  { id: 'encuentro', place: 'Brighton', country: 'Inglaterra', with: 'Comodín',
    text: [
      'Me quedé dormida en la banca, y me despertó una voz: «Este té está frío, niña». Era ella, con su paraguas violeta. Se llama Willa.',
      'En el sobre había un joker viejo y una nota de mi abuela: «El día en que nos conocimos lo boté a propósito. Quería una excusa para volver a verte».',
      '«Siempre lo supe», me dijo Willa, riéndose y llorando. «Nadie bota un joker». ¡Lo logramos, {tu}! El {dia} te cuento qué viene ahora.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Le leí tu respuesta a Willa y se emocionó. Dice que quiere conocerte.' },
      { id: 'llore', say: 'Yo también lloré', back: 'Le conté a Willa que tú también lloraste. Te manda uno de sus pañuelos.' },
      { id: 'joker', say: '¡Nadie bota un joker!', back: 'Willa dice que si entiendes lo del joker, eres de las nuestras.' },
    ],
    silence: 'Le he hablado tanto de ti a Willa que ya pregunta cómo estás.' },

  { id: 'montecarlo', place: 'Montecarlo', country: 'Mónaco', with: 'Comodín',
    text: [
      'Willa quiso que jugáramos juntas el Gran Torneo de Montecarlo. ¡Y GANAMOS, {tu}! Levantamos la copa entre las dos.',
      'Esa noche leímos las cartas de mi abuela. En una decía: «Ojalá mi nieta encuentre una amiga a quien contarle todo». Ya la encontré: eres tú.',
      'Al fondo de la caja apareció una llave muy chica, y Willa no sabe qué abre. El {dia} te cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó lo de Montecarlo. A mí me gustó más contártelo que ganarlo.' },
      { id: 'adonde', say: '¿Y ahora adónde vamos?', back: '¿Adónde vamos ahora? Comodín se durmió encima de Suiza en el mapa, así que partimos por ahí.' },
      { id: 'llave', say: '¿Qué abrirá esa llave?', back: 'Willa cree que la llave es de una bicicleta, y yo, que de un tesoro. Apostamos un helado.' },
    ],
    silence: 'Willa cree que la llave abre un candado de bicicleta, y yo, que un tesoro. Apostamos un helado.' },

  { id: 'lucerna', place: 'Lucerna', country: 'Suiza', with: 'Comodín',
    text: [
      'En Lucerna, un relojero miraba nuestra llave con la lupa cuando dieron las doce. ¡Salieron ochenta pajaritos cucú a la vez! Comodín se metió debajo del abrigo de Willa.',
      '«Van atrasados», dijo ella, muy tranquila.',
      'En la llave estaba grabado: «Oporto, estación, baúl 22». ¡Mi abuela dejó un baúl guardado, {tu}! El {dia} te cuento qué hay adentro.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó lo de los cucús. Yo todavía los escucho.' },
      { id: 'susto', say: '¿Comodín se asustó mucho?', back: 'A Comodín ya se le pasó el susto. Eso sí, ahora les ladra a todos los relojes.' },
      { id: 'tesoro', say: '¡Ojalá sea un tesoro!', back: 'Me escribiste que ojalá fuera un tesoro. Yo creo que acertaste.' },
    ],
    silence: 'Pasé todo el viaje adivinando qué habría en el baúl. Willa decía que ropa vieja.' },

  { id: 'oporto', place: 'Oporto', country: 'Portugal', with: 'Comodín',
    text: [
      'El baúl de Oporto estaba lleno de polvo. Adentro había nueve naipes que mi abuela pintó a mano, cada uno con el retrato de una amiga. La reina de corazones es Willa, {tu}.',
      'También había una nota: «Les prometí que un día jugaríamos todas en la misma mesa». No alcanzó a cumplirlo.',
      'Willa me miró, yo la miré y Comodín ladró. ¡Vamos a invitarlas a todas! El {dia} te cuento de la primera.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Me alegra que te haya gustado la baraja. La llevo en el bolsillo de adentro.' },
      { id: 'todas', say: '¡Hay que juntarlas a todas!', back: 'Las vamos a juntar a todas, como me escribiste. ¡Ya tengo la primera respuesta!' },
      { id: 'abuela', say: 'Qué linda tu abuela', back: 'Sí que era linda mi abuela, {tu}. En este viaje la estoy conociendo de nuevo.' },
    ],
    silence: 'Todas las noches miro la baraja y me imagino cómo será cada una de las amigas.' },

  { id: 'masai-mara', place: 'Masái Mara', country: 'Kenia', with: 'Comodín',
    text: [
      'La primera amiga de la baraja es Wanjiru, de Kenia. Tiene setenta y nueve años y es piloto de avioneta. «Suban rápido», nos dijo, «antes de que el motor se arrepienta».',
      'Grité todo el vuelo. Al aterrizar, una jirafa metió la cabeza por la ventana y miró mis cartas, como si quisiera opinar.',
      'Wanjiru vio su retrato y se secó los ojos. ¡Viene, {tu}! El {dia} te escribo desde la India.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Me alegra que te haya gustado el vuelo con Wanjiru. Yo ya recuperé la voz.' },
      { id: 'jirafa', say: '¿Y qué opinó la jirafa?', back: 'La jirafa miró mis cartas, suspiró y se fue. Creo que iba perdiendo.' },
      { id: 'gritar', say: 'Yo también habría gritado', back: 'Un día volamos las dos con Wanjiru, y gritamos a coro.' },
    ],
    silence: 'Willa jura que no gritó en la avioneta. Yo todavía tengo sus uñas marcadas en el brazo.' },

  { id: 'jaipur', place: 'Jaipur', country: 'India', with: 'Comodín',
    text: [
      'En Jaipur, Indira tiñe telas en baldes de colores. «Yo juego cuando termino de trabajar», nos dijo, y nos puso a ayudar.',
      'Comodín cayó de cabeza en el balde rosado, {tu}, y se sacudió al lado de las sábanas blancas. Indira miró las manchas y dijo: «Quedaron mejor».',
      'En la noche nos ganó a las dos. ¡También viene! El {dia} te cuento más.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó mi carta. Comodín sigue un poco rosado, pero lo lleva con dignidad.' },
      { id: 'color', say: '¿Y se le salió el color?', back: 'A Comodín le queda rosada la punta de la cola. Creo que le gusta.' },
      { id: 'sabana', say: 'Quiero una de esas sábanas', back: 'Le conté a Indira que querías una sábana. Dice que ahora se las piden así, con patitas.' },
    ],
    silence: 'Ya bañé cuatro veces a Comodín, y la punta de la cola sigue rosada.' },

  { id: 'bangkok', place: 'Bangkok', country: 'Tailandia', with: 'Comodín',
    text: [
      'En Bangkok hay un mercado que flota. Malee vende sopa en su bote, y ahí jugamos.',
      'Yo iba ganando, ella entró a buscar más sopa, volvió y me dio vuelta el juego. Pasó tres veces, {tu}.',
      '¡Es que eran dos! Tiene una gemela, Mali, y se turnaban. «A tu abuela le hicimos lo mismo durante años», me dijeron. Vienen las dos. El {dia} te cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó lo de las gemelas. Yo todavía no sé con cuál hablé primero.' },
      { id: 'sabia', say: 'Yo creo que tu abuela sabía', back: '¡Mi abuela sabía! En una esquina de su carta escribió, muy chiquitito: «Son dos. No decir nada».' },
      { id: 'remar', say: '¿Y aprendiste a remar?', back: 'Remé tan mal que un señor me regaló una bolsa de mangos para que me fuera.' },
    ],
    silence: '¿Sabes que mi abuela sí sabía lo de las gemelas? En una esquina de su carta escribió: «Son dos».' },

  { id: 'kioto', place: 'Kioto', country: 'Japón', with: 'Comodín',
    text: [
      'En Kioto, Haruko nos sirvió el té sin decir una palabra. «Ni se te ocurra hablar», me susurró Willa. ¡A mí, {tu}! Casi exploto.',
      'Jugamos en silencio toda la tarde. Al lado de Haruko había un cojín vacío, con una flor encima.',
      'Al final me dio la flor. «Era el lugar de tu abuela», me dijo. «Ahora es tuyo». ¡Y viene! El {dia} te escribo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Me alegra que te haya gustado conocer a Haruko. Su flor está en la libreta de mi abuela.' },
      { id: 'callada', say: '¿Tú, callada una tarde?', back: 'Sí, callada una tarde entera. Willa anotó la hora, porque nadie le va a creer.' },
      { id: 'flor', say: 'Me emocionó lo de la flor', back: 'A mí también me emocionó la flor, {tu}. La guardé en la libreta de mi abuela, y todavía huele.' },
    ],
    silence: 'Después de esa tarde en silencio hablé tres horas seguidas. Pobre Willa.' },

  { id: 'karakorum', place: 'Karakórum', country: 'Mongolia', with: 'Comodín',
    text: [
      'Sarnai vive en la estepa de Mongolia, y nos mandó dos caballos. Le dije a Willa que mejor esperara, por su edad. No me contestó. Se subió de un salto y partió al galope.',
      'Yo llegué mucho después, abrazada al cuello del mío. «¿Por qué tan tarde?», me gritó Willa.',
      'Sarnai viene feliz, {tu}. El problema es que quiere traer el caballo. El {dia} te escribo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó mi carta. Sarnai viene sin caballo, pero va a traer la montura.' },
      { id: 'idola', say: '¡Willa es mi ídola!', back: 'Le conté a Willa que es tu ídola. Ahora quiere que yo le lleve la maleta.' },
      { id: 'adolorida', say: '¿Quedaste muy adolorida?', back: 'Sí, quedé adolorida. Llevo dos días comiendo de pie, {tu}. El caballo está perfecto.' },
    ],
    silence: 'Sarnai viene sin caballo, pero va a traer la montura, por si acaso. Yo todavía camino raro.' },

  { id: 'nueva-orleans', place: 'Nueva Orleans', country: 'Estados Unidos', with: 'Comodín',
    text: [
      'En Nueva Orleans, Ruby canta tan lindo que Comodín se quedó quieto dos canciones enteras. Pero al ver su retrato me lo devolvió. «A tu abuela le guardé un asiento durante años», me dijo, «y nunca volvió».',
      'Es la primera que nos dice que no, {tu}. Le dejé una nota debajo de la puerta: «Esta vez le guardamos el asiento a usted».',
      'Ojalá la lea. El {dia} te escribo desde Chile.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Gracias por contestarme. Me quedé triste con lo de Ruby, y saber de ti me hizo bien.' },
      { id: 'viene', say: 'Ruby va a ir, ya verás', back: 'Me escribiste que Ruby va a ir. Quiero creerte, {tu}, así que ya le reservé la silla.' },
      { id: 'nota', say: 'Qué linda la nota', back: 'La nota para Ruby la escribí cinco veces, porque se me corría la tinta por llorona.' },
    ],
    silence: 'Todavía no sabemos nada de Ruby. Igual le reservé la silla, porque una nunca sabe.' },

  { id: 'valparaiso', place: 'Valparaíso', country: 'Chile', with: 'Comodín',
    text: [
      'En Valparaíso subimos un cerro para conocer a Rosa, y nos abrió su nieta, Antonia. Rosa murió el invierno pasado, {tu}. Yo no supe qué decir.',
      'Al lado de la cama de Rosa había un cuadrito con el retrato de mi abuela. ¡Ella también la había pintado!',
      'Hablamos hasta la noche de nuestras abuelas. «Voy yo», me dijo Antonia, «y la llevo a ella». El {dia} te cuento más.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Gracias por tu respuesta, {tu}. Fue una tarde triste y linda a la vez.' },
      { id: 'abrazo', say: 'Un abrazo para Antonia', back: 'Le di a Antonia el abrazo que le mandaste. Me pidió que te devolviera otro, así que aquí va.' },
      { id: 'abuelas', say: 'Las abuelas no se van', back: 'Me escribiste que las abuelas no se van. Se lo leí a Antonia, y nos quedamos calladas un buen rato.' },
    ],
    silence: 'Antonia hizo el pan de su abuela y le quedó igualito. Me llamó para contarme.' },

  { id: 'ushuaia', place: 'Ushuaia', country: 'Argentina', with: 'Comodín',
    text: [
      'Elvira cuida el faro de Ushuaia hace cuarenta años. Cuando la invitamos se puso seria: «¿Y quién va a prender el faro?».',
      'Ya nos íbamos cuando golpearon la puerta. Eran todos los pescadores del pueblo. «Usted nos cuidó a nosotros», le dijeron. «Ahora nosotros le cuidamos el faro». ¡Viene, {tu}!',
      'El que no viene es un pingüino que se enamoró de Comodín. El {dia} te escribo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó mi carta. Elvira llama al faro todas las noches para saber cómo está.' },
      { id: 'pinguino', say: '¡Tráete al pingüino!', back: 'Lo de traer al pingüino lo conversamos en serio, pero su mamá no le dio permiso.' },
      { id: 'pescadores', say: 'Qué lindos los pescadores', back: 'Les dije a los pescadores que los encontraste lindos. Ahora se peinan para prender el faro.' },
    ],
    silence: 'Los pescadores prenden el faro todas las noches. Elvira los llama igual, para revisar.' },

  { id: 'toscana', place: 'La Toscana', country: 'Italia', with: 'Comodín',
    text: [
      'La gran partida va a ser en la casa de Willa, en Francia. Vamos en una moto con sidecar, y en medio de los girasoles se murió el motor.',
      '«¿Y si no viene nadie?», me dijo Willa, bajito. Le contesté lo que me decía mi abuela, {tu}: «Tú pon la mesa, que lo demás llega solo».',
      'Y en ese momento la moto partió sola. El {dia} te cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó mi carta. La moto no ha vuelto a fallar, pero la miro con respeto.' },
      { id: 'abuela', say: 'Fue tu abuela', back: 'Willa también cree que fue mi abuela. Ahora le da las gracias a la moto.' },
      { id: 'vienen', say: 'Van a llegar todas', back: 'Le leí a Willa que iban a llegar todas. Esa noche durmió de un tirón.' },
    ],
    silence: 'Llegamos bien. Willa le da las gracias a la moto, y yo hago como que no la escucho.' },

  { id: 'provenza', place: 'Provenza', country: 'Francia', with: 'Comodín',
    text: [
      'En la casa de Willa pusimos la mesa debajo de un árbol, con una torta de tres pisos que hice yo. Me di vuelta un minuto y tenía dos. Comodín miraba para otro lado, con crema en las orejas.',
      'Lo iba a retar cuando Wanjiru aterrizó en la lavanda, ¡con todas las amigas de mi abuela, {tu}! «¡Vinieron!», gritaba Willa.',
      'Solo falta Ruby. Esta noche jugamos. El {dia} te cuento todo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Me alegra que te haya gustado la llegada. Las gemelas todavía discuten por quién iba en la ventana.' },
      { id: 'torta', say: '¿Y qué hiciste con la torta?', back: 'A la torta le puse flores donde faltaba el piso, y todas me felicitaron.' },
      { id: 'ruby', say: '¿Y si Ruby llega tarde?', back: 'Por si Ruby llegaba tarde, le dejamos la silla puesta. Yo miraba el camino a cada rato.' },
    ],
    silence: 'Tapé con flores el piso que le faltaba a la torta. No le cuentes a nadie.' },

  { id: 'gran-mesa', place: 'Provenza', country: 'Francia', with: 'Comodín',
    text: [
      'Jugamos todas en la misma mesa, como quería mi abuela. Pusimos su retrato en la cabecera.',
      'De repente escuchamos a alguien cantando por el camino. ¡Era Ruby, con mi nota en la mano! Se paró frente al retrato y le dijo: «Al final, el asiento me lo guardaste tú».',
      'Mi abuela cumplió su promesa, {tu}. ¡Y me falta contarte lo mejor! El {dia} te escribo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó esa noche. La voy a contar hasta que sea viejita, así que prepárate.' },
      { id: 'ruby', say: '¡Yo sabía que Ruby iba a ir!', back: 'Le conté a Ruby que tú sabías que iba a venir. Dice que le habría gustado que le avisaran.' },
      { id: 'abuela', say: 'Tu abuela las estaba mirando', back: 'Yo también creo que mi abuela nos miraba, {tu}. Esa noche me salió el joker tres veces.' },
    ],
    silence: 'Seguimos todas en la casa de Willa. Nadie quiere ser la primera en hacer la maleta.' },

  { id: 'retrato', place: 'Provenza', country: 'Francia', with: 'Comodín',
    text: [
      'Entre los naipes de mi abuela apareció uno que no habíamos visto. Tenía el marco pintado, pero adentro no había nadie.',
      '«Dalo vuelta», me dijo Willa. Atrás decía: «Para la amiga que encuentre mi nieta. Que la pinte ella».',
      '¿Sabes a quién pinté? A ti, {tu}. La nariz me quedó un poco chueca, pero eres tú, y estás en la baraja al lado de Willa. El {dia} te escribo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Tu retrato ya se secó, y todas pasaron a conocerte.' },
      { id: 'llorar', say: 'Me hiciste llorar', back: 'Para que te rías: Comodín pasó la cola por tu retrato, y casi quedas con bigotes.' },
      { id: 'nariz', say: '¿Cómo que chueca la nariz?', back: 'Tenías razón en reclamar. Ya arreglé la nariz, y te quedó mejor que la mía.' },
    ],
    silence: 'Tu retrato ya se secó. Las gemelas dicen que tienes cara de ganar seguido.' },

  { id: 'capadocia', place: 'Capadocia', country: 'Turquía', with: 'Comodín',
    text: [
      '¡Te escribo desde un globo, {tu}! Vamos sobre Capadocia y está saliendo el sol.',
      'Al despedirnos, cada amiga me dio un naipe en blanco. «Tu abuela hizo su baraja», me dijo Haruko. «Ahora te toca hacer la tuya». El primero ya sabes de quién es.',
      'Pero cambió el viento, y vamos derecho a un pueblo que no sale en el mapa. ¡Alguien nos hace señas con una sábana! Te escribo apenas sepa quién es.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Qué bueno que te gustó. Con tanto viento, tenía miedo de que la carta no te llegara.' },
      { id: 'pintar', say: '¿A quién vas a pintar ahora?', back: 'Todavía no sé a quién voy a pintar ahora. Tú me vas a ayudar a elegir.' },
      { id: 'firme', say: '¡Agárrate firme!', back: 'Me agarré firme, como me dijiste. Comodín, por si acaso, se agarró de mí.' },
    ],
    silence: 'Con tanto viento no sé si te llegó mi carta. Ya estamos en tierra, y Comodín besó el suelo.' },
];

/**
 * El recuerdo del Tour en las cartas abiertas hasta la 1.102; el de las nuevas está en tour.js. {ciudad}: la última en que pasó; {n}: cuántas.
 * A cada carta le toca una por su número y por el largo de la lista: no se agregan ni se quitan, para que esas cartas sigan diciendo lo mismo.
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

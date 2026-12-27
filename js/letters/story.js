// Las cartas de Tessa: quince, en orden. Es una sola historia y aquí sólo hay textos; cuándo llega cada una lo dice engine.js y cómo se arma, compose.js.
//   id       también es su postal: img/letters/<id>.webp
//   text     sus párrafos. {tu}: el nombre de quien juega; si no lo puso, la frase se arregla sola
//   replies  lo que se le puede contestar: { id: lo que se guarda, say: lo que se lee en el botón, back: con qué parte la carta siguiente }
//   silence  con qué parte la siguiente si no se le contestó: con cariño y sin reproche
// Van dirigidas a una mujer. Los id no se cambian: están en lo guardado. Para sumar una carta se agrega al final, con su postal: a quien ya leyó todas le llega sola.
// La historia: de la libreta de su abuela cae un sobre sin entregar, para W., la amiga con la que se escribió cuarenta años (la de la página de Londres, en talk/cities.js). Tessa la busca por el mundo
// y en cada postal hay un paraguas violeta. Lo que no sabe, hasta Samarcanda, es que W. también la busca a ella.
export const LETTERS = [
  { id: 'atenas', place: 'Atenas', country: 'Grecia',
    text: [
      'Desde París te guardo un secreto. De la libreta de mi abuela se cayó un sobre cerrado que nunca mandó. Dice «Para W.», la amiga con la que se escribió cuarenta años. No trae dirección, solo un paraguas violeta dibujado.',
      'Así que voy a entregarlo yo, en mis días libres del tour. Partí por Atenas, donde un pescador baraja con una sola mano y me ganó tres veces. ¡Un maestro! Y no lo vas a creer: conoce a W.',
      'Te escribo en tres días. Eres la única que lo sabe.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Pegué tu «me gustó» en la tapa de la libreta. Ahora viaja conmigo.' },
      { id: 'sobre', say: '¿Qué habrá en ese sobre?', back: 'Yo tampoco sé qué hay en el sobre. Lo puse a contraluz y no se ve nada. No me juzgues.' },
      { id: 'mano', say: 'Aprende a barajar así', back: 'Practiqué lo de barajar con una mano, como me dijiste. Rompí una lámpara. Voy mejorando.' },
    ],
    silence: 'A lo mejor mi primera carta todavía anda dando vueltas por ahí. Esta corre más rápido.' },

  { id: 'napoles', place: 'Nápoles', country: 'Italia',
    text: [
      'El pescador me mandó a una pizzería de Nápoles donde W. juega todos los martes. Llegué un miércoles.',
      'En su mesa quedaba un paragüitas de papel, violeta. Y debajo de la mesa, un perro flaco que me robó el joker y salió corriendo. Lo perseguí seis cuadras. La carta me la devolvió. El que no se quiso ir fue él.',
      'Le puse Comodín, porque llegó sin aviso y calza en todas partes. Hace mucho que nadie me esperaba en la puerta, {tu}. En tres días te cuento dónde dormimos.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Le leí tu «me gustó» a Comodín y movió la cola. Lo tomo como su firma.' },
      { id: 'carino', say: 'Un cariño a Comodín', back: 'Le di a Comodín el cariño que mandaste. Pide otro, y dice que tiene que ser tuyo.' },
      { id: 'joker', say: '¿Y cómo quedó el joker?', back: 'El joker quedó con dos colmillos marcados. Lo sigo usando. Nadie se atreve a reclamar.' },
    ],
    silence: 'Comodín revisó el buzón y no encontró nada tuyo. Se sentó al lado a esperar. Yo le dije que andas ocupada.' },

  { id: 'amsterdam', place: 'Ámsterdam', country: 'Países Bajos',
    text: [
      'En ningún hotel aceptaban a Comodín, así que dormimos en un barco. La dueña arma un torneo en la cubierta: diecisiete personas, once bicicletas y una mesa que se mueve sola.',
      '¡Gané, {tu}! ¡Mi primer torneo! El premio era un queso del porte de una rueda. Nos duró dos días.',
      'En la pared firman quienes ganan. Justo encima de mi nombre, con letra finita, decía: «W., camino a Escocia». Le puse la mano encima un rato. Dame tres días y te cuento si hay castillos.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Tu «me gustó» llegó oliendo a queso. Debe ser cosa mía.' },
      { id: 'campeona', say: '¡Bravo, campeona!', back: 'Nadie me había dicho campeona por escrito. Lo leí cuatro veces. Bueno, cinco.' },
      { id: 'queso', say: '¿Me guardaste queso?', back: 'Te guardé un pedazo de queso, te lo juro. Comodín me mira con cara de inocente. Ya no hay queso.' },
    ],
    silence: 'Supe que andas con la semana llena. Nada de culpas: para eso escribo yo, para que tengas algo rico entremedio.' },

  { id: 'edimburgo', place: 'Edimburgo', country: 'Escocia',
    text: [
      'Aquí el viento me voló tres cartas y un sombrero que ni siquiera era mío. Comodín trajo las cartas. Con el sombrero se quedó.',
      'Un gaitero me contó que W. estuvo la semana pasada. «Habla poco, gana mucho y siempre pide dos tazas de té», me dijo. Dos tazas, {tu}. Una para ella y otra para la silla vacía.',
      'No supe qué contestar y le pedí otra canción. En tres días te escribo, si no salgo volando.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Con este frío, tu «me gustó» me sirvió de bufanda.' },
      { id: 'abrigo', say: '¡Abrígate, loca!', back: 'Me abrigué, como me retaste. Parezco un ropero con piernas.' },
      { id: 'taza', say: 'La taza es para tu abuela', back: 'Tienes razón, la segunda taza es para mi abuela. Desde que me lo dijiste, yo también pido dos.' },
    ],
    silence: 'Si me contestaste, el viento de Escocia se llevó tu carta. Alguien en Noruega debe estar muy contento.' },

  { id: 'reikiavik', place: 'Reikiavik', country: 'Islandia',
    text: [
      'Se puso verde el cielo. Verde, {tu}, moviéndose como una cortina con la ventana abierta. Perdí la partida por mirar para arriba y no me importó nada.',
      'Mi abuela decía que las cosas muy lindas hay que contárselas a alguien antes de dormir, o se pierden. Por eso te escribo a esta hora, con los guantes puestos.',
      'W. pasó hace dos días. ¡Dos! Dejó su paragüitas violeta en la taza. Comodín le ladró al cielo toda la noche. En tres días, otra carta.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Se te sintió la sonrisa en ese «me gustó». Yo también dormí contenta.' },
      { id: 'contigo', say: 'Ojalá haber estado ahí', back: 'Dijiste que ojalá hubieras estado. Yo miraba para el lado a cada rato, por si llegabas.' },
      { id: 'cielo', say: '¿Perdiste por mirar el cielo?', back: 'Sí, perdí por mirar el cielo. Y volvería a perder, si es con ese cielo.' },
    ],
    silence: 'Te imagino mirando tu propio cielo, sin apuro. Eso también es contestar.' },

  { id: 'habana', place: 'La Habana', country: 'Cuba',
    text: [
      'De la nieve a La Habana, con el mismo abrigo. Mala idea. Jugué contra cuatro hermanas que suman más de trescientos años y discuten cada carta. Perdí, me dieron de comer y perdí otra vez.',
      'La mayor vio la libreta y se quedó callada. «Esa letra la conozco», me dijo. «W. la lleva en una caja, y no se separa de ella». ¡Guarda las cartas de mi abuela, {tu}! ¡Todas!',
      'Después pusieron música y Comodín bailó mejor que yo. Tres días y te escribo.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Las cuatro hermanas leyeron tu «me gustó» y ahora quieren conocerte. Lleva hambre.' },
      { id: 'caja', say: '¡Yo quiero ver esa caja!', back: 'Yo también quiero ver esa caja. Sueño con ella. En el sueño es del porte de una casa.' },
      { id: 'baile', say: 'Quiero verte bailar', back: 'No me vas a ver bailar. Hay cuatro testigos, y a las cuatro les compré helado.' },
    ],
    silence: 'Las cuatro hermanas me preguntaron por ti. Les dije que estabas ganando una partida. ¿Verdad que sí?' },

  { id: 'oaxaca', place: 'Oaxaca', country: 'México',
    text: [
      'Entré a una panadería por el olor y me quedé por la pared. Ahí, en una foto, estaba mi abuela. Joven, doblada de la risa, con un joker pegado en la frente. Al lado, otra muchacha le sujetaba un paraguas.',
      'Yo la conocí seria, {tu}. Seria y con las manos tibias. Nunca la había visto reírse así.',
      'La panadera descolgó la foto y me la puso en las manos sin decir nada. La guardé en la página de París, donde partimos tú y yo. En tres días te escribo. Hoy me quedo mirándola.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Puse tu «me gustó» junto a la foto. Se ven bien las dos cosas juntas.' },
      { id: 'parecida', say: 'Seguro te pareces a ella', back: 'Dijiste que me parezco a ella. Tuve que salir a caminar un rato. Gracias, {tu}.' },
      { id: 'abrazo', say: 'Te mando un abrazo', back: 'Tu abrazo llegó entero. Lo usé dos veces: una por la foto y otra porque sí.' },
    ],
    silence: 'Hay cartas que no se contestan, se guardan. Creo que con la de la foto hiciste eso, y me gusta.' },

  { id: 'cusco', place: 'Cusco', country: 'Perú',
    text: [
      'A esta altura cansa hasta barajar. Jugué con un tejedor y su llama. La llama se comió mi cuatro de corazones. Revisamos las reglas: no dicen nada de llamas.',
      'W. pasó ayer. ¡Ayer, {tu}! Subí corriendo todas las escaleras de la ciudad y arriba no había nadie. Solo el paragüitas, clavado en una maceta.',
      'Me senté en un escalón y se me salieron unas lágrimas chicas, de las de cansancio. Comodín apoyó la cabeza en mi rodilla y no se movió hasta que se me pasó. En tres días te escribo mejor.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'La llama también quiso leer tu «me gustó». Alcancé a quitárselo.' },
      { id: 'corre', say: '¡Falta poco, corre!', back: 'Corrí, como me dijiste. Corrí tanto que se me acabó el continente.' },
      { id: 'descansa', say: 'Descansa un poco, amiga', back: 'Te hice caso: dormí once horas. Desperté con un perro en la almohada y yo en la orilla.' },
    ],
    silence: 'Si tu respuesta no llegó, ya sé quién se la comió. Tiene pestañas largas y cuatro patas.' },

  { id: 'hoi-an', place: 'Hoi An', country: 'Vietnam',
    text: [
      'De noche, en Hoi An, la gente suelta farolitos en el río y pide un deseo. Puse uno por mi abuela, uno por W. y uno por ti. El tuyo iba adelante, muy derechito.',
      '¡Y gané el Torneo de los Faroles! La final fue contra una niña de ocho años que no pestañea. Cuando perdió, me dio la mano y me dijo: «Jugaste bien». Quiero ser así cuando grande.',
      'Pero aquí nadie ha visto a W. Ni un paragüitas. ¿Y si le perdí la pista? En tres días te cuento.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Leí tu «me gustó» a la luz de un farol. Alumbraba más que el farol.' },
      { id: 'deseo', say: '¿Qué pediste para mí?', back: 'Lo que pedí para ti no se cuenta, o no se cumple. Pero es bueno. Es muy bueno.' },
      { id: 'pista', say: 'La vas a encontrar', back: 'Escribiste «la vas a encontrar», y lo repito cuando camino. Tiene buen ritmo para subir cerros.' },
    ],
    silence: 'Solté otro farolito para que te llegara mi carta. Si estás leyendo esto, funcionó.' },

  { id: 'katmandu', place: 'Katmandú', country: 'Nepal',
    text: [
      'Montañas enormes, banderitas de colores y yo, sin una sola pista. Te voy a decir la verdad, {tu}: hoy quise devolverme a mi casa.',
      'Una señora que vendía té me vio la cara y me sirvió sin preguntar. No hablábamos el mismo idioma. Jugamos igual, toda la tarde. Al irme me amarró una cinta en la muñeca y me tocó la mejilla, como hacía mi abuela.',
      'Entonces abrí la libreta en la página de París y me acordé de la primera noche, tú con las cartas y yo con el corazón en la boca. Sigo. En tres días, otra carta.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Tu «me gustó» llegó justo el día en que lo necesitaba. ¿Cómo haces eso?' },
      { id: 'cuenta', say: 'Cuenta conmigo', back: 'Dijiste «cuenta conmigo» y conté: tú, Comodín y yo. Somos tres. ¡Somos un trío!' },
      { id: 'sigue', say: 'No te rindas, Tessa', back: 'No me rendí, como me pediste. Y menos mal, {tu}, porque agárrate.' },
    ],
    silence: 'No importa que no escribas. Yo te cuento mis cosas igual, y con eso ya me siento acompañada.' },

  { id: 'samarcanda', place: 'Samarcanda', country: 'Uzbekistán',
    text: [
      'Siéntate, {tu}. En el mercado de Samarcanda, un vendedor de melones me vio llegar y gritó: «¡La pelirroja del perro! ¡Por fin!».',
      'Resulta que una señora de paraguas violeta anda preguntando por mí. El pescador de Atenas le contó que yo la buscaba, y partió detrás. Lleva semanas mostrando mi descripción por el mundo.',
      '¿Entiendes? ¡Yo la persigo a ella y ella me persigue a mí! Me reí tanto que terminé llorando, y el señor me regaló un melón. En tres días te cuento quién alcanza a quién.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: '¿Te gustó la del melón? Entonces sujétate, que esta viene mojada.' },
      { id: 'quieta', say: '¡Quédate quieta un rato!', back: 'Me dijiste que me quedara quieta. Tenías razón. Lástima que lo leí tarde.' },
      { id: 'increible', say: '¡No lo puedo creer!', back: '«¡No lo puedo creer!», me escribiste. Lo mismo grité yo, y se cayó una torre de melones.' },
    ],
    silence: 'Me imagino que te quedaste sin palabras. Yo también, un minuto entero. Mi récord.' },

  { id: 'zanzibar', place: 'Zanzíbar', country: 'Tanzania',
    text: [
      'La vi. En la popa de un barco que ya salía, un paraguas violeta. Corrí por todo el muelle gritando y agitando el sombrero, y Comodín ladraba como nunca.',
      'Ella también me vio, {tu}. Se paró, agitó el paraguas y gritó algo que se llevó el viento. Y a mí se me acabó el muelle. Sí. Me caí al agua, con libreta y todo. El sobre lo levanté bien alto: ni una gota.',
      'Un marinero me pasó una toalla y me dijo: «Cuando dos se buscan, una tiene que quedarse quieta». Te escribo en tres días. Ya sé dónde voy a esperarla.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: '¿Te gustó? ¡Me caí al mar, {tu}! Bueno, contándotelo a ti también me dio risa.' },
      { id: 'nadar', say: '¿Estás bien? ¿Y la libreta?', back: 'Estoy bien. La libreta se secó al sol, hoja por hoja. Ahora huele a mar.' },
      { id: 'vio', say: '¡Ella te vio!', back: 'Me vio, tal como dices. Me lo repito cada vez que miro la hora.' },
    ],
    silence: 'Por si quedaste preocupada: ya me sequé. Comodín, no. Comodín sigue feliz y mojado.' },

  { id: 'brighton', place: 'Brighton', country: 'Inglaterra',
    text: [
      'La última carta que W. le mandó a mi abuela tenía una estampilla de Brighton. Así que aquí estoy, en una banca frente al mar, con dos tazas de té. No me muevo más.',
      'Llueve. Ayer no vino nadie. Hoy tampoco, y el té se enfrió dos veces. Esperar es lo que peor me sale. Correr es fácil, {tu}; lo difícil es confiar en que alguien viene hacia ti.',
      'Pero me acuerdo de ti, que esperas tu carta sin perder la calma, y me quedo otro rato. Cruza los dedos. En tres días te escribo, pase lo que pase.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Leí tu «me gustó» en la banca, y se me pasó volando la última hora.' },
      { id: 'llega', say: 'Va a llegar', back: 'Escribiste «va a llegar». ¿Cómo sabías, {tu}? ¿Cómo sabías?' },
      { id: 'espero', say: 'Yo espero contigo', back: 'Dijiste que esperabas conmigo, así que te guardé un lado en la banca. Después tuve que prestarlo.' },
    ],
    silence: 'Te guardé un lado en la banca, por si pasabas. Después tuve que prestarlo.' },

  { id: 'encuentro', place: 'Brighton', country: 'Inglaterra',
    text: [
      'Al tercer día se sentó a mi lado, cerró el paraguas violeta, probó el té y dijo: «Está frío, niña. Te demoraste». ¡Yo!',
      'Se llama Wilhelmina. Mi abuela le decía Willa. Nos abrazamos tanto rato que Comodín se durmió. Después abrimos el sobre. Había un joker viejo y una línea de mi abuela: «Willa, en Londres perdí a propósito. Necesitaba una excusa para volver a verte».',
      'Willa no pestañeó. «Siempre lo supe», me dijo. «Botó un joker. Nadie bota un joker». Y ahí sí, {tu}, lloramos las dos. En tres días te cuento lo que falta.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'Willa leyó tu «me gustó» con los dos pares de anteojos. Lo guardó con las cartas importantes.' },
      { id: 'llore', say: 'Yo también lloré', back: '¿Lloraste? Nosotras seguimos. Willa sacó tres pañuelos, y uno es para ti.' },
      { id: 'joker', say: '¡Botó un joker!', back: 'Willa se rio fuerte con tu respuesta. Dice que quien entiende lo del joker entiende de amistad.' },
    ],
    silence: 'Willa preguntó si te había gustado. Le dije que a ti las cosas importantes se te quedan adentro.' },

  { id: 'montecarlo', place: 'Montecarlo', country: 'Mónaco',
    text: [
      'Willa nos inscribió sin preguntarme: Gran Torneo de Montecarlo, en parejas. Ella, yo, y el joker de mi abuela en el bolsillo, para la suerte. ¡GANAMOS, {tu}! Comodín durmió toda la final.',
      'Esa noche me entregó la caja. Cuarenta años de cartas. La última dice: «Willa, ojalá mi nieta encuentre una amiga a quien contarle todo. Con una basta».',
      'La leí dos veces y pensé en ti. Ya la encontré, abuela. Esta vez no te digo cuántos días, porque quiero darte la sorpresa. Pero voy a volver a escribir. Siempre.',
    ],
    replies: [
      { id: 'gusto', say: 'Me gustó', back: 'P. D.: A mí me gustó más, porque te lo pude contar a ti.' },
      { id: 'adonde', say: '¿Y ahora adónde vamos?', back: 'P. D.: Tengo el mapa abierto y a Comodín sentado encima. Donde ponga la pata, vamos.' },
      { id: 'cuarenta', say: 'Cuarenta años, entonces', back: 'P. D.: Cuarenta años, entonces. Yo pongo las estampillas y tú, el té.' },
    ],
    silence: '' },
];

/**
 * El recuerdo: algo muy breve, al final de la carta, de lo que se jugó en el Tour desde la anterior. Si no se jugó, no va. {ciudad}: la última en que pasó; {n}: cuántas.
 * Cada carta usa la que le toca por su número, así no se repiten.
 */
export const RECALL = {
  campeona: ['¡Ganaste el tour, {tu}! Lloré tanto que la tinta se corrió. Perdón.'],
  podio: ['Terminaste el tour en el podio, {tu}. Qué orgullo ser tu amiga.'],
  final: ['Terminaste el tour, ciudad por ciudad. No sabes cuánto te admiro.'],
  varias: ['Ganaste {n} fechas desde mi última carta. ¿Te dejo sola un ratito y haces esto?', '¡{n} fechas ganadas desde que te escribí! Voy a tener que comprar otra libreta.', 'Van {n} fechas ganadas desde mi última carta. Lo cuento en todas partes, me crean o no.'],
  gano: [
    'Sigo pensando en {ciudad}: ganaste, y casi me caigo de la silla.',
    'En {ciudad} aplaudí por veinte personas cuando ganaste. Todavía me arden las manos.',
    'Ganaste en {ciudad} y dormí con una sonrisa. Me dolía la cara al despertar.',
    'Le conté a Comodín cómo ganaste en {ciudad}. Me pidió que se lo contara de nuevo.',
    'Guardé una servilleta de {ciudad}, del día en que ganaste. Es mi favorita.',
    'Lo de {ciudad} lo ganaste tú solita. Yo solo grité.',
    'Todavía me dura la alegría de {ciudad}. Qué manera de ganar, {tu}.',
  ],
  segunda: [
    'Segunda en {ciudad}, y a un pasito. Yo te vi: ya estás tramando algo.',
    'Quedaste segunda en {ciudad} y me comí un helado para celebrarlo. Se celebra, claro que sí.',
    'Lo de {ciudad} estuvo tan cerca que me mordí hasta los guantes.',
    'Segunda en {ciudad}. La próxima la celebramos con torta, ya elegí el sabor.',
    'En {ciudad} te faltó un suspiro para ganar. Te presto uno de los míos.',
  ],
  tercera: [
    'Lo de {ciudad} no salió, y qué importa. Te sentaste, jugaste y vas a volver. Eso admiro.',
    'Un mal día lo tiene cualquiera, y el nuestro fue en {ciudad}. Ya pasó.',
    'En {ciudad} no se pudo. Te guardé un abrazo; cóbramelo en cuanto nos veamos.',
    'Perder en {ciudad} dolió, pero ahí me di cuenta de lo valiente que eres.',
    'Olvida lo de {ciudad}. Yo ya lo olvidé. ¿De qué hablábamos?',
  ],
};

// Las quince ciudades del tour, en orden de fecha, y lo que Tessa cuenta en cada una. Sus fondos están en img/tour/<id>.webp.
//   sight   algo cierto de la ciudad, llevado a la partida
//   page    la página de esa ciudad en la libreta de su abuela, que hizo el mismo tour: es la historia que une las quince fechas. Río es la página en blanco: se cuenta en coach-lines.js
//   turned  en las fechas de rondas al revés (engine/league.js), en vez de la página
//   tone    matiz y croma (oklch) del paño mientras se está ahí (ui/tone.js): los de su fondo o los de algo típico, distintos de los de la ciudad anterior
//   wear    cómo viste Tessa ahí (ui/tessa.js); sin él, como siempre
//   at      longitud y latitud, para el mapa del viaje · by: en qué se sigue a la próxima · via: por dónde pasa el barco, para no cruzar tierra
// Cada frase es [expresión, texto]. Hacen falta al menos tres de cada una para que otro tour no se lea igual (tests/coach.test.js). {tu}: el nombre de la persona; si no lo puso, esas no salen.
export const CITIES = [
  { id: 'paris', name: 'París', country: 'Francia', tone: [312, .045], at: [2.35, 48.86], by: 'tren',
    sight: [
      ['consejo', '¿Ves la torre? La iban a desarmar a los veinte años, y ahí sigue. Así te quiero ver hoy: que nadie te mueva.'],
      ['gana', 'París se ve mejor desde arriba. Casualmente, la tabla de posiciones también.'],
      ['nervios', 'Llevo tres croissants, y son puros nervios. Tú, tranquilidad: de los nervios me encargo yo.'],
      ['hola', 'Practiqué mi francés todo el viaje. Sé decir «hola», «gracias» y «esa carta es mía».'],
    ],
    page: [
      ['libreta', 'Esta libreta era de mi abuela, que hizo este mismo tour. En París anotó: «Ganar, 3 puntos. Salir segundo, 1. Llorar es gratis».'],
      ['libreta', 'Mi abuela hizo este tour y me dejó su libreta. Primera página: «París. Si ganas, 3 puntos. Si sales segundo, 1. Lo demás son fotos».'],
      ['libreta', 'Mi abuela ya recorrió estas quince ciudades. Su libreta empieza así: «Primer lugar, 3 puntos. Segundo, 1. Tercero, un buen café y a otra cosa».'],
      ['libreta', 'Traje la libreta de mi abuela, la del tour que hizo ella. París dice: «3 puntos para quien gana, 1 para quien sale segundo, y a dormir temprano».'],
    ] },
  { id: 'praga', name: 'Praga', country: 'República Checa', tone: [228, .034], wear: 'abrigo', at: [14.42, 50.08], by: 'tren',
    sight: [
      ['consejo', 'En el Puente de Carlos hay treinta estatuas y ninguna pestañea. Esa cara quiero cuando te llegue un joker.'],
      ['libreta', 'El reloj de la plaza está ahí desde 1410. Seis siglos viendo pasar gente con apuro. Tú, sin apuro.'],
      ['hola', 'Le dicen la ciudad de las cien torres. Yo conté hasta doce, choqué con una estatua y le pedí perdón.'],
      ['pulgar', 'Cuentan que aquí vivió un gigante de barro que obedecía todo lo que le escribían. Yo te escribí «gana». A ver si resulta.'],
    ],
    page: [
      ['libreta', 'La página de Praga tiene una mancha de café y una sola frase: «Mira las manos, no las caras». Hazle caso, ella sabía.'],
      ['animo', 'Aquí mi abuela perdió, ¿sabes? Escribió: «Hoy no. Mañana, sí». Es la página que más me gusta.'],
      ['libreta', 'Mi abuela anotó en Praga: «Quien espera su carta, duerme bien». Ella no dormía nunca, eso sí.'],
    ] },
  { id: 'viena', name: 'Viena', country: 'Austria', tone: [98, .042], wear: 'abrigo', at: [16.37, 48.21], by: 'tren',
    sight: [
      ['pulgar', 'El vals va en tres tiempos: tomas, ordenas, botas. ¿Ves? Ya sabes bailar.'],
      ['gana', 'Esa rueda gira desde 1897. Baja, pero siempre vuelve a subir. Guárdate esa idea para una mala ronda.'],
      ['consejo', 'Dicen que Beethoven se cambió de casa en Viena más de sesenta veces. Tú cambia de plan las veces que haga falta.'],
      ['hola', 'Pedí un café y me lo trajeron en bandeja, con un vaso de agua al lado. Me senté derecha por primera vez en años.'],
    ],
    page: [
      ['libreta', '«Viena: no guardes el joker para la foto. Úsalo». Mi abuela lo subrayó tanto que rompió la hoja.'],
      ['libreta', 'En la página de Viena hay una servilleta con una escala dibujada, sin una sola tachadura. Mi abuela tenía buen pulso.'],
      ['pulgar', '«Viena: perdí con elegancia. Sin elegancia habría sido perder dos veces». Qué ganas de haberla visto.'],
    ] },
  { id: 'venecia', name: 'Venecia', country: 'Italia', tone: [192, .046], wear: 'lluvia', at: [12.34, 45.44], by: 'barco', via: [[13.6, 44.6], [16, 42.6], [18.6, 40.3], [20.3, 37.6], [22.6, 36], [24.6, 37], [25.4, 39], [26.6, 40.3]],
    sight: [
      ['consejo', 'Venecia se apoya en miles de pilotes de madera, y aguanta hace siglos. Lo que no se ve es lo que sostiene. Como una buena mano.'],
      ['hola', 'Le pregunté a un gondolero por un atajo y se rio diez minutos. Aquí las calles son de agua.'],
      ['libreta', 'Hay más de cuatrocientos puentes y yo me perdí en el segundo. Por eso llevo la libreta y tú, las cartas.'],
      ['pulgar', 'En carnaval aquí todos usan máscara. En tu mesa también: ponte la tuya y que nadie sepa qué te falta.'],
    ],
    turned: [
      ['reves', 'La ciudad se ve al revés en el agua, y hoy las rondas también van al revés: partes con la escala sucia y terminas con dos tríos.'],
      ['reves', 'Mi abuela escribió la página de Venecia de cabeza. Ahora entiendo: hoy se juega al revés. Primero la escala sucia, lo más difícil.'],
      ['reves', 'Mira el canal: todo dado vuelta. Tu partida de hoy también. Primero la escala sucia, y al final los dos tríos.'],
    ] },
  { id: 'estambul', name: 'Estambul', country: 'Turquía', tone: [8, .052], at: [28.98, 41.01], by: 'barco', via: [[27.2, 40.5], [25.6, 39.3], [25.4, 37.6], [27.4, 35.6], [29.4, 32.6]],
    sight: [
      ['gana', 'Media ciudad está en Europa y la otra media en Asia. Crucé el puente solo para decir que desayuné en dos continentes.'],
      ['consejo', 'En el Gran Bazar nadie acepta el primer precio. Con el pozo, lo mismo: piensa dos veces antes de llevarte algo.'],
      ['hola', 'Esta ciudad es de los gatos. Uno se me sentó en la libreta, justo en tu página. Lo tomo como buena señal.'],
      ['pulgar', 'Me sirvieron té cinco veces sin que yo dijera que sí. Así se acumulan las cosas. Con las cartas altas pasa igual: suéltalas.'],
    ],
    page: [
      ['libreta', 'En Estambul mi abuela anotó: «Lo que no te sirve, suéltalo antes de que pese». Hablaba de cartas. Creo.'],
      ['pulgar', '«Estambul: me ofrecieron un té y un trío. Acepté los dos». Así era mi abuela.'],
      ['libreta', 'Mi abuela llegó aquí en barco, con la maleta mojada. La tinta de esta página se corrió, pero todavía se lee: «seguí jugando».'],
    ] },
  { id: 'el-cairo', name: 'El Cairo', country: 'Egipto', tone: [70, .044], wear: 'calor', at: [31.24, 30.04], by: 'avión',
    sight: [
      ['gana', 'Esa pirámide fue lo más alto del mundo por más de tres mil años. Primer lugar, y sin soltarlo. Tomemos nota.'],
      ['consejo', 'Son más de dos millones de bloques, puestos uno por uno. Nadie la hizo de una sola jugada. Tú tampoco te apures.'],
      ['nervios', 'A la Esfinge le falta la nariz, y aun así nadie le gana en cara de póquer. Obsérvala un ratito.'],
      ['hola', 'Ya se fue el sol, sigue el calor y yo no me saco el sombrero. Una hincha tiene principios.'],
    ],
    page: [
      ['libreta', '«El Cairo: esperé un siete toda la tarde. La pirámide lleva más tiempo esperando y no se queja». Página de mi abuela, textual.'],
      ['animo', 'Hay arena entre las hojas. Mi abuela nunca la sacudió, y yo tampoco pienso hacerlo.'],
      ['libreta', 'Mi abuela escribió aquí: «Si no ves el camino, ordena la mano otra vez». Me ha servido hasta para la vida.'],
    ] },
  { id: 'bombay', name: 'Bombay', country: 'India', tone: [155, .046], at: [72.84, 18.92], by: 'avión',
    sight: [
      ['consejo', 'Aquí reparten unos doscientos mil almuerzos al día, y casi ninguno llega a la mesa equivocada. Fíjate así en quién se lleva qué del pozo.'],
      ['gana', 'En las películas de Bombay siempre hay un baile antes del final. Si ganas, bailo. Es una amenaza.'],
      ['hola', 'Unos niños jugaban críquet con una caja de fruta de arco y me dejaron batear. Perdí la pelota. Me perdonaron.'],
      ['pulgar', 'Pedí algo «poquito picante» y todavía lloro. Tú juega, que yo voy por un vaso de leche.'],
    ],
    page: [
      ['pulgar', '«Bombay: me ganó una niña de nueve años. Le pedí la revancha y me volvió a ganar». Mi abuela, siempre tan honesta.'],
      ['libreta', 'Aquí hay una flor pegada. Se la regaló a mi abuela alguien que perdió contra ella. Escribió: «El mejor premio del tour».'],
      ['libreta', '«Bombay: ruido afuera, silencio adentro». Leo esta página y se me pasa el susto. Por si te sirve.'],
    ] },
  { id: 'tokio', name: 'Tokio', country: 'Japón', tone: [345, .056], wear: 'lluvia', at: [139.7, 35.68], by: 'avión',
    sight: [
      ['consejo', 'Las pagodas se mecen con los temblores, y por eso casi nunca se caen. Si la ronda viene mala, muévete con ella.'],
      ['hola', 'Aquí los trenes piden perdón si se atrasan un minuto. Así que ni se te ocurra hacerme esperar.'],
      ['gana', 'En el cruce de Shibuya pasan cientos de personas a la vez y nadie choca. Ordenar tu mano no puede ser más difícil.'],
      ['nervios', 'Saqué una lata de una máquina y era sopa de maíz, caliente. No entendí nada. Quiero otra.'],
    ],
    page: [
      ['libreta', 'Aquí mi abuela no entendía ni una palabra, y ganó igual. Anotó: «Un trío es un trío en todas partes».'],
      ['pulgar', '«Tokio: ordena la mano como ordenas tu casa». Ella era ordenada. Yo, bueno, tengo la libreta.'],
      ['animo', 'En esta hoja hay un pétalo de cerezo. En el árbol duran una semana. Este duró toda una vida.'],
    ] },
  { id: 'sidney', name: 'Sídney', country: 'Australia', tone: [256, .062], wear: 'calor', at: [151.21, -33.86], by: 'avión',
    sight: [
      ['consejo', 'Iban a construir esa ópera en cuatro años y tardaron catorce. Mírala ahora. Lo bueno se arma de a poco.'],
      ['gana', 'Aquí amanece antes que en casi todo el mundo. Si ganas hoy, ganamos primero que nadie.'],
      ['hola', 'Una cacatúa me robó media tostada mirándome a los ojos. Esa sí que sabe competir.'],
      ['pulgar', 'Aquí las estaciones van al revés que en París. No supe qué meter en la maleta, así que traje todo.'],
    ],
    turned: [
      ['reves', 'Estamos al otro lado del globo, y hoy las rondas también: primero la escala sucia, y los dos tríos al final.'],
      ['reves', 'Mi abuela dibujó Sídney patas arriba. Será por eso que hoy se juega al revés, de la escala sucia a los dos tríos.'],
      ['reves', 'Hemisferio contrario, rondas contrarias. Partes con la escala sucia, así que la paciencia va primero.'],
    ] },
  { id: 'nueva-york', name: 'Nueva York', country: 'Estados Unidos', tone: [282, .036], wear: 'abrigo', at: [-74, 40.71], by: 'barco', via: [[-66, 41], [-45, 46], [-20, 49.6], [-6, 49.4], [-1, 50.4]],
    sight: [
      ['gana', 'Al principio la gente no se fiaba de ese puente, así que hicieron cruzar veintiún elefantes. Aguantó. Tú también aguantas.'],
      ['nervios', 'Aquí todos caminan como si fueran perdiendo. Tú, a tu ritmo.'],
      ['hola', 'Pedí un trozo de pizza y era del porte de la mesa. Te guardé la mitad. Bueno, el borde.'],
      ['consejo', 'Dicen que esta ciudad nunca duerme. Yo tampoco, desde que empezó el tour.'],
    ],
    page: [
      ['libreta', '«Nueva York: aquí todos hablan fuerte. Gana la carta, no la voz». Mi abuela medía metro y medio, y nadie la hizo callar.'],
      ['animo', 'Mi abuela jugó aquí en una cocina, con tres sillas distintas y una ventana. Escribió que fue la mejor mesa de su vida.'],
      ['libreta', '«Nueva York: de día miré para arriba; de noche miré bien mis cartas. Cada cosa a su hora».'],
    ] },
  { id: 'londres', name: 'Londres', country: 'Reino Unido', tone: [240, .012], wear: 'lluvia', at: [-0.12, 51.5], by: 'barco', via: [[1.5, 51.3], [-1.5, 50.2], [-6, 48.6], [-9.4, 44.5], [-10, 40.5]],
    sight: [
      ['consejo', 'Big Ben no es la torre ni el reloj: es la campana. Moraleja: mira bien qué es cada cosa antes de botarla.'],
      ['hola', 'Llueve, para, llueve, para. Decidí no cerrar más el paraguas. Ni adentro.'],
      ['libreta', 'En la Torre cuidan a unos cuervos: cuentan que, si se van, cae el reino. Yo cuido esta libreta igual.'],
      ['gana', 'El metro más antiguo del mundo es el de aquí, de 1863. Me subí al revés y conocí lugares preciosos.'],
    ],
    page: [
      ['pulgar', '«Londres: vi a alguien sonreír con dos jokers en la mano. No sonrías con dos jokers en la mano». Consejo de mi abuela.'],
      ['libreta', 'La página de Londres está escrita chiquitito: «Cuando todos se apuren, sírvete otra taza».'],
      ['animo', '«Londres: perdí la partida y gané una amiga». Se escribieron cartas cuarenta años. De las otras cartas.'],
    ] },
  { id: 'lisboa', name: 'Lisboa', country: 'Portugal', tone: [264, .082], at: [-9.14, 38.72], by: 'avión',
    sight: [
      ['consejo', 'Ese tranvía amarillo sube por donde parece que no cabe. Cuando la ronda se ponga angosta, acuérdate de él.'],
      ['pulgar', 'Siete colinas, dicen. Las subí todas con tu maleta. De nada.'],
      ['libreta', 'Aquí está la librería más antigua del mundo que sigue abierta, de 1732. Entré por un mapa y salí con tres libretas.'],
      ['animo', 'Aquí le dicen saudade a esa nostalgia que no tiene traducción. A mí ya me está dando con este tour.'],
    ],
    page: [
      ['libreta', '«Lisboa: cerré con una carta que casi boto. Casi». Mi abuela le hizo un marquito a esa palabra.'],
      ['pulgar', 'Una receta de pasteles ocupa toda la página de Lisboa. Al final dice: «Las cartas, bien, gracias».'],
      ['animo', '«Lisboa: quedan pocas ciudades y no me quiero ir de ninguna». Te juro que esto lo podría haber escrito yo.'],
    ] },
  { id: 'marrakech', name: 'Marrakech', country: 'Marruecos', tone: [40, .062], wear: 'calor', at: [-7.99, 31.63], by: 'avión',
    sight: [
      ['consejo', 'En la plaza hay gente que vive de contar cuentos, y corta en lo mejor para que vuelvas mañana. Tú no cortes: termina.'],
      ['hola', 'La llaman la ciudad roja, y al atardecer se entiende. Me quedé mirando y casi se me pasa la hora.'],
      ['gana', 'Aquí el té se sirve desde bien arriba y no se derrama ni una gota. Ese pulso quiero hoy.'],
      ['libreta', 'El mercado es un laberinto. Dejé migas de pan para volver y se las comió un burro. Llegué igual.'],
    ],
    page: [
      ['libreta', 'A mi abuela le dijo un cuentacuentos: «El final no se adivina, se juega». Lo anotó dos veces.'],
      ['pulgar', '«Marrakech: compré una lámpara. No salió ningún genio. Tendré que jugar bien». Ay, abuela.'],
      ['animo', 'La página de Marrakech dice solamente: «Ya casi». Se me aprieta la guata cada vez que la leo.'],
    ] },
  { id: 'buenos-aires', name: 'Buenos Aires', country: 'Argentina', tone: [322, .066], at: [-58.38, -34.6], by: 'barco', via: [[-55.5, -35.6], [-52.4, -34], [-47.5, -28.5], [-44.8, -24.6]],
    sight: [
      ['gana', 'Ese obelisco lo levantaron en poco más de un mes. Cuando hay ganas, se puede. Y a nosotros nos sobran.'],
      ['hola', 'Aquí se cena a la hora en que yo ya estoy soñando. Por ti, hoy me quedo en pie.'],
      ['consejo', 'En el tango también se camina hacia atrás. No es retroceder: es elegancia.'],
      ['nervios', 'Queda esta y queda Río. Compré alfajores para los nervios. Ya no quedan.'],
    ],
    turned: [
      ['reves', 'Penúltima parada, y al revés: partes con la escala sucia y terminas con dos tríos. Como en el tango, un paso atrás para avanzar.'],
      ['reves', 'Esta es la última página con letra de mi abuela, y la escribió de abajo hacia arriba. Como hoy las rondas: primero la escala sucia.'],
      ['reves', 'La última fecha invertida del tour. Primero la escala sucia, y después todo es más fácil. Bueno, no todo: después viene Río.'],
    ] },
  { id: 'rio-de-janeiro', name: 'Río de Janeiro', country: 'Brasil', tone: [212, .05], wear: 'gala', at: [-43.17, -22.95],
    sight: [
      ['gana', 'Ese teleférico sube el cerro desde 1912. Nosotros venimos subiendo desde París.'],
      ['hola', 'El Cristo tiene los brazos abiertos desde 1931. Yo los tengo así desde que partimos, esperando este día.'],
      ['decidida', '¿Escuchas esos tambores? No sé si es una fiesta o es mi corazón.'],
      ['animo', 'Mi abuela llegó hasta aquí, miró el mar y cerró la libreta sin escribir nada. No le salían las palabras. A mí tampoco.'],
    ] },
];

// Lo que Tessa recuerda al volver a una ciudad. Cuál toca, y con qué datos, lo decide memories.js: aquí sólo hay textos, [expresión, frase].
//   {vez}      «la vuelta pasada» si fue en el tour anterior; si no, «la última vez»
//   {ciudad}   dónde están · {rival}: alguien de esa mesa, a quien se le ganó o que ganó · {cerradas}: cuántas rondas cerró la persona, desde dos
// Lo que le pasó a ella puede ser cualquier cosa; lo que le pasó a la persona sale siempre de lo guardado. Las que nombran algo que no se sabe no salen.
// Con 'final' al lado, sólo si esa vez fue la última fecha del tour.

/** Las de cada ciudad de la primera ruta, según el lugar que sacó ahí la última vez. */
export const AGAIN = {
  paris: {
    1: [['recuerda', 'París, donde nos conocimos. {vez} ganaste aquí, y yo celebré con tres croissants. Hoy pedí cuatro, por si acaso.']],
    2: [['recuerda', '{vez} aquí saliste en segundo lugar, y le dije a la torre que ibas a volver. Hola, torre. Mira quién vino.']],
    3: [['risa', '{vez} París nos dejó sin puntos y yo le saqué la lengua desde el taxi. Hoy vengo a pedirle disculpas. Después de la partida.']],
  },
  praga: {
    1: [['recuerda', '{vez} ganaste aquí, y le conté al reloj de la plaza. Me contestó con doce campanadas. O eran las doce.']],
    2: [['foto', 'Praga otra vez. {vez} saliste en segundo lugar, y tengo una foto borrosa de esa noche. Tiritaba yo, no la cámara.']],
    3: [['animo', '{vez} Praga nos ganó y me consolé con sopa. Hoy traje guantes, plan y cuchara.']],
  },
  viena: {
    1: [['recuerda', '{vez} ganaste aquí y bailé un vals con un mesero. No sabía bailar ninguno de los dos. Hoy vengo con zapatos.']],
    2: [['recuerda', '{vez} en Viena saliste en segundo lugar. Me comí la torta entera pensando en cómo te faltó tan poquito.']],
    3: [['decidida', '{vez} Viena nos mandó al último lugar de la mesa con mucha educación. Hoy le devolvemos la cortesía.']],
  },
  venecia: {
    1: [['risa', '{vez} ganaste aquí, y yo perdí un zapato en el canal. Volvería a perder el otro.']],
    2: [['recuerda', '{vez} aquí saliste en segundo lugar y yo perdí un zapato en el canal. Tú quedaste más cerca de lo tuyo que yo del zapato.']],
    3: [['pulgar', '{vez} aquí saliste en tercer lugar y yo perdí un zapato en el canal. Hoy traje botas y un plan. Las botas son buenas.']],
  },
  estambul: {
    1: [['recuerda', '{vez} ganaste aquí, y un gato se subió a la silla del primer lugar. Volví a ver si sigue. Sigue, y no me saludó.']],
    2: [['recuerda', '{vez} en Estambul saliste en segundo lugar. El señor del té todavía me pregunta por esa partida.']],
    3: [['animo', '{vez} Estambul no fue amable con nosotros, pero el té sí. Hoy vamos a tener las dos cosas.']],
  },
  'el-cairo': {
    1: [['punta', '{vez} ganaste aquí y se lo grité a la Esfinge. Puso la misma cara de siempre, pero yo sé que le gustó.']],
    2: [['recuerda', '{vez} aquí saliste en segundo lugar. Todavía me sale arena de los bolsillos, y me acuerdo cada vez.']],
    3: [['decidida', '{vez} en El Cairo salimos sin puntos y con arena hasta en las medias. Hoy traje otras medias.']],
  },
  bombay: {
    1: [['gana', '{vez} ganaste aquí y bailé, como había prometido. Hay testigos. Hoy ensayé un paso nuevo, tú sabrás.']],
    2: [['recuerda', '{vez} en Bombay saliste en segundo lugar, y yo me quedé con medio baile guardado. Hoy lo quiero terminar.']],
    3: [['risa', '{vez} aquí nos fue mal y encima yo pedí algo «poquito picante». Hoy por lo menos ya sé qué no pedir.']],
  },
  tokio: {
    1: [['recuerda', '{vez} ganaste aquí, y grité tan fuerte que un tren se atrasó. No tengo pruebas, pero me siento importante.']],
    2: [['foto', '{vez} en Tokio saliste en segundo lugar. Me hice una foto en una cabina con cara de «casi». Salí igualita.']],
    3: [['animo', '{vez} Tokio nos ganó en silencio y con mucho respeto. Me dolió igual. Hoy vengo con la espalda bien derecha.']],
  },
  sidney: {
    1: [['risa', '{vez} ganaste aquí, y la cacatúa me robó la otra mitad de la tostada. Un día perfecto para todos.']],
    2: [['recuerda', '{vez} en Sídney saliste en segundo lugar. Lo escribí en la arena y se lo llevó una ola. Hoy, otra marea.']],
    3: [['decidida', '{vez} aquí quedamos sin puntos y me quemé la nariz. Hoy traje sombrero y muchas ganas de desquite.']],
  },
  'nueva-york': {
    1: [['megafono', '{vez} ganaste aquí y lo grité en la calle. Me contestaron tres taxis. Fue mi momento más neoyorquino.']],
    2: [['recuerda', '{vez} en Nueva York saliste en segundo lugar. Subí a un edificio altísimo a pensar en eso. Desde arriba se veía bien.']],
    3: [['animo', '{vez} Nueva York nos pasó por encima, con las luces prendidas. Hoy le vamos a hacer ruido nosotros.']],
  },
  londres: {
    1: [['recuerda', '{vez} ganaste aquí y dejó de llover diez minutos. Lo anoté como coincidencia. Lo pensé como homenaje.']],
    2: [['recuerda', '{vez} en Londres saliste en segundo lugar, y celebramos con té. Hoy me gustaría algo con burbujas.']],
    3: [['risa', '{vez} aquí quedamos como mi paraguas: patas arriba en la primera esquina. Hoy traje uno firme, y a ti.']],
  },
  lisboa: {
    1: [['emocion', '{vez} ganaste aquí y me puse a llorar en un tranvía. Una señora me dio un pastel. No le expliqué que era de felicidad.']],
    2: [['recuerda', '{vez} en Lisboa saliste en segundo lugar. Me comí un pastel por cada punto que faltó. Fueron dos. Bueno, seis.']],
    3: [['animo', '{vez} Lisboa nos dejó sin puntos, y subí una colina entera para gritarlo. Hoy subo para otra cosa.']],
  },
  marrakech: {
    1: [['recuerda', '{vez} ganaste aquí, y el cuentacuentos de la plaza te metió en un cuento. Sales con capa. Te queda bien.']],
    2: [['recuerda', '{vez} en Marrakech saliste en segundo lugar. Me perdí en el mercado pensando en esa partida. Tres horas pensé.']],
    3: [['decidida', '{vez} aquí nos fue mal, y el burro se comió mis migas de pan otra vez. Con el burro ya me arreglé. Falta la mesa.']],
  },
  'buenos-aires': {
    1: [['gana', '{vez} ganaste aquí y di tres pasos de tango. Dos eran del mismo pie. Hoy practiqué el tercero.']],
    2: [['recuerda', '{vez} en Buenos Aires saliste en segundo lugar, y me duraron los alfajores hasta el postre. Un récord. Hoy, otro.']],
    3: [['animo', '{vez} aquí nos dieron una paliza con ritmo de tango. Hoy guío yo. Es decir, tú.']],
  },
  'rio-de-janeiro': {
    1: [['emocion', '{vez} cerramos el tour aquí, y ganaste esa última mesa. Todavía me acuerdo del ruido. Era yo, pero me acuerdo.', 'final']],
    2: [['recuerda', '{vez} aquí jugaste la última mesa del tour y saliste en segundo lugar. Hoy no hay nada que cerrar: solo jugar.', 'final']],
    3: [['recuerda', '{vez} aquí se acabó el tour, y la última mesa no quiso ayudar. Le guardo cariño igual. Pero hoy que ayude.', 'final']],
  },
};

/** Para cualquier ciudad, según lo que se sepa: el lugar (1, 2 o 3) o nada más que ya estuvieron (0). */
export const ANYWHERE = {
  0: [
    ['recuerda', '¡Yo conozco esa esquina! {ciudad}, otra vez. Me perdí ahí mismo, y me pienso perder de nuevo.'],
    ['hola', 'Volver a {ciudad} es como abrir una maleta vieja: siempre aparece algo. Esta vez apareciste tú, así que vamos bien.'],
    ['mapa', 'En {ciudad} ya no necesito mapa. Lo traje, pero para abanicarme.'],
    ['foto', 'Tengo una foto de cuando vinimos a {ciudad}. Salgo con los ojos cerrados. Hoy me saco otra, y con los ojos abiertos.'],
    ['pulgar', '{ciudad}, segunda parte. En las películas suele ser peor. Con nosotros no.'],
  ],
  1: [
    ['recuerda', '{ciudad} otra vez, y de aquí me acuerdo perfecto: {vez} ganaste. Yo no toqué nada, por si trae suerte.'],
    ['gana', '{vez} ganaste en {ciudad}. Me senté en la misma silla, con los mismos calcetines. Lavados.'],
    ['foto', 'Mira esta foto: {ciudad}, {vez}. La cara de quien gana es la tuya. La de quien grita es la mía.'],
    ['risa', '{vez}, cuando ganaste en {ciudad}, abracé a una estatua. Ya le avisé que quizás hoy de nuevo.'],
    ['punta', '¿Sabes quién ganó en {ciudad} {vez}? Tú. Ya lo sabías. Yo solo quería decirlo en voz alta.'],
    ['consejo', '{vez} ganaste en {ciudad}, y aquí la gente tiene memoria. Yo también. Hoy, como si fuera la primera.'],
    ['gana', '{vez} en {ciudad} le ganaste a {rival}. Pasé por la misma mesa y le di una palmadita.'],
    ['cuenta', '{vez} ganaste en {ciudad} y cerraste {cerradas} rondas. Las conté con los dedos, y después con los tuyos.'],
  ],
  2: [
    ['recuerda', '{vez} en {ciudad} saliste en segundo lugar. Me quedé con una palabra atravesada: «casi». Hoy me la trago.'],
    ['cuenta', '{vez}, un punto en {ciudad}. Lo tengo guardado en un frasquito. Al lado hay espacio para tres.'],
    ['libreta', 'Mi apunte de {ciudad} de {vez} dice: «Segundo lugar. Faltó un pelo». Hoy vengo a corregir esa hoja.'],
    ['decidida', '{vez} salimos de {ciudad} con un punto y una idea. El punto ya lo gastamos. La idea la tengo aquí.'],
    ['foto', 'Esta foto es de {ciudad}, {vez}: segundo lugar, y tú con cara de «la próxima». Bueno, es hoy.'],
    ['recuerda', '{vez} en {ciudad} solo te ganó {rival}. Lo he pensado en la ducha más de lo que me gustaría admitir.'],
    ['cuenta', '{vez} cerraste {cerradas} rondas en {ciudad} y saliste en segundo lugar. Con una más, bailábamos.'],
  ],
  3: [
    ['animo', '{vez} {ciudad} nos dejó sin puntos. No le guardo rencor. Le guardo una mirada, nada más.'],
    ['decidida', 'Con {ciudad} tenemos un asunto pendiente: {vez} salimos con las manos vacías. Hoy traje las manos y tú, la cabeza.'],
    ['risa', '{vez} perdimos en {ciudad} y lo arreglé comiendo. Fui a saludar a la señora de la panadería. Me reconoció.'],
    ['libreta', 'La hoja de {ciudad} de {vez} tiene una lágrima y una migaja. Hoy empiezo otra, limpiecita.'],
    ['pulgar', '{vez} en {ciudad} nos tocó perder. Alguien tenía que hacerlo, y ya cumplimos. Hoy que le toque a otro.'],
    ['recuerda', '{vez} en {ciudad} ganó {rival}, y yo aplaudí con una sola mano. Hoy traje las dos.'],
    ['hombros', '{vez} en {ciudad} no salió nada. Hasta se me quemó la tostada. Hoy desayuné bien, así que ya mejoramos.'],
  ],
};

/** Cómo terminó el tour anterior, para la portada: ganado, en el podio, más abajo ({puesto}: «quinto», «vigésimo»…), a medias o sin saber en qué lugar. */
export const LAST_TOUR = {
  won: [
    ['emocion', 'La vuelta pasada ganaste el tour entero. Lo tengo anotado en la primera hoja, en la última y en la mano.'],
    ['campeon', '¿Te conté que la vuelta pasada ganaste el tour? Sí, te conté. Todos los días. Hoy también.'],
    ['foto', 'Traje la foto de la vuelta pasada, la de cuando ganaste el tour. La señora del avión ya la vio dos veces.'],
  ],
  podium: [
    ['recuerda', 'La vuelta pasada terminaste en {puesto} lugar. ¡En el podio! Lo tengo anotado, con una mancha de mermelada.'],
    ['foto', 'Tengo la foto de la vuelta pasada: {puesto} lugar, en pleno podio. Salgo saltando, y se me ven solo los zapatos.'],
  ],
  placed: [
    ['libreta', 'La vuelta pasada terminaste en {puesto} lugar. Lo tengo anotado, con una mancha de mermelada.'],
    ['recuerda', 'La vuelta pasada terminaste en {puesto} lugar entre treinta y tres. Yo lo cuento de otra manera: llegaste hasta el final.'],
    ['cuenta', '{puesto} lugar, la vuelta pasada. Hice las cuentas en el avión: hay espacio para subir. Mucho cielo y poco techo.'],
  ],
  cut: [
    ['hombros', 'La vuelta pasada quedó a medio camino. Mejor: así no alcancé a deshacer la maleta.'],
    ['pulgar', 'La vuelta pasada la dejamos por la mitad. No pasa nada. Las ciudades no se van a ninguna parte, ya pregunté.'],
  ],
  unknown: [
    ['recuerda', 'Anoche releí la vuelta pasada en la libreta. Quince ciudades, y en todas te estoy gritando algo.'],
    ['foto', 'Ordené las fotos de la vuelta pasada. En casi todas salgo con la boca abierta. Se ve que te aliento con convicción.'],
    ['libreta', 'La libreta de la vuelta pasada quedó llena. Tuve que sentarme encima para cerrarla.'],
  ],
};

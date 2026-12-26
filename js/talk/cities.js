// Las quince ciudades del tour, en orden de fecha, y lo que Tessa cuenta en cada una. Sus fondos están en img/tour/<id>.webp.
//   sight   algo cierto de la ciudad, llevado a la partida
//   page    la página de esa ciudad en la libreta de su abuela, que hizo el mismo tour: es la historia que une las quince fechas
//   at      longitud y latitud, para el mapa del viaje · by: en qué se sigue a la próxima · via: por dónde pasa el barco, para no cruzar tierra
// Cada frase es [expresión, texto]. Hay varias para que otro tour no se lea igual. {tu}: el nombre de la persona; si no lo puso, esas no salen.
export const CITIES = [
  {
    id: 'paris', name: 'París', at: [2.35, 48.86], by: 'tren',
    sight: [
      ['consejo', '¿Ves la torre? La iban a desarmar a los veinte años, y ahí sigue. Así te quiero ver hoy: que nadie te mueva.'],
      ['gana', 'París se ve mejor desde arriba. Casualmente, la tabla de posiciones también.'],
      ['nervios', 'Llevo tres croissants, y son puros nervios. Tú, tranquilidad: de los nervios me encargo yo.'],
    ],
    page: [
      ['libreta', 'Esta libreta era de mi abuela, que hizo este mismo tour. En París anotó: «Ganar, 3 puntos. Salir segundo, 1. Llorar es gratis».'],
      ['libreta', 'Mi abuela hizo este tour y me dejó su libreta. Primera página: «París. Si ganas, 3 puntos. Si sales segundo, 1. Lo demás son fotos».'],
      ['libreta', 'Mi abuela ya recorrió estas quince ciudades. Empieza así: «Primer lugar, 3 puntos. Segundo, 1. Tercero, un buen café y a otra cosa».'],
    ],
  },
  {
    id: 'praga', name: 'Praga', at: [14.42, 50.08], by: 'tren',
    sight: [
      ['consejo', 'En el Puente de Carlos hay treinta estatuas y ninguna pestañea. Esa cara quiero cuando te llegue un joker.'],
      ['libreta', 'El reloj de la plaza está ahí desde 1410. Seis siglos viendo pasar gente con apuro. Tú, sin apuro.'],
      ['hola', 'Le dicen la ciudad de las cien torres. Yo conté hasta doce, choqué con una estatua y le pedí perdón.'],
    ],
    page: [
      ['libreta', 'La página de Praga tiene una mancha de café y una sola frase: «Mira las manos, no las caras». Hazle caso, ella sabía.'],
      ['animo', 'Aquí mi abuela perdió, ¿sabes? Escribió: «Hoy no. Mañana, sí». Es la página que más me gusta.'],
      ['libreta', 'Mi abuela anotó en Praga: «Quien espera su carta, duerme bien». Ella no dormía nunca, eso sí.'],
    ],
  },
  { id: 'viena', name: 'Viena', at: [16.37, 48.21], by: 'tren' },
  { id: 'venecia', name: 'Venecia', at: [12.34, 45.44], by: 'barco', via: [[13.6, 44.6], [16, 42.6], [18.6, 40.3], [20.3, 37.6], [22.6, 36], [24.6, 37], [25.4, 39], [26.6, 40.3]] },
  { id: 'estambul', name: 'Estambul', at: [28.98, 41.01], by: 'barco', via: [[27.2, 40.5], [25.6, 39.3], [25.4, 37.6], [27.4, 35.6], [29.4, 32.6]] },
  { id: 'el-cairo', name: 'El Cairo', at: [31.24, 30.04], by: 'avión' },
  { id: 'bombay', name: 'Bombay', at: [72.84, 18.92], by: 'avión' },
  { id: 'tokio', name: 'Tokio', at: [139.7, 35.68], by: 'avión' },
  { id: 'sidney', name: 'Sídney', at: [151.21, -33.86], by: 'avión' },
  { id: 'nueva-york', name: 'Nueva York', at: [-74, 40.71], by: 'barco', via: [[-66, 41], [-45, 46], [-20, 49.6], [-6, 49.4], [-1, 50.4]] },
  { id: 'londres', name: 'Londres', at: [-0.12, 51.5], by: 'barco', via: [[1.5, 51.3], [-1.5, 50.2], [-6, 48.6], [-9.4, 44.5], [-10, 40.5]] },
  { id: 'lisboa', name: 'Lisboa', at: [-9.14, 38.72], by: 'avión' },
  { id: 'marrakech', name: 'Marrakech', at: [-7.99, 31.63], by: 'avión' },
  { id: 'buenos-aires', name: 'Buenos Aires', at: [-58.38, -34.6], by: 'barco', via: [[-55.5, -35.6], [-52.4, -34], [-47.5, -28.5], [-44.8, -24.6]] },
  { id: 'rio-de-janeiro', name: 'Río de Janeiro', at: [-43.17, -22.95] },
];

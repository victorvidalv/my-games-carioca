// Lo que Tessa dice cuando está al lado de una mesa, los sábados en Individual y el Torneo, además de lo que exclama en el Tour (voice.js). Las ocasiones están en cheer.js. Si conversa (charla), también cuenta lo que contaría jugando (chat, en table-lines.js).
//   ocasión: { id: [frase, cara] }   (el audio, voice/y-<id>.m4a)
// Reglas: que sea cierto con lo que está a la vista de todos, sin nombres, sin pistas ni cartas de nadie, y hasta 75 letras.
import { DRAFT } from './draft.js';
import { TABLE } from './table-lines.js';

const BESIDE = {
  volando: {
    'ya-estas-abajo': ['¿Ya estás abajo? ¡Si recién me acomodaba!', 'asombro'],
    'rapido-como-un': ['¡Rápido como un gato con hambre!', 'grito'],
    'abajo-y-las': ['¡Abajo, y las cartas todavía están tibias!', 'bravo'],
  },
  abre: {
    'abres-tu-la': ['¡Abres tú! ¡La mesa queda inaugurada!', 'grito'],
    'eso-es-llegar': ['¡Eso es llegar con estilo!', 'bravo'],
  },
  baja: {
    'te-bajaste-casi': ['¡Te bajaste! ¡Casi boto el té!', 'asombro'],
    'que-linda-quedo': ['¡Qué linda quedó tu mesa! Parece vitrina.', 'bravo'],
    'por-eso-vengo': ['¡Por eso vengo! ¡Por momentos así!', 'bravo'],
    'te-bajaste-me': ['¡Te bajaste! ¡Me pongo de pie!', 'grito'],
    'se-me-escapo': ['¡Se me escapó un grito! Perdón. No, perdón nada.', 'grito'],
    'te-bajaste-y': ['Te bajaste, y yo crecí dos centímetros de orgullo.', 'confio'],
  },
  casi: {
    'te-queda-tan': ['Te queda tan poco que no sé dónde poner las manos.', 'unas'],
    'casi-me-estoy': ['¡Casi! Me estoy comiendo el borde del vaso.', 'ojos'],
    'ya-no-te': ['Ya no te queda nada. Yo no pestañeo.', 'ojos'],
    'que-cerquita-me': ['¡Qué cerquita! Me zumban los oídos.', 'unas'],
    'shhh-que-esto': ['Shhh, que esto se está cerrando.', 'silencio'],
  },
  ultima: {
    'se-viene-el': ['Se viene el final. ¡Me encantan los finales!', 'grito'],
    'queda-una-ronda': ['Queda una ronda. La miro enterita, no me pierdo nada.', 'respira'],
  },
  mitad: {
    'vamos-en-la-mitad': ['Vamos en la mitad. Voy por agua. Mentira, no me muevo.', 'ojos'],
    'media-partida-y': ['Media partida, y yo tan entretenida.', 'bravo'],
  },
  primero: {
    'vas-arriba-me': ['Vas arriba. Me senté más derecha, por respeto.', 'confio'],
    'yo-no-digo': ['Yo no digo nada. Pero vas ganando.', 'silencio'],
    'que-bien-se': ['Qué bien se ve tu nombre ahí arriba.', 'bravo'],
    'vas-adelante-y': ['Vas adelante, y con qué calma.', 'respira'],
  },
  remontar: {
    'esto-todavia-no': ['Esto todavía no termina. He visto cosas más raras.', 'dedos'],
    'vas-abajo-y': ['Vas abajo, y yo sigo de tu lado. Ni me corro.', 'confio'],
    'las-mejores-historias': ['Las mejores historias parten así: perdiendo.', 'confio'],
  },
  racha: {
    'cerraste-la-pasada': ['Cerraste la pasada y todavía estoy aplaudiendo.', 'bravo'],
    'que-ronda-hiciste': ['¡Qué ronda hiciste recién! La voy a contar en el tren.', 'asombro'],
  },
  revancha: {
    'se-barajo-se': ['Se barajó, se repartió y se olvidó. Vamos.', 'respira'],
    'cartas-nuevas-la': ['Cartas nuevas. La ronda pasada ya ni existe.', 'confio'],
    'perder-una-ronda': ['Perder una ronda da hambre. Ganar la otra, la quita.', 'confio'],
  },
  'les-queda': {
    'por-alla-queda': ['Por allá queda una carta. ¡Ay, mi corazón!', 'ojos'],
    'una-carta-le-queda': ['Una carta le queda, y a mí, ninguna uña.', 'unas'],
    'una-sola-que': ['¿Una sola? Que no le sirva nada, nada, nada.', 'dedos'],
  },
  bajaron: {
    'bajada-ajena-yo': ['Bajada ajena. Yo no aplaudo, que estoy contigo.', 'silencio'],
    'bajaron-por-alla': ['Bajaron por allá. Bonito, pero no es para tanto.', 'confio'],
    'ya-bajaron-tu': ['Ya bajaron. Tú, como quien oye llover.', 'respira'],
  },
  mazo: {
    'se-termino-el': ['¡Se terminó el mazo! Qué aguante el de esta mesa.', 'asombro'],
  },
  calma: {
    'falta-la-tuya': ['Falta la tuya, y yo no me voy a ninguna parte.', 'respira'],
    'ya-te-va-a': ['Ya te va a salir. Tengo buen olfato para eso.', 'confio'],
    'a-las-cartas': ['A las cartas buenas les gusta hacerse esperar.', 'confio'],
    'tu-tranquilidad-los': ['Tú, tranquilidad. Los nervios los pongo yo.', 'unas'],
  },
  larga: {
    'nadie-se-baja-todavia': ['Nadie se baja todavía. ¡Qué suspenso más largo!', 'unas'],
    'esta-ronda-ya': ['Esta ronda ya tiene canas.', 'ojos'],
    'nadie-todavia-nadie': ['¿Nadie? ¿Todavía nadie? Voy por galletas.', 'asombro'],
  },
  charla: {
    'que-rico-es': ['Qué rico es mirar cuando alguien juega con ganas.', 'confio'],
    'desde-aqui-se': ['Desde aquí se ve todo: la mesa, las cartas y mis migas.', 'ojos'],
    'mi-abuela-miraba': ['Mi abuela miraba partidas enteras sin hablar. Yo no salí a ella.', 'silencio'],
    'podria-mirar-esto': ['Podría mirar esto por horas. De hecho, eso hago.', 'respira'],
    'dibuje-la-mesa': ['Dibujé la mesa en mi libreta. Quedó chueca, pero feliz.', 'bravo'],
    'traje-galletas-para': ['Traje galletas para compartir. Llegué tarde: me las comí.', 'bravo'],
    'me-sente-de': ['Me senté de este lado porque es el lado bueno.', 'confio'],
    'se-esta-muy': ['Se está muy bien aquí. La silla también ayuda.', 'respira'],
    'si-te-hace': ['Si te hace falta suerte, tengo un poco en el bolsillo.', 'confio'],
    'estoy-calladita-esto': ['Estoy calladita. Esto es lo más calladita que puedo.', 'silencio'],
    'una-vez-aplaudi': ['Una vez aplaudí antes de tiempo. Nunca me lo perdonaron.', 'ojos'],
    'hoy-vine-con': ['Hoy vine con mis zapatos de mirar partidas.', 'bravo'],
    'te-conte-que': ['¿Te conté que hablo mientras duermo? Dicen que hablo de cartas.', 'dedos'],
    'voy-anotando-lo': ['Voy anotando lo mejor en la libreta. Ya llevo dos páginas.', 'confio'],
    'me-encanta-venir': ['Me encanta venir. Aquí hasta el silencio acompaña.', 'respira'],
    'trate-de-aprender': ['Traté de aprender ajedrez. Los caballos no me hacen caso.', 'confio'],
    'que-rapido-pasa': ['Qué rápido pasa el rato cuando la compañía es buena.', 'asombro'],
    'le-hago-barra': ['Le hago barra hasta a la carta que está por salir.', 'dedos'],
  },
};

/** Lo de esa ocasión: [{ id, text, face, file }]. Sin audio, file es null. */
export const besideLines = (occasion) => [
  ...Object.entries({ ...BESIDE[occasion], ...(occasion === 'charla' && TABLE.chat) }).map(([id, [text, face]]) => ({ id, text, face, file: `voice/y-${id}.m4a` })),
  ...[...(DRAFT.lado[occasion] ?? []), ...(occasion === 'charla' && DRAFT.mesa.chat || [])].map(([text, face], i) => ({ id: `lado-${occasion}-${i + 1}`, text, face, file: null })),
];
/** Las ya grabadas. */
export const BESIDE_LINES = Object.entries(BESIDE).flatMap(([x, own]) => besideLines(x).filter((l) => own[l.id]));

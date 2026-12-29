// Lo que dice Tessa cuando juega de pareja, los sábados y en la llamada (lo que conversa de las cartas, en table-lines.js): en qué escena (js/talk/scenes.js, js/pairs/talk.js, js/modes/parejas/talk), con qué cara (POSES, en poses.js) y con qué audio (voice/y-<id>.m4a).
// Cuándo habla lo decide el mismo motor de los demás (js/talk), y como todo lo suyo se oye, sólo dice lo de aquí: sin nombres, porque está grabado.
// Va dirigido a una mujer. Cada frase tiene que ser cierta siempre que salga su escena y estar en una sola.
// Para agregar una: se escribe aquí y se graba con su id. Si cambia el texto se graba de nuevo, con otro id. `npm test` avisa si falta algo.
import { DRAFT } from './draft.js';
import { TABLE } from './table-lines.js';

const LINES = {
  // Al empezar la partida
  helloMate: { 'que-ganas': ['¡Qué ganas de jugar contigo!', 'bravo'], 'hoy-equipo': ['¡Hoy somos equipo!', 'grito'], 'que-se-preparen': ['Tú y yo. ¡Que se preparen!', 'confio'], 'sin-libreta': ['Hoy no hay libreta. ¡Hoy juego!', 'bravo'] },
  againMate: { 'otra-juntas': ['¡Otra vez juntas!', 'bravo'], 'vuelve-la-dupla': ['¡Volvió la mejor dupla!', 'grito'], 'contigo-siempre': ['¿Otra partida? ¡Contigo, siempre!', 'confio'] },
  daySaturday: { 'los-sabados': ['¡Me encantan los sábados!', 'bravo'] },
  // Al empezar las demás rondas
  readyMate: { 'vamos-por-esta': ['¡Vamos por esta ronda!', 'grito'], 'si-sonrio': ['Si sonrío, tú no digas nada.', 'silencio'], 'cartas-nuevas': ['¡Cartas nuevas! Me encanta.', 'dedos'], 'esta-la-siento': ['Esta la siento nuestra.', 'confio'], confio: ['Yo confío en ti.', 'confio'] },
  ourLead: { 'vamos-ganando': ['¡Vamos ganando! Shhh…', 'silencio'], 'no-aflojemos': ['Vamos arriba. ¡No aflojemos!', 'confio'], miranos: ['¡Míranos, vamos primeras!', 'bravo'] },
  behind: { 'los-alcanzamos': ['Tranquila, los alcanzamos.', 'respira'], 'se-ganan-al-final': ['Estas se ganan al final.', 'confio'], 'a-remontar': ['¡A remontar!', 'grito'], 'se-da-vuelta': ['¡Vamos, que se da vuelta!', 'grito'], salimos: ['¡De esta salimos!', 'confio'], contigo: ['Contigo hasta el final.', 'respira'] },
  mateHard: { 'ya-paso': ['Ya pasó. ¡Vamos con esta!', 'respira'], 'borron': ['Borrón y baraja nueva.', 'confio'] },
  mateWonLast: { 'otra-igual': ['¡Vamos por otra igual!', 'bravo'], 'con-todo': ['¡Vienes con todo!', 'confio'], 'quien-te-pare': ['¡No hay quien te pare!', 'bravo'], 'ni-me-creo': ['¡Todavía no me lo creo!', 'asombro'] },
  foeWonLast: { nuestra: ['Esta ronda es nuestra.', 'confio'], 'es-ahora': ['¡La revancha es ahora!', 'grito'], 'esa-ya-se-fue': ['Esa ya se fue. Respira.', 'respira'], 'nos-toca': ['¡Ahora nos toca!', 'grito'] },
  half: { mitad: ['¡Mitad de camino!', 'grito'], 'otra-mitad': ['¡Vamos por la otra mitad!', 'confio'] },
  myRevenge: { 'no-me-pillan': ['Ahora no me pillan. ¡Vas a ver!', 'confio'] },
  last: { 'ultima-juntas': ['¡La última! ¡Juntas!', 'grito'], 'ultimo-esfuerzo': ['¡El último esfuerzo!', 'grito'], disfrutar: ['¡La última, y a disfrutar!', 'bravo'], 'la-ultima': ['¡La última, con todo!', 'grito'] },
  lastTight: { 'se-define': ['¡Se define aquí! ¡Qué nervios!', 'unas'], 'dame-la-mano': ['Dame la mano. Esta es la que vale.', 'dedos'] },
  // Mientras juega
  think: { 'que-hago': ['¿Y ahora qué hago?', 'dedos'], 'cual-boto': ['¿Cuál boto, cuál boto?', 'unas'] },
  iTake: { 'justo-esa': ['¡Justo la que quería!', 'bravo'], 'esa-me-sirve': ['¡Uy, esa me sirve!', 'asombro'] },
  iTookJoker: { 'un-joker': ['¡Un joker! ¡Un joker! Shhh…', 'silencio'], si: ['¡Sí, sí, sí!', 'bravo'] },
  mateJoker: { 'boto-un-joker': ['¿Botaron un joker? ¡No lo creo!', 'asombro'] },
  mateDropJoker: { 'era-un-joker': ['¡Ay! ¡Eso era un joker!', 'ojos'] },
  iDownFirst: { 'abro-yo': ['¡Abro yo! ¡Qué emoción!', 'grito'] },
  iDownFast: { 'ya-me-bajo': ['¿Ya? ¡Ni yo me la creo!', 'asombro'] },
  iDown: { 'me-bajo': ['¡Me bajo, me bajo!', 'bravo'], 'ahi-voy': ['¡Ahí voy! ¡Mira esto!', 'grito'] },
  iDownLast: { 'por-fin-me-bajo': ['¡Por fin! Ya me sudaban las manos.', 'respira'] },
  bothDown: { 'las-dos-abajo': ['¡Las dos abajo! ¡Ahora sí!', 'grito'], 'ahora-a-cerrar': ['Listo, las dos. ¡A cerrar!', 'confio'] },
  iOne: { 'me-queda-una': ['¡Me queda una! ¡No respiro!', 'ojos'], 'una-sola': ['¡Una! ¡Me falta una!', 'dedos'] },
  iOneStuck: { 'sal-cartita': ['¡Sal de una vez, cartita!', 'unas'] },
  waited: { 'tu-mandas': ['Espero. ¡Tú mandas!', 'confio'], 'me-aguanto': ['Ya, me aguanto… apenas.', 'unas'] },
  // Lo que hace su pareja
  mateDown: { 'te-bajaste': ['¡Te bajaste! ¡Te bajaste!', 'grito'], 'que-companera': ['¡Qué orgullo de compañera!', 'bravo'], bajada: ['¡Qué buena bajada!', 'bravo'], 'asi-se-juega': ['¡Así se juega!', 'confio'], 'que-mano': ['¡Qué mano, por favor!', 'asombro'], bravo: ['¡Bravo!', 'bravo'], 'no-lo-creo': ['¡No lo puedo creer!', 'asombro'] },
  mateOpen: { primero: ['¡Bajaste primero!', 'bravo'], abriste: ['¡Abriste la mesa!', 'grito'] },
  mateFast: { 'tan-rapido': ['¡Tan rápido! ¡Guau!', 'asombro'], recien: ['¡Recién repartieron!', 'asombro'], 'ni-yo-la-vi': ['¡Ni yo la vi venir!', 'ojos'] },
  mateTake: { bien: ['¡Bien, bien!', 'bravo'], eso: ['¡Eso!', 'grito'] },
  mateUnload: { 'bien-jugado': ['¡Muy bien jugado!', 'bravo'], salsa: ['¡Estás en tu salsa!', 'confio'] },
  mateLow: { viene: ['¡Se viene, se viene!', 'unas'] },
  mateOne: { 'una-cartita': ['¡Una cartita y cerramos!', 'dedos'], 'no-puedo-mirar': ['¡No puedo ni mirar!', 'ojos'], 'ya-casi': ['¡Ya casi, ya casi!', 'unas'], poquito: ['¡Falta poquito!', 'dedos'], dedos: ['¡Ya crucé los dedos!', 'dedos'] },
  mateLate: { 'yo-aguanto': ['Tranquila, yo aguanto.', 'respira'], calma: ['Calma, todavía se puede.', 'respira'], 'sin-rendirse': ['¡No te rindas!', 'confio'], 'yo-sigo': ['Yo sigo contigo.', 'respira'], respira: ['Respira hondo.', 'respira'], 'paso-a-paso': ['Paso a paso.', 'respira'], animo: ['¡Ánimo!', 'grito'], 'tu-puedes': ['¡Tú puedes!', 'confio'] },
  mateSlow: { 'sin-apuro': ['Piénsalo tranquila, yo te espero.', 'respira'], 'yo-tambien': ['Yo también me lo pensaría.', 'unas'] },
  // Lo que hacen los rivales
  foeDown: { 'se-bajaron': ['Uy, uy, uy… se bajaron.', 'unas'], 'que-se-bajen': ['Que se bajen. ¡Esto sigue!', 'confio'] },
  foeOne: { 'le-queda-una': ['¡Le queda una! ¡Ojo!', 'ojos'], 'nadie-respire': ['Nadie respire.', 'silencio'], nervios: ['¡Qué nervios!', 'unas'], ojo: ['¡Ojo!', 'ojos'] },
  longRound: { 'ronda-larga': ['¡Qué ronda más larga!', 'unas'], unas: ['¡Me como las uñas!', 'unas'], 'quien-baja': ['¿Quién se baja primero?', 'dedos'], 'dar-algo': ['¡Me va a dar algo!', 'ojos'] },
  reshuffle: { 'se-acabo-el-mazo': ['¡Se acabó el mazo! ¡Qué ronda!', 'asombro'] },
  // Al terminar la ronda
  mateWon: { cerraste: ['¡Cerraste! ¡Cerraste!', 'grito'], 'abrazo-de-equipo': ['¡Ven, abrazo de equipo!', 'bravo'], 'que-ronda': ['¡Qué ronda la tuya!', 'asombro'], 'eres-increible': ['¡Eres increíble!', 'bravo'], saltando: ['¡Estoy saltando!', 'bravo'] },
  iWonMate: { cerre: ['¡Cerré! ¡Cerré yo!', 'grito'], 'por-las-dos': ['¡Esta va por las dos!', 'bravo'], 'lo-viste': ['¿Lo viste? ¡Dime que lo viste!', 'asombro'] },
  foeWon: { 'esa-fue-de-ellos': ['Ya, esa fue de ellos.', 'respira'], 'la-que-viene': ['¡La que viene es nuestra!', 'confio'] },
  stuck: { 'me-pillaron': ['¡Me pillaron con todo!', 'ojos'], 'me-entusiasme': ['Perdón, me entusiasmé.', 'dedos'] },
  mateStuck: { 'los-recuperamos': ['No importa, los recuperamos.', 'respira'] },
  nobody: { 'nadie-cerro': ['¿Nadie cerró? ¡Qué locura!', 'asombro'] },
};
/** Lo que grita al final de la partida, en vez de Luisa. */
const END = {
  win: { ganamos: ['¡Ganamos! ¡Ganamos las dos!'], 'lo-hicimos': ['¡Lo hicimos! ¡Qué equipo!'], 'nadie-nos-para': ['¡Ganamos! ¡No hay quien nos pare!'] },
  lose: { 'me-encanto': ['No ganamos, pero me encantó.'], 'quiero-revancha': ['Uf… ¡quiero la revancha!'], 'que-bien-jugaste': ['Perdimos… ¡pero qué bien jugaste!'] },
  tie: { empatamos: ['¡Empatamos! ¡No lo puedo creer!'] },
};
/** En los avisos del sábado y del domingo (ui/notice.js). */
const NOTICE = { aqui: { 'en-tu-ciudad': ['¡Estoy en tu ciudad!'] }, vamos: { 'vamos-a-jugar': ['¡Vamos a jugar!'], 'a-la-mesa': ['¡A la mesa, que empezamos!'] }, gracias: { 'gracias-por-ayer': ['¡Gracias por jugar conmigo ayer!'] }, 'el-sabado': { 'nos-vemos': ['¡Nos vemos el sábado!'] } };

/** Todo lo de la mesa, por escena: lo de aquí y lo que conversa (table-lines.js). */
const SPOKEN = Object.fromEntries([...new Set([...Object.keys(LINES), ...Object.keys(TABLE)])].map((scene) => [scene, { ...LINES[scene], ...TABLE[scene] }]));

const fileOf = (id) => `voice/y-${id}.m4a`;
const rows = (group) => Object.entries(group).map(([id, [text, pose]]) => ({ id, text, pose, file: fileOf(id) }));
/** Todo lo que dice como pareja: [{ id, text, pose, file }]. */
export const PARTNER = [SPOKEN, END, NOTICE].flatMap((part) => Object.values(part).flatMap(rows));
const drafts = Object.entries(DRAFT.mesa).map(([scene, list]) => [scene, list.map(([text, pose], i) => ({ id: `${scene}-${i + 1}`, text, pose, file: null }))]);
const BY_TEXT = new Map([...Object.values(SPOKEN).flatMap(rows), ...drafts.flatMap(([, list]) => list)].map((x) => [x.text, x]));
/** El audio y la cara de una frase, por su texto. */
export const partnerLine = (text) => BY_TEXT.get(text);
export const partnerEnd = (how) => rows(END[how]);
export const noticeLines = (what) => rows(NOTICE[what]);

/** { escena: [frases] } */
function textsOf() {
  const out = Object.fromEntries(Object.entries(SPOKEN).map(([scene, group]) => [scene, rows(group).map((x) => x.text)]));
  for (const [scene, list] of drafts) out[scene] = [...(out[scene] ?? []), ...list.map((x) => x.text)];
  return out;
}

/** Su voz para el motor (js/talk). only: no dice nada que no esté aquí. talk y likes: cuántas ganas tiene de hablar y qué la entusiasma. often: cuántas veces más que los demás comenta lo mismo en una partida. most y rest: cuántas dice a lo más y los ms que descansa entre una y otra. Con esto salen unas cincuenta y seis por partida, más de una por minuto (tests/tessa.test.js); quien hace que no canse es el director, que le exige más a cada comentario si se acaba de hablar. */
export const voice = { only: true, react: 600, talk: 30, often: 3, likes: { down: 14, low: 12, joker: 6, idle: 20, take: 20, add: 14, card: 22, hand: 14, luck: 14 }, most: 90, rest: 12000, lines: textsOf() };

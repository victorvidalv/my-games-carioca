// Lo que la pareja de la persona le dice a ella: la acompaña, celebra, consuela y avisa. Nunca le habla como a un rival, ni le da pistas de qué cartas tiene nadie.
// Es el formato de js/talk/scenes.js, con lo que sabe chronicle.js. Lo que diría cualquiera va aquí o en common (js/people/voices/parejas.js); lo de cada personaje, allá.
const MINE = { withYou: true }, FIRST = { on: 'start', round: 1 }, LATER = { on: 'start', round: [2, 99], lastRound: false };

export const PARTNER = [
  // ── Al empezar ──
  { id: 'againMate', family: 'start', weight: 90, max: 1, also: 'helloMate', when: { ...FIRST, ...MINE, wasMate: true } },
  { id: 'foeMate', family: 'start', weight: 88, max: 1, when: { ...FIRST, ...MINE, wasFoe: true } },
  { id: 'behind', family: 'start', weight: 82, max: 1, when: { ...LATER, ...MINE, behind: true },
    lines: ['Vamos abajo, pero esto se remonta', 'Nos llevan ventaja. Por ahora', 'Tranqui, {tu}, hay partida', 'Una buena ronda y los pillamos', 'Perdiendo se juega más suelto'] },
  { id: 'turnedMate', family: 'start', weight: 94, max: 1, when: { ...LATER, ...MINE, turned: true },
    lines: ['¡Los pasamos! Ahora, a aguantar', '¡Dimos vuelta la partida, {tu}!', 'Mira quién va ganando ahora', 'Pasamos adelante. No mires atrás', '¿Viste la tabla? ¡Somos primeros!'] },
  { id: 'mateHard', family: 'start', weight: 86, max: 2, when: { ...LATER, ...MINE, stuck: 'you', pts: [50, 999] },
    lines: ['Lo de antes ya fue, {tu}. Vamos', 'Esta ronda la levantamos', 'Cartas nuevas. Esa ya no cuenta', 'Tú juega con calma, yo empujo', 'Arriba, {tu}. Queda partida'] },
  { id: 'readyMate', family: 'start', weight: 80, max: 2, when: { ...LATER, ...MINE },
    lines: ['¿Vamos por esta, {tu}?', 'Una ronda más de a dos', 'Tú y yo, como la anterior', '¿Cómo te vino la mano, {tu}?', 'A ver qué armamos esta vez', 'Yo te sigo, {tu}'] },
  { id: 'lastMate', family: 'start', weight: 88, max: 1, when: { on: 'start', lastRound: true, ...MINE },
    lines: ['La última, {tu}. Con todo', 'Pase lo que pase, buena dupla', 'Una más y a celebrar, {tu}', 'Llegamos hasta aquí en equipo', 'La última la jugamos sin miedo'] },
  // ── Mientras se juega ──
  { id: 'waited', family: 'waited', weight: 120, max: 2, when: { on: 'waited', ...MINE } },
  { id: 'mateLate', family: 'late', weight: 70, max: 2, when: { on: 'turn', actor: 'you', late: [1, 99], ...MINE },
    lines: ['Con calma, {tu}. Yo aguanto', 'Ya te sale. No aflojes', 'Tranqui, que yo ya estoy abajo', 'No los mires a ellos. Juega', 'Ya te va a tocar a ti, {tu}', 'Tú arma tranqui, yo entretengo'] },
  { id: 'mateSlow', family: 'slow', weight: 80, max: 1, familyMax: 2, when: { on: 'slow', ...MINE },
    lines: ['Piénsala bien, {tu}. Hay tiempo', 'Yo te espero, no hay apuro', 'Que esperen ellos', 'Lo que decidas está bien', 'Con calma, {tu}. Yo cuido la mesa'] },
  { id: 'iDownMate', family: 'down', weight: 76, max: 2, when: { on: 'laidDown', actor: 'me', youDown: false, ...MINE },
    lines: ['Yo ya bajé. Ahora vas tú, {tu}', 'Uno abajo. Te guardo lugar', 'Ya bajé. Ven cuando puedas', 'Ya tienes dónde agregar, {tu}', 'Parto yo. Tú, sin apuro'] },
  { id: 'bothDown', family: 'down', weight: 86, max: 2, when: { on: 'laidDown', actor: 'me', youDown: true, ...MINE },
    lines: ['Todo abajo. Ahora sí', 'Ya estoy contigo, {tu}. A soltar', 'Equipo completo en la mesa', 'Ya estamos en la mesa. A cerrar'] },
  { id: 'mateBoth', family: 'yourDown', weight: 118, max: 3, also: 'bothDown', when: { on: 'laidDown', actor: 'you', meDown: true, ...MINE },
    lines: ['Bajaste, {tu}. Ya estamos', 'Te esperaba abajo, {tu}. ¡Vamos!', '¡Eso! Ahora, a vaciar la mano'] },
  { id: 'mateDownFed', family: 'yourDown', weight: 119, max: 2, when: { on: 'laidDown', actor: 'you', fed: 'other', ...MINE },
    lines: ['Bajada con carta de {otro}. ¡Eso!', '{otro} puso la carta y tú, el arte', 'Gracias, {otro}. Muy buen aporte', 'Con ayuda de {otro}. Mejor todavía'] },
  { id: 'iOneMate', family: 'low', weight: 78, max: 2, when: { on: 'discarded', actor: 'me', left: 1, waits: 1, ...MINE },
    lines: ['Me queda una, {tu}. Cruza los dedos', 'Una y la ronda es nuestra', 'Una carta. Aguanta conmigo', 'Una, y cierro por el equipo', 'Una sola. Tú, cara de nada'] },
  { id: 'foeDown', family: 'down', weight: 64, max: 2, when: { on: 'laidDown', actor: 'other', pal: false, ...MINE },
    lines: ['Se bajó {otro}. Tranqui, {tu}', '{otro} bajó. Sigamos en lo nuestro', 'Que baje. Sigamos con lo nuestro', 'Ojo con {otro}, que ya está abajo', 'Hay que moverse: {otro} ya bajó'] },
  { id: 'foeOne', family: 'low', weight: 80, max: 2, when: { on: 'discarded', actor: 'other', pal: false, left: 1, waits: 1, ...MINE },
    lines: ['A {otro} le queda una. Atención', 'Cuidado, {tu}: {otro} quiere cerrar', '{otro} está a una. Soltemos rápido', 'Apuremos: a {otro} le queda una', 'Ojo, equipo, que {otro} se va'],
    answers: [{ by: 'actor', voice: [], lines: ['Ya es tarde para cuidarse, {otro}', 'Shh, {otro}. No me delates', 'Me miran mucho, {otro}', 'Cuídense, sí. Cuídense'] }] },
  { id: 'mateJoker', family: 'joker', weight: 94, max: 2, when: { on: 'drew', from: 'discard', actor: 'you', joker: true, ...MINE },
    lines: ['¡Un joker para el equipo!', '¡Bien visto, {tu}! Ese vale oro', '¿Botaron un joker? ¡Gracias!', 'Ese joker nos cambia la ronda'],
    answers: [{ by: 'giver', voice: ['heDroppedJoker:re'], lines: ['No quiero hablar de eso, {otro}', 'Que les aproveche, {otro}'] }] },
  { id: 'mateDropJoker', family: 'joker', weight: 94, max: 1, when: { on: 'discarded', actor: 'you', joker: true, reshuffled: false, ...MINE },
    lines: ['Eso era un joker, {tu}. Confío en ti', 'Un joker. Tendrás un plan, supongo', '¿El joker? Bueno. Tú sabrás', 'Ay, el joker… Nada, nada. Sigue'] },
  { id: 'mateAdds', family: 'add', weight: 60, max: 2, when: { on: 'laidOff', actor: 'you', owner: 'me', ...MINE },
    lines: ['Usa mi juego, que es del equipo', 'Para eso lo bajé, {tu}', 'Ahí queda perfecto. Sigue', 'Mi mesa es tu mesa, {tu}', 'Eso, suelta todo lo que puedas'] },
  { id: 'iAddMate', family: 'add', weight: 56, max: 2, when: { on: 'laidOff', actor: 'me', owner: 'you', ...MINE },
    lines: ['Te dejo una en lo tuyo, {tu}', 'Gracias por el lugar, {tu}', 'Lo tuyo y lo mío, bien juntitos', 'Tu juego le sirve al equipo'] },
  // ── Al terminar la ronda ──
  { id: 'mateRun', family: 'end', weight: 104, max: 2, when: { on: 'roundEnd', ourWin: true, ourRun: [2, 99], ...MINE },
    lines: ['Otra más para el equipo', 'Ya nos agarraron miedo, {tu}', 'Una tras otra. Qué dupla', 'Otra nuestra. Esto es costumbre', 'Seguimos de largo, {tu}'] },
  { id: 'foeWon', family: 'end', weight: 88, max: 3, when: { on: 'roundEnd', won: 'other', ourWin: false, ...MINE },
    lines: ['Esa fue de ellos. La otra, nuestra', 'Nada que hacer. Vamos por la próxima', 'Bien, {otro}. Disfrútala', 'Una ronda no es la partida, {tu}', 'Que celebren. Yo ya barajo'],
    answers: [{ by: 'won', voice: ['heWon:re'], lines: ['Y vienen más, {otro}', 'Acostúmbrate, {otro}'] }] },
  { id: 'mateStuck', family: 'end', weight: 98, max: 2, when: { on: 'roundEnd', stuck: 'you', pts: [70, 999], ourWin: false, ...MINE },
    lines: ['Esos puntos los carga el equipo', 'Me podía pasar a mí, {tu}', 'Pesa menos entre dos', 'No pasa nada. Lo recuperamos', 'Nos pillaron. Ya les tocará'] },
  { id: 'sorryMate', family: 'end', weight: 99, max: 2, when: { on: 'roundEnd', stuck: 'me', pts: [70, 999], ourWin: false, ...MINE },
    lines: ['{pts}. Perdona, {tu}. Te debo una', 'Te dejé la cuenta grande: {pts}', 'Los {pts} van por mi cuenta', 'Esta la perdí yo. La próxima no', 'Me pillaron con todo. Lo arreglo'] },
];

/**
 * Las escenas de siempre que le hablan a la persona como a alguien del otro lado: su pareja no las usa. Casi todas tienen arriba la suya.
 * Lo que un rival dice de otro cambia igual: de los de enfrente se avisa, no se bromea.
 */
const RIVAL_ONLY = new Set(['nextRound', 'youHardLast', 'youTake', 'heDroppedJoker', 'youDropJoker', 'downFedByOther', 'youAdd', 'youAddMine', 'youAddMineAgain', 'iAddYours', 'late', 'lateOnce', 'lateLong', 'slow', 'heDown', 'heOne', 'heWon', 'youStuck']);
export const notToMate = (scene) => (RIVAL_ONLY.has(scene.id) ? { ...scene, when: { ...scene.when, withYou: false } } : scene);

// Lo que se dicen los dos rivales entre ellos: se animan, se avisan y se consuelan. {otro} es siempre la pareja de quien habla.
// Mismo formato que js/talk/scenes.js, con lo que sabe chronicle.js. partner: 'other' es lo que nombra a su pareja.
const PAIR = { withYou: false, partner: 'other' }, LATER = { on: 'start', round: [2, 99], lastRound: false };

export const FOES = [
  // ── Al empezar ──
  { id: 'helloPal', family: 'start', weight: 80, max: 1, when: { on: 'start', round: 1, ...PAIR },
    lines: ['{otro}, hoy vamos de a dos', 'Tú y yo, {otro}. A ganarles', 'Cuento contigo, {otro}', '{otro}, que no nos vean dudar'] },
  { id: 'exMate', family: 'start', weight: 84, max: 1, when: { on: 'start', round: 1, withYou: false, wasMate: true } },
  { id: 'palLead', family: 'start', weight: 82, max: 1, when: { ...LATER, ...PAIR, ourLead: true },
    lines: ['Vamos delante, {otro}. No aflojes', '{otro}, así, tal como vamos', 'Nos está saliendo bien, {otro}', 'Que no nos alcancen, {otro}'] },
  { id: 'palBehind', family: 'start', weight: 82, max: 1, when: { ...LATER, ...PAIR, behind: true },
    lines: ['Hay que apretar, {otro}', '{otro}, así no llegamos', 'Nos llevan ventaja, {otro}. Vamos', '{otro}, ahora o nunca'] },
  { id: 'palTurned', family: 'start', weight: 92, max: 1, when: { ...LATER, ...PAIR, turned: true },
    lines: ['¡Los pasamos, {otro}!', 'Ahora vamos adelante, {otro}', '{otro}, mira la tabla. ¡Mírala!'] },
  { id: 'palReady', family: 'start', weight: 79, max: 2, when: { ...LATER, ...PAIR },
    lines: ['¿Vamos por otra, {otro}?', '¿Cómo te vino la mano, {otro}?', '{otro}, esta la necesitamos', 'Atención, {otro}, que son rápidos', '{otro}, tú primero y yo te sigo'] },
  { id: 'palLast', family: 'start', weight: 86, max: 1, when: { on: 'start', lastRound: true, ...PAIR },
    lines: ['La última, {otro}. No me falles', '{otro}, aquí se gana o se pierde', 'Una más, {otro}, y a casa', 'Todo lo que quede, {otro}'] },
  // ── Mientras se juega ──
  { id: 'palFed', family: 'gift', weight: 76, max: 2, when: { on: 'drew', from: 'discard', actor: 'other', giver: 'you', pal: true, withYou: false, joker: false, times: [2, 99] },
    lines: ['{otro}, a ti sí que te quieren', 'Aprovecha, {otro}, que invita {tu}', '{otro}, tú pide, que {tu} reparte', 'Shh, {otro}. Que siga botando así'] },
  { id: 'palDown', family: 'down', weight: 72, max: 2, when: { on: 'laidDown', actor: 'other', pal: true, withYou: false, meDown: false },
    lines: ['Bien, {otro}. Ahora voy yo', '¡Eso, {otro}! Me abriste camino', '{otro}, justo lo que faltaba', 'Bien, {otro}. Ya hay dónde soltar'] },
  { id: 'palBoth', family: 'down', weight: 80, max: 2, when: { on: 'laidDown', actor: 'other', pal: true, withYou: false, ourDown: true },
    lines: ['Ya bajamos, {otro}. A soltar', 'Ahora sí, {otro}. Apretemos', 'Equipo completo abajo, {otro}'] },
  { id: 'theyBoth', family: 'down', weight: 104, max: 1, when: { on: 'laidDown', actor: 'other', pal: false, theirDown: true, ...PAIR },
    lines: ['Ya bajó toda la pareja. Ojo ahora', 'Su equipo ya bajó. Esto apura', 'Ya no les falta bajar. A soltar'] },
  { id: 'palOne', family: 'low', weight: 78, max: 2, when: { on: 'discarded', actor: 'other', pal: true, withYou: false, left: 1, waits: 1 },
    lines: ['Cierra, {otro}, que yo aguanto', 'Una, {otro}. ¡Una!', 'Te queda una, {otro}. Tranqui', 'Vamos, {otro}, termina esto'] },
  // ── Al terminar la ronda ──
  { id: 'palRun', family: 'end', weight: 96, max: 2, when: { on: 'roundEnd', ourWin: true, ourRun: [2, 99], ...PAIR },
    lines: ['Otra nuestra, {otro}', 'Una tras otra, {otro}', 'Seguimos así, {otro}, y listo', 'Nadie nos corta, {otro}'] },
  { id: 'palStuck', family: 'end', weight: 95, max: 2, when: { on: 'roundEnd', stuck: 'other', stuckPal: true, pts: [70, 999], ourWin: false, withYou: false },
    lines: ['Eso se paga a medias, {otro}', '{pts}, {otro}. Ya los sacaremos', 'No pasa nada, {otro}. Sigamos', 'Te pillaron feo, {otro}. Ya pasó'] },
];

/** Las escenas de siempre en que uno se burla de otro, lo acusa o lo vigila: con la propia pareja no. Tiene arriba las suyas. */
const NOT_PAL = { fedHim: { pal: false }, heDownFedByYou: { pal: false }, heDown: { pal: false }, heStuck: { stuckPal: false } };
export const notToPal = (scene) => (NOT_PAL[scene.id] ? { ...scene, when: { ...scene.when, ...NOT_PAL[scene.id] } } : scene);

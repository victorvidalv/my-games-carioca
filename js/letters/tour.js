// Lo que Tessa recuerda del Tour al final de una carta: qué fue lo último que hicieron juntas y qué viene. Qué pasó lo saca engine.js (recallOf) el día en que se abre la carta; aquí se elige con qué palabras y se escribe.
// Lo elegido se guarda con la carta por su número en la lista (line y then), así una carta ya leída no cambia: las frases nuevas se agregan al final de su lista, y ninguna se borra ni se mueve.
//   {ciudad}: dónde fue · {rival}: a quién se le ganó o, si no se ganó, quién salió primero; no siempre se sabe · {n}: cuántas · {siguiente}: la próxima ciudad · {tu}: el nombre, que puede faltar
const DID = {
  gano: [
    'No me olvido de {ciudad}: ganaste tú, y {rival} todavía no entiende cómo.',
    'Voy a enmarcar la servilleta de {ciudad}, donde anoté que ganaste.',
    'Hoy le conté a un taxista cómo ganaste en {ciudad}. Se pasó dos calles.',
    'En {ciudad} le ganaste a {rival}, y cada vez que lo cuento ganas por más.',
    'Todavía estoy ronca por lo de {ciudad}. Así grité cuando ganaste.',
    'Me llegó la foto de cuando ganaste en {ciudad}. Salgo movida, de tanto saltar.',
    'Tu victoria de {ciudad} está en la primera página de la libreta.',
    'Cuando algo me sale mal, me acuerdo de que le ganaste a {rival} en {ciudad}, y se me pasa.',
    'Lo de {ciudad} lo celebré con un postre por cada ronda.',
    'La noche en que ganaste en {ciudad} dormí con la libreta bajo la almohada.',
  ],
  segunda: [
    'En {ciudad} quedaste segunda, y aplaudí tan fuerte que {rival} creyó que era por su victoria.',
    'Tu segundo lugar de {ciudad} viaja conmigo en el bolso de mano.',
    'En {ciudad} te ganó una sola persona. Al lado de su nombre dibujé un bigote.',
    'Guardé la entrada de {ciudad}. Atrás le escribí: «Segunda, y con ganas de más».',
    'Soñé con {ciudad}. Ganabas tú, y {rival} te llevaba las maletas.',
    'Vi una vitrina con trofeos y me acordé de {ciudad}. Segunda queda al ladito de primera, {tu}.',
    'En {ciudad} nos faltó un solo escalón, y era bien chiquito.',
  ],
  tercera: [
    'Por lo de {ciudad} te debo un helado. Ya probé tres, para estar segura.',
    'En {ciudad} le tocaba a {rival}. Otro día nos toca a nosotras.',
    'En {ciudad} las cartas se portaron mal, {tu}. Las tengo mirando la pared.',
    'Con la hoja de {ciudad} hice un barquito. Flotó, y eso es buena señal.',
    'Me dio risa lo serias que salimos en la foto de {ciudad}.',
    'Todavía no le perdono a {ciudad} esas cartas.',
    'De {ciudad} me quedo con el chocolate caliente que nos tomamos después.',
  ],
  varias: [
    'Ganaste {n} fechas desde mi otra carta. La de {ciudad} la celebré asomada a la ventana.',
    'Anoté {n} victorias tuyas desde la otra carta. Al lado de {ciudad} dibujé un sol.',
    'Me doy vuelta y ya ganaste {n} fechas. Con la de {ciudad} se me cayó el helado.',
    '¡Van {n} victorias desde mi otra carta, {tu}! La de {ciudad} la celebré como si fuera mía.',
    'Conté con los dedos: {n} fechas ganadas desde que te escribí, y la última en {ciudad}.',
  ],
  campeona: [
    '¡Ganaste el Tour, {tu}! En el hotel firmé como «amiga de la campeona».',
    'Eres la campeona del Tour. Ayer se lo conté a un semáforo, y se puso verde.',
    '¡Campeona del Tour! Esa noche dormí con los zapatos puestos, por si había que celebrar otra vez.',
    '¡Ganaste el Tour, {tu}! Para escribirlo ocupé dos páginas de la libreta.',
  ],
  podio: [
    '¡Terminaste el Tour en el podio, {tu}! Practiqué la foto frente al espejo, y salgo llorando.',
    'Eran treinta y tres, y terminaste el Tour entre las tres primeras. ¡Qué orgullo!',
    'Todavía me emociona ese podio del Tour. Desde abajo también se veía precioso.',
  ],
  final: [
    '¡Terminamos el Tour! Quince ciudades, {tu}. Todavía me despierto y no sé en cuál estoy.',
    'Se acabó el Tour y me quedó la libreta llena. Sales mucho.',
    'Quince ciudades de Tour, y no te bajaste en ninguna. Yo dejo a medias hasta las bufandas.',
  ],
  // Desde la otra carta no se jugó el Tour: se acuerda con cariño, sin decir cómo salió ni preguntar por qué.
  quieta: [
    'Colgué la ropa al sol y me acordé de {ciudad}, de lo bien que lo pasamos.',
    'Encontré en el abrigo la entrada de {ciudad}, y la miré un rato con una sonrisa.',
    'Barajando en el desayuno me acordé de {ciudad}. Se me cayó un as en la mermelada.',
    'Ordenando la libreta me quedé pegada en la hoja de {ciudad}.',
    'Hoy oí en la calle una canción que sonaba en {ciudad}. La seguí dos cuadras.',
  ],
};
/** Lo que sigue: la próxima ciudad; si no se jugó, sin apuro; al terminar un tour; y si ya se empezó otro. */
const THEN = {
  sigue: [
    'Descansa, que el Tour nos espera en {siguiente}.',
    'Ahora viene {siguiente}. Ya averigüé dónde desayunar.',
    'Nos vemos en {siguiente}. Yo voy a ser la que salta.',
    'En {siguiente} ya nos guardan una mesa.',
    'Para {siguiente} tengo un plan que no te cuento por carta.',
    'La maleta ya sabe que vamos a {siguiente}.',
    'Me voy directo a {siguiente}, a guardarte la silla.',
    'La próxima es {siguiente}, y ya estoy practicando el aplauso.',
  ],
  calma: [
    'Cuando quieras seguimos.',
    '{siguiente} nos espera. Vamos cuando tú digas.',
    'No hay apuro: yo te guardo la silla.',
    'El día en que te den ganas, yo llevo la libreta.',
  ],
  fin: [
    'Cuando quieras partimos otra vez.',
    'Si te dan ganas de otra vuelta, me avisas.',
    'Ahora descansa, que te lo ganaste.',
  ],
  otro: [
    '¡Y ya empezamos otra vuelta! Nos vemos en {siguiente}.',
    'Y ya vamos en otra vuelta. La próxima parada es {siguiente}.',
  ],
};
export const TOUR_LINES = { ...DID, ...THEN };

/** La primera de la lista que se pueda decir y no haya salido; si salieron todas, la que salió hace más tiempo. used: los números que ya salieron, del más antiguo al más reciente. */
function pick(lines, used, can) {
  const ok = lines.map((_, i) => i).filter((i) => can(lines[i]));
  return ok.find((i) => !used.includes(i)) ?? ok.sort((a, b) => used.lastIndexOf(a) - used.lastIndexOf(b))[0];
}
const can = ({ rival, next }) => (line) => (rival || !line.includes('{rival}')) && (next || !line.includes('{siguiente}'));

/** Elige las palabras de un recuerdo: lo mismo que entró, con line y then. read: las cartas ya leídas. */
export function worded(recall, read) {
  const old = read.map((x) => x.recall).filter((x) => x?.kind), of = (key, same) => old.filter(same).map((x) => x[key]).filter(Number.isInteger);
  return { ...recall, line: pick(DID[recall.kind], of('line', (x) => x.kind === recall.kind), can(recall)), then: pick(THEN[recall.after], of('then', (x) => x.after === recall.after), can(recall)) };
}
const COUNT = ['', '', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
/** Lo que se lee, o '' si algo de lo guardado ya no existe. say(texto): le pone el nombre de quien juega. cityOf y nameOf: el nombre de una ciudad y de un rival. */
export function tourNote({ kind, line, after, then, city, rival, next, n }, say, cityOf, nameOf) {
  const did = Object.hasOwn(DID, kind) && DID[kind][line], more = Object.hasOwn(THEN, after ?? '') && THEN[after][then], names = { ciudad: city && cityOf(city), rival: rival && nameOf(rival), siguiente: next && cityOf(next), n: COUNT[n] ?? n };
  const parts = [did, more].filter(Boolean).filter((x) => [...x.matchAll(/\{(ciudad|rival|siguiente|n)\}/g)].every(([, k]) => names[k]));
  return did && parts[0] === did ? parts.map((x) => say(x).replaceAll(/\{(ciudad|rival|siguiente|n)\}/g, (_, k) => names[k])).join(' ') : '';
}

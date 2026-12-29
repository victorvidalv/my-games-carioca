// Lo que Tessa recuerda del Tour al final de una carta: qué fue lo último que hicieron juntas y qué viene. Qué pasó lo saca engine.js (recallOf) el día en que se abre la carta; aquí se elige con qué palabras y se escribe.
// Lo elegido se guarda con la carta por su número en la lista (line y then), así una carta ya leída no cambia: las frases nuevas se agregan al final de su lista, y ninguna se borra ni se mueve.
//   {ciudad}: dónde fue · {rival}: a quién se le ganó o, si no se ganó, quién salió primero; no siempre se sabe · {n}: cuántas · {siguiente}: la próxima ciudad · {tu}: el nombre, que puede faltar
const DID = {
  gano: [
    'No me olvido de {ciudad}: ganaste tú, y {rival} todavía no entiende cómo.',
    'Encontré la servilleta de {ciudad}, donde anoté que ganaste. Tiene una mancha de té, y la voy a enmarcar igual.',
    'Hoy le expliqué a un taxista cómo ganaste en {ciudad}. Se pasó dos calles por escucharme.',
    'Sigo contando lo de {ciudad}. Le ganaste a {rival}, y cada vez que lo cuento ganas por más.',
    'Todavía tengo la voz ronca por lo de {ciudad}. Cuando ganaste grité tan fuerte que me pidieron silencio en dos idiomas.',
    'Me llegó una foto de {ciudad}, justo cuando ganas. {rival} sale mirando sus cartas, y yo salgo movida, porque estaba saltando.',
    'Tu victoria de {ciudad} está en la primera página de la libreta. Tuve que mover una receta de sopa.',
    'Cuando algo me sale mal, me acuerdo de que le ganaste a {rival} en {ciudad}, y se me pasa.',
    'Lo de {ciudad} lo celebré con un postre por cada ronda. No me preguntes cuántas rondas son.',
    'La noche en que ganaste en {ciudad} dormí con la libreta bajo la almohada. Amanecí con el espiral marcado en la cara, y muy contenta.',
  ],
  segunda: [
    'No me olvido de {ciudad}. Quedaste segunda, y aplaudí tan fuerte que {rival} creyó que era por su victoria.',
    'Repasé lo de {ciudad} en la libreta. Un segundo lugar es un punto, y ese punto viaja conmigo en el bolso de mano.',
    'En {ciudad} te ganó una sola persona. Al lado del nombre de {rival} dibujé un bigote.',
    'Guardé la entrada de {ciudad}. Atrás le escribí: «Segunda, y con ganas de más». Las ganas eran mías.',
    'Soñé con {ciudad}. En el sueño ganabas tú, y {rival} te llevaba las maletas.',
    'Vi una vitrina llena de trofeos y me acordé de {ciudad}. Segunda, {tu}. Eso queda al ladito de primera.',
    'En {ciudad} nos faltó un escalón. En la carta no se ve, pero estoy mostrándote con dos dedos lo chiquito que era.',
  ],
  tercera: [
    'Por lo de {ciudad} te debo un helado. Ya averigüé dónde, y probé tres para estar segura.',
    'Lo de {ciudad} ya lo conversé con la almohada. Dice que ese día le tocaba a {rival}, y que otro día nos toca a nosotras.',
    'En {ciudad} las cartas se portaron mal, {tu}. Las tengo castigadas, mirando la pared.',
    'Con la hoja de {ciudad} hice un barquito y lo eché a navegar. Flotó, y eso es buena señal.',
    'Me acordé de {ciudad} y me dio risa lo serias que salimos en la foto. En la próxima, con la lengua afuera.',
    'Todavía no le perdono a {ciudad} esas cartas. Le mandé una postal en blanco, para que sepa.',
    'De {ciudad} me acuerdo poco, porque decidí acordarme poco. Me quedo con el chocolate caliente que nos tomamos después.',
  ],
  varias: [
    'Ganaste {n} fechas desde mi otra carta, y la de {ciudad} la celebré asomada a la ventana.',
    'Anoté {n} victorias tuyas desde la otra carta. Al lado de {ciudad} dibujé un sol, porque se me acabaron las estrellas.',
    'Te escribo, me doy vuelta, y ya ganaste {n} fechas. Con la de {ciudad} se me cayó el helado, y no me importó nada.',
    '¡Van {n} victorias desde mi otra carta, {tu}! Desde {ciudad} camino por la calle como si las hubiera ganado yo.',
    'Conté con los dedos y son {n} fechas ganadas desde que te escribí. Al llegar a {ciudad} tuve que soltar la maleta para seguir contando.',
  ],
  campeona: [
    '¡Ganaste el Tour, {tu}! En el hotel, donde había que poner la profesión, puse «amiga de la campeona».',
    'Eres la campeona del Tour, y no he dejado de decirlo. Ayer se lo conté a un semáforo. Se puso verde.',
    '¡Campeona del Tour! Esa noche dormí con los zapatos puestos, por si había que salir a celebrar otra vez.',
    '¡Otra vez a escribirlo con letra grande: ganaste el Tour, {tu}! Ocupé las dos páginas.',
  ],
  podio: [
    '¡Terminaste el Tour en el podio, {tu}! He practicado la foto frente al espejo, y salgo llorando en todas.',
    'Eran treinta y tres, y terminaste el Tour entre las tres primeras. Lo escribo despacio para poder leerlo dos veces.',
    'Todavía me emociona ese podio del Tour. Yo no me subí, pero desde abajo también se veía precioso.',
  ],
  final: [
    '¡Terminamos el Tour! Quince ciudades, {tu}. Todavía me despierto y no sé en cuál estoy.',
    'Se acabó el Tour y me quedó la libreta llena. Anoche la leí entera, como si fuera una novela. Sales mucho.',
    'Quince ciudades, y no te bajaste en ninguna. Yo he dejado a medias hasta una bufanda, así que imagínate cuánto te admiro.',
  ],
  // Desde la otra carta no se jugó el Tour: se acuerda con cariño, sin decir cómo salió ni preguntar por qué.
  quieta: [
    'Colgué la ropa al sol y me acordé de {ciudad}, de lo bien que lo pasamos.',
    'Encontré en el abrigo la entrada de {ciudad}. Me la quedé mirando un rato, con una sonrisa que ni te cuento.',
    'Me puse a barajar en el desayuno, pensando en nosotras en {ciudad}. Se me cayó un as en la mermelada.',
    'Estuve ordenando la libreta y me quedé pegada en la hoja de {ciudad}. La leí dos veces, por gusto.',
    'Hoy oí en la calle una canción que sonaba en {ciudad} cuando fuimos. La seguí dos cuadras.',
  ],
};
/** Lo que sigue: la próxima ciudad; si no se jugó, sin apuro; al terminar un tour; y si ya se empezó otro. */
const THEN = {
  sigue: [
    'Descansa, que el Tour nos espera en {siguiente}. Yo alcanzo a llegar, aunque sea con los zapatos mojados.',
    'Ahora viene {siguiente}. Ya averigüé dónde se toma el mejor desayuno.',
    'Nos vemos en {siguiente}. Yo voy a ser la que salta.',
    'En {siguiente} nos guardan una mesa. Pregunté dos veces, por si acaso.',
    'Para {siguiente} tengo lista la libreta, el lápiz y un plan que no te cuento por carta.',
    'La maleta ya sabe que vamos a {siguiente}. La cerré sentada encima.',
    'De aquí me voy directo a {siguiente}, a guardarte la silla con mi abrigo.',
    'La próxima es {siguiente}, y yo ya estoy aplaudiendo bajito, para practicar.',
  ],
  calma: [
    'Cuando quieras seguimos. Las cartas no se van a ninguna parte.',
    '{siguiente} nos espera donde siempre ha estado. Vamos cuando tú digas.',
    'No hay apuro. El Tour nos guarda la mesa, y yo te guardo la silla.',
    'El día en que te den ganas, yo llevo la libreta.',
  ],
  fin: [
    'Cuando quieras partimos otra vez. Yo todavía no desarmo la maleta.',
    'Si un día te dan ganas de otra vuelta, me avisas. Llego antes que el aviso.',
    'Ahora descansa, que te lo ganaste. La próxima vuelta al mundo no se va a ir sin nosotras.',
  ],
  otro: [
    'Y mira cómo somos: ya empezamos otra vuelta. ¡Nos vemos en {siguiente}!',
    'Y como no sabemos estarnos quietas, ya vamos en otro. La próxima parada es {siguiente}.',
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

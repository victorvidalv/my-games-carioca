// Tessa, la coach del Tour mundial: joven, alegre y la hincha número uno de quien juega. Antes de cada fecha saluda, mira la ciudad y habla de los dos rivales;
// al terminar, cuenta cómo quedó todo; y al final, cierra el tour. Todo sale de lo que ya pasó (engine/league.js), del estilo de cada rival (ai/styles.js)
// y de cada ciudad (cities.js), así que siempre es cierto. No conoce la pantalla: devuelve una lista de { text, mood, about }.
//   mood   su expresión, img/league/tessa-<mood>.webp · about: de qué rival habla, para mostrarlo
//   when   qué tiene que pasar; un par [desde, hasta] es un rango. Van de lo más llamativo a lo más general.
//   lines  sin suponer el género de nadie. {tu}: el nombre de la persona; si no lo puso, esas no salen. {quien}, {n}, {lugar}, {puntos}…: de lo que se habla.
//   must   es la noticia del día: se dice aunque la fecha anterior haya sido lo mismo. En lo demás, no se habla dos fechas seguidas de lo mismo.
// Con el mismo tour dice siempre lo mismo, y en él no repite una frase mientras le queden otras.
import { DATES, ME, dateOf, rivalsOf, standings, tablesOf } from '../engine/league.js';
import { createRng } from '../engine/rng.js';
import { CITIES } from './cities.js';
import { WORDS, facts, fitsAll, mark } from './preview.js';

export const MOODS = ['hola', 'consejo', 'libreta', 'alerta', 'reves', 'decidida', 'gana', 'punta', 'pulgar', 'animo', 'nervios', 'campeon'];

/** Al llegar a la primera ciudad. again: ya jugaron un tour. */
const FIRST = [
  { mood: 'hola', when: { again: false }, lines: ['¡{tu}, llegaste! Soy Tessa, tu coach y tu hincha número uno. Son quince ciudades, y partimos aquí, en {ciudad}.', '¡Llegaste! Soy Tessa, tu coach y tu hincha número uno. Son quince ciudades, y partimos aquí, en {ciudad}.'] },
  { mood: 'hola', when: {}, lines: ['¡{tu}! ¿Otra vuelta al mundo? No desarmé la maleta, por si acaso. ¡{ciudad} otra vez!', '¡Volvimos! Mismas quince ciudades, otros rivales y la misma hincha. Hola de nuevo, {ciudad}.', '¡{tu}, qué ganas tenía! El tour anterior ya es historia. Aquí, en {ciudad}, todos parten de cero.'] },
];
/** Al llegar a las demás: qué quedó de la ciudad anterior ({antes}), según cómo le fue ahí. */
const ARRIVE = {
  1: [['gana', '¡{tu}! Todavía me duran los gritos de {antes}. Guardé un poquito de voz para {ciudad}.'], ['punta', 'Ganaste en {antes} y vine todo el viaje contándoselo a quien se sentó al lado. ¡Bienvenida sea {ciudad}!'], ['hola', '¡{ciudad}! Dormí con la libreta abrazada. ¡Qué partida la de {antes}, {tu}!'],
    ['gana', 'En el {medio} me preguntaron si vi a quien ganó en {antes}. ¡Dije que sí, que voy contigo!'], ['hola', '¡{tu}, llegamos a {ciudad}! Traigo de {antes} tres puntos y cero uñas.'], ['punta', 'Lo de {antes} no fue suerte. Fue buena mano y mejor cabeza. Ahora, {ciudad}.'],
    ['hola', '{ciudad} nos espera. Y después de {antes}, te aseguro que nos espera con cuidado.'], ['gana', 'Ya le puse una estrella a la página de {antes}. ¿Le ponemos otra a {ciudad}?']],
  2: [['hola', 'De {antes} nos trajimos un punto. No llena la maleta, pero tampoco la deja vacía. ¡Hola, {ciudad}!'], ['consejo', 'En {antes} te faltó poquito, {tu}. En {ciudad} vamos por los tres.'], ['libreta', 'Repasé lo de {antes} todo el viaje. Un punto, y dos ideas nuevas. Estamos en {ciudad}.'],
    ['hola', '¡{ciudad}, {tu}! Un punto en {antes} y aquí seguimos, con los zapatos puestos.'], ['decidida', 'Segundo lugar en {antes}. Me sirvió para dormir, no para soñar. ¡Vamos, {ciudad}!']],
  3: [['animo', '{antes} ya quedó atrás. En {ciudad} nadie sabe lo que pasó, y yo no pienso contarlo.'], ['hola', '¡Arriba, {tu}! Ciudad nueva, cartas nuevas. Lo de {antes} lo dejé en el {medio}.'], ['decidida', 'De {antes} no me traje puntos, me traje ganas. ¿Se nota, {ciudad}?'],
    ['animo', 'No dormí pensando en {antes}, {tu}. Y a las cuatro de la mañana lo entendí: en {ciudad} nos toca.'], ['consejo', '¿Mal día en {antes}? Sí. ¿Se acabó? Mira por la ventana: es {ciudad}.']],
};

/** Por qué fijarse en ese rival. Los hechos son los de preview.js, con `past`: cómo le fue a la persona contra él en el tour anterior. */
const WATCH = [
  { mood: 'consejo', when: { played: 0 }, lines: ['Empecemos por {quien}.', 'Primer nombre de la libreta: {quien}.', 'Hoy se sienta contigo {quien}.'] },
  { mood: 'alerta', must: true, when: { leader: true }, lines: ['¡Hoy te toca {quien}, que va primero!', '¡{quien} va en la punta! Ganarle hoy aprieta la tabla.', 'Mira quién viene: {quien}, primer lugar.'] },
  { mood: 'alerta', when: { run: [3, 14] }, lines: ['¡Cuidado con {quien}, lleva {n} fechas seguidas ganando!', '{quien} trae {n} triunfos al hilo. ¡Alguien tiene que cortarlos!', 'Nadie frena a {quien} hace {n} fechas. ¿Y si eres tú?'] },
  { mood: 'libreta', when: { past: 'lost' }, lines: ['¿Te acuerdas de {quien}? El tour pasado te ganó. ¡Revancha!', 'El tour pasado {quien} salió mejor que tú. ¡Hoy no!'] },
  { mood: 'libreta', when: { past: 'won' }, lines: ['A {quien} ya le ganaste en el tour pasado. ¡Otra vez!', 'Tengo anotado que el tour pasado le ganaste a {quien}.'] },
  { mood: 'nervios', when: { gap: 0 }, lines: ['¡{quien} tiene tus mismos puntos! Hoy se separan.', 'Tú y {quien} van iguales. ¡Que hoy se note la diferencia!', 'Vas igual que {quien} en la tabla. ¡A despegarse!'] },
  { mood: 'nervios', when: { above: false, gap: [1, 3] }, lines: ['{quien} te sigue a {puntos}. ¡No le des aire!', '¡Tienes a {quien} detrás, a {puntos}!', 'Ese lugar es tuyo, y {quien} lo quiere: está a {puntos}.', 'Miré la tabla: {quien} viene a {puntos} de ti.'] },
  { mood: 'consejo', when: { above: true, gap: [1, 3] }, lines: ['{quien} te lleva {puntos}. ¡Hoy se puede!', '¡Tienes a {quien} a la vista, a {puntos}!', 'Si alcanzamos a {quien}, que está a {puntos}, salto de la silla.', '{quien} está a {puntos}. ¡Ganarle hoy es quedar más cerca!'] },
  { mood: 'consejo', when: { lastPlace: 1 }, lines: ['{quien} viene de ganar y llega con confianza.', 'Ojo con {quien}, que ganó la fecha pasada.', '{quien} anda feliz: ganó su última mesa.'] },
  { mood: 'libreta', when: { dry: [4, 14] }, lines: ['{quien} no gana hace {n} fechas y va a querer desquitarse.', 'Hace {n} fechas que {quien} no gana. ¡No le regales esta!'] },
  { mood: 'consejo', when: { above: true }, lines: ['Hoy fíjate en {quien}, que va {lugar}.', 'De los dos, {quien} es quien va más arriba: {lugar}.', 'Mi preocupación de hoy es {quien}, que va {lugar}.', '{quien} va {lugar} en la tabla. ¡A bajarle los humos!'] },
  { mood: 'libreta', when: {}, lines: ['De los dos, me preocupa más {quien}.', 'Miré jugar a {quien}.', 'Tengo una página entera sobre {quien}.', 'Yo no perdería de vista a {quien}.', 'Hoy mi dato es sobre {quien}.', 'Hablemos de {quien}.', 'Le tomé apuntes a {quien}.'] },
];

/** Del otro rival, más corto. */
const ALSO = [
  { mood: 'alerta', when: { run: [3, 14] }, lines: ['Y {quien} lleva {n} seguidas, así que ahí tampoco hay descanso.', '¿Y al otro lado? {quien}, con {n} al hilo. ¡Qué mesa nos tocó!'] },
  { mood: 'libreta', when: { past: 'lost' }, lines: ['Y a {quien} le debemos una del tour pasado.'] },
  { mood: 'libreta', when: { past: 'won' }, lines: ['Y a {quien} ya le ganaste en el tour pasado: algo se acordará.'] },
  { mood: 'consejo', when: { lastPlace: 1 }, lines: ['Y {quien} ganó su última mesa, por si te aburrías.', '{quien} también viene de ganar.'] },
  { mood: 'consejo', when: {}, lines: ['¿Y {quien}?', 'Y a {quien} tampoco le quites los ojos.', 'Al otro lado se sienta {quien}.', 'De {quien} también tengo algo.', 'Y ojo con {quien}, que no vino de adorno.', '{quien} va a querer pasar sin que lo notes.', 'Falta {quien}.', 'Página siguiente: {quien}.'] },
];
/** Con qué se despide antes de la partida, si hay algo en juego que contar. Si no, abre la libreta de su abuela. */
const STAKE = [
  { mood: 'decidida', when: { last: true, meLeader: true }, lines: ['La abuela dejó la última página en blanco, {tu}. Vas en la punta. Anda a escribirla.', 'Queda una partida y vas primero. Respira. Yo ya no puedo.'] },
  { mood: 'decidida', when: { last: true, reach: true }, lines: ['Una partida, {tu}. Una. La punta está a tu alcance, y yo te creo capaz.', 'Aquí se decide todo. Si ganas, puedes terminar arriba de los treinta y dos.'] },
  { mood: 'decidida', when: { last: true, podium: true }, lines: ['La última, {tu}. El podio está ahí, y una buena mesa te puede subir.', 'Queda una, y con ella puedes entrar entre los tres primeros.'] },
  { mood: 'decidida', when: { last: true }, lines: ['La última, {tu}. Pase lo que pase, nadie me quita estas quince ciudades contigo.', 'Es la última. Juguémosla como si fuera la primera.'] },
  { mood: 'reves', must: true, when: { inverted: true }, lines: ['¡Y hoy las rondas van al revés! Partes con la escala sucia y terminas con dos tríos.', 'Ah, y un detalle: fecha invertida. Primero lo más difícil, la escala sucia. Después, todo es bajada.', 'Hoy se juega de atrás para adelante: escala sucia primero. Guarda paciencia para el comienzo.'] },
  { mood: 'decidida', must: true, when: { played: [11, 13], meLeader: true }, lines: ['Quedan {quedan} fechas y vas primero. No mires la tabla: mírame a mí. Bueno, mira las cartas.', 'Vas en la punta con {quedan} por jugar. Me tiemblan las manos, y ni siquiera juego.'] },
  { mood: 'decidida', must: true, when: { played: [11, 13], race: true }, lines: ['Quedan {quedan}, y la punta está ahí mismo. Esto ya no es un paseo, {tu}: es una persecución.', 'Con {quedan} por jugar todavía peleas el tour. ¿Te das cuenta de lo lejos que llegaste?'] },
];

/** Cómo jugarle a cada estilo. to: sólo si juega justo antes ('gives': lo que bota te llega a ti) o justo después de la persona ('takes': recibe lo que botas). */
const TIPS = {
  bloquea: [{ to: 'gives', t: 'Si nota que algo te sirve, no te lo bota: muestra poco.' }, { to: 'gives', t: 'Se fija en lo que recoges, así que toma del pozo solo lo justo.' }, 'Bota pensando en quien sigue: no esperes regalos.', 'Mira dos veces cada carta antes de soltarla. ¡Paciencia!', 'Cierra el paso con lo que bota. Confía en el mazo.', 'Juega a no regalar nada, y tú tampoco lo hagas.'],
  arriesga: ['Se guarda ases y figuras: ¡cierra pronto y queda con la mano cargada!', 'Arriesga hasta el final, y un cierre rápido le deja muchos puntos.', 'Suelta las bajas y se queda con las caras. ¡Apúrate y le duele!', 'Va por el cierre cueste lo que cueste: bájate en cuanto puedas.'],
  espera: ['Puede tener la jugada lista y no mostrarla: no te confíes.', 'Espera a que otro abra la mesa. Suelta lo alto antes de bajarte.', 'Si la mesa está muy tranquila, sospecha: se guarda la jugada.', 'Cuando alguien abre, suele aparecer con lo suyo. ¡Que no te pille con ases!'],
  corre: ['Quiere bajarse antes que nadie: suelta pronto tus cartas altas.', 'Va tan rápido que no mira a quién ayuda con lo que bota.', 'Corre por la primera bajada, así que nada de guardar ases.', 'Se apura en cada ronda. ¡Arma lo justo y bájate también!'],
  curiosea: [{ to: 'takes', t: 'Recoge lo que combina aunque no le haga falta: ¡cuida lo que le botas!' }, 'El pozo le tienta: mira qué levanta y sabrás qué junta.', 'Toma cartas de más, y así cuenta lo que arma.', 'Cada carta que recoge es una pista. ¡Yo las anoto todas!', 'Se le nota lo que junta: no sueltes nada parecido.'],
  calcula: ['Arma con calma hasta que alguien se baja. ¡Que seas tú!', 'Apenas alguien se baja, prefiere cuidarse: abre primero.', 'Con la mesa tranquila juega a gusto. Baja pronto y le cambias el plan.', 'Si hay alguien abajo, suelta lo que pesa. Aprovecha y cierra.'],
  aligera: [{ to: 'gives', t: 'Suelta figuras y ases desde el principio, ¡y te llegan a ti!' }, 'Bota lo caro primero y pierde poco: hay que ganarle rondas.', 'Anda con la mano liviana. ¡Que la pesada no sea la tuya!', 'Desde el comienzo suelta lo alto, así que los puntos se ganan cerrando.', 'Casi nunca paga caro. Gana rondas, que eso sí suma.'],
  disimula: ['Casi no toca el pozo: si recoge algo, está cerca de bajarse.', 'No da pistas hasta que se baja. Tú, a lo tuyo.', 'Esconde lo que arma. ¡Cuando levante algo del pozo, apúrate!', 'No muestra nada, ¡ni a mí me dejó mirar! Fíjate en lo que bota.'],
  remata: ['Después de bajarse guarda cartas y las suelta de golpe. ¡No te relajes!', 'Si ya se bajó y no agrega nada, prepara el cierre.', 'Cierra de una sola vez: cuando se baje, suelta lo alto.', 'Parece que se durmió con las cartas en la mano, y de pronto cierra.'],
  improvisa: ['Cambia de plan en cada ronda: obsérvalo todo de nuevo.', 'Lo que hizo en una ronda no sirve para la siguiente.', 'Nunca juega dos rondas igual. ¡Tú sigue tu plan!', 'No le busques costumbres: cada ronda es otra historia.'],
};

/** Después de una fecha: cómo le fue a la persona… */
const RESULT = {
  1: ['¡Bien, {tu}! ¡Tres puntos!', '¡Eso es, {tu}! ¡Mesa ganada!', '¡Ganaste! ¡Grité hasta quedar sin voz!', '¡Tres puntos al bolsillo!', '¡Qué manera de jugar!', '¡La mesa es tuya, {tu}!', '¡Primer lugar! ¡Lo sabía!', '¡Mesa para ti! ¡Salté de la silla!', '¡Se nota el trabajo, {tu}!', '¡Ganaste! Me duelen las manos de aplaudir.', '¡Qué partida, {tu}!', '¡Tres puntos bien ganados!', '¡Vamos, {tu}! ¡Así se hace!', '¡Lo hiciste increíble!', '¡Y ganaste! ¿Viste sus caras?'],
  2: ['¡Un punto, y ese punto vale!', 'Segundo lugar, {tu}. ¡Todo suma!', 'Sumaste uno. ¡Bien peleado!', '¡Estuviste ahí, {tu}! Un punto.', 'Segundo, {tu}. ¡Un punto más!', 'Un punto a la libreta.', 'No ganaste, pero sumaste. ¡Bien!', '¡Rescataste un punto, {tu}!', 'Segundo lugar. ¡Sé que hay más!', 'Un punto, y bien luchado.', 'Hoy fue uno. ¡La próxima, tres!', 'Sumar también es jugar bien, {tu}.'],
  3: ['Hoy no se dio, {tu}. ¡Arriba!', 'Sin puntos hoy, pero yo sigo aquí.', 'Costó. ¡La próxima es otra historia!', 'No fue tu mesa, {tu}. Ya viene la buena.', 'Hoy no sumamos. ¡A levantarse!', 'Las cartas no ayudaron nada.', 'Esta dolió, {tu}. Vamos por la otra.', 'Un mal día lo tiene cualquiera.', 'Hoy no. ¡La próxima, sí!', 'Respira, {tu}. Sigo creyendo en ti.', 'Tercer lugar. ¡De esta se sale jugando!', 'Mala fecha. ¿Un abrazo y seguimos?'],
};
/** La última fecha: el resto lo cuenta en el final del tour. */
const LAST = {
  1: ['¡Y cierras ganando, {tu}! Ven, veamos cómo terminó el tour.', '¡La última mesa es tuya! Ven, veamos cómo terminó el tour.'],
  2: ['Cierras con un segundo lugar. Ven, veamos cómo terminó el tour.', '¡Un punto más en la última, {tu}! ¿Vemos cómo terminó el tour?'],
  3: ['La última no se dio, {tu}. Ven, veamos cómo terminó el tour.', 'Se jugó todo. ¿Vemos cómo terminó el tour?'],
};
/** …y qué pasó en la tabla. calm: no son nervios. */
const TABLE = [
  { calm: true, when: { played: 1 }, lines: ['Todavía nadie se escapa: esto recién empieza.', 'La tabla recién se arma. ¡Quedan catorce!'] },
  { must: true, when: { left: 1, place: 1, ahead: [0, 3] }, lines: ['¡Queda una sola y vas primero! Pero {detras} todavía te puede alcanzar.', '¡Una más, {tu}! Vas primero, y {detras} no se ha rendido.'] },
  { calm: true, must: true, when: { left: 1, place: 1 }, lines: ['Queda una fecha y ya nadie te alcanza. ¡El tour es tuyo!'] },
  { must: true, when: { left: 1, alive: true }, lines: ['¡Queda una sola fecha y la punta está a {falta}!', 'Una fecha más, y {lider} está a {falta}. ¡Se puede!', '¡Tienes los puntos de {lider} y queda una sola! ¡A ganarla!'] },
  { must: true, calm: true, when: { left: 1, podium: true }, lines: ['Queda una sola, y el podio está a tu alcance.', '¡Una más y puedes terminar entre los tres primeros!'] },
  { must: true, calm: true, when: { left: 1 }, lines: ['Queda una sola. ¡Cerremos el tour con todo!', 'Vas {lugar} y queda una fecha. ¡A disfrutarla ganando!'] },
  { must: true, calm: true, when: { place: 1, was: [2, 33], ahead: 0 }, lines: ['¡Quedas primero, con los mismos puntos que {detras}!'] },
  { must: true, calm: true, when: { place: 1, was: [2, 33] }, lines: ['¡Quedas primero! {detras} está a {ventaja}.', '¡Llegaste a la punta! Te sigue {detras}, a {ventaja}.', '¡La punta es tuya! {detras} viene a {ventaja}.'] },
  { when: { place: 1, ahead: 0 }, lines: ['Sigues primero, pero {detras} ya te igualó en puntos.', '¡{detras} tiene tus mismos puntos! Qué nervios.'] },
  { when: { place: 1, ahead: [1, 3] }, lines: ['Sigues primero, y {detras} te respira en la nuca, a {ventaja}.', 'La punta es tuya por {ventaja}, y {detras} no afloja.', 'Vas primero, pero {detras} quiere tu lugar: está a {ventaja}.', 'Primer lugar, con {detras} pisándote los talones a {ventaja}.'] },
  { calm: true, when: { place: 1 }, lines: ['Sigues primero, y {detras} quedó a {ventaja}.', '¡Te estás escapando! {detras} está a {ventaja}.', 'La punta es tuya, con {ventaja} sobre {detras}.', '¡Nadie te sigue el ritmo! {detras} está a {ventaja}.'] },
  { must: true, when: { was: 1, gap: 0 }, lines: ['{lider} te alcanzó, y va primero solo por desempate.'] },
  { must: true, when: { was: 1 }, lines: ['{lider} te quitó la punta por {falta}. ¡Vamos a recuperarla!', 'La punta ahora es de {lider}, a {falta}. ¡Que no se acostumbre!'] },
  { must: true, calm: true, when: { fell: true, alive: true, gap: [1, 4], place: [2, 12] }, lines: ['¿Y sabes qué? {caido} no ganó: la punta te queda a {falta}.', '{caido} dejó puntos en el camino. ¡Estás a {falta} del primer lugar!', '¡{caido} tropezó! La punta está a {falta}.', 'Además, {caido} no pudo ganar: estás a {falta} de la punta.'] },
  { when: { gap: 0, tie: true }, lines: ['{lider} también ganó: ¡siguen iguales arriba!', 'Ni {lider} ni tú aflojan: siguen con los mismos puntos.', '¡{lider} tampoco falla! Siguen iguales, y solo los separa el desempate.', 'Tú ganas, {lider} gana… ¡este tour me va a matar!', '{lider} volvió a ganar. ¡Alguien tiene que caer, y no vas a ser tú!'] },
  { when: { gap: 0 }, lines: ['Tienes los mismos puntos que {lider}, que va primero por desempate.', '¡Igualas a {lider} arriba! Solo te gana el desempate.'] },
  { calm: true, when: { up: [3, 32] }, lines: ['¡Subiste {n} lugares! Vas {lugar}.', '¡{n} lugares más arriba! Ya vas {lugar}.', 'Mira la tabla: ¡{n} lugares de una vez! Vas {lugar}.'] },
  { calm: true, when: { up: [-32, -3] }, lines: ['Bajaste {n} lugares, pero {delante} está a {arriba}.', 'Quedas {lugar}, con {delante} a {arriba}. ¡Se puede volver!', 'Bajaste {n} lugares y vas {lugar}. ¡Hay que volver!'] },
  { when: { close: 0 }, lines: ['Vas {lugar}, y {detras} te respira en la nuca con tus mismos puntos.', '{detras} ya te igualó en puntos. ¡No aflojes!'] },
  { when: { close: 1 }, lines: ['Vas {lugar}, y {detras} te respira en la nuca, a {ventaja}.', '¡{detras} viene pisándote los talones, a {ventaja}!', 'Vas {lugar}. No mires atrás: {detras} está a {ventaja}.'] },
  { calm: true, when: { gap: [1, 6], alive: true }, lines: ['Vas {lugar}, a {falta} de {lider}, que va primero.', '¡La punta es de {lider} y está a {falta}!', '{lider} va primero y te lleva {falta}. ¡Lo alcanzable es lindo!', 'Estás a {falta} de {lider}. ¡Hay que apretar!'] },
  { calm: true, when: {}, lines: ['Vas {lugar}, con los mismos puntos que {delante}.', '{delante} tiene tus mismos puntos: ¡a despegarse!', 'Vas {lugar}, y {delante} está a {arriba}.', '{delante}, a {arriba}, es a quien hay que pasar.', 'Vas {lugar}. ¿El próximo objetivo? {delante}, a {arriba}.', 'De a poco: {delante} está a {arriba}.'] },
];

/** Del rival de quien había avisado, según quién salió mejor. */
const WARNED = {
  won: [['gana', '¿Te acuerdas de que te avisé de {quien}? Pues le ganaste. Lo subrayé dos veces.'], ['pulgar', 'Y a {quien}, que me tenía con susto, lo dejaste atrás.'], ['libreta', '{quien} me quitaba el sueño. Hoy duermo.'], ['gana', 'Con {quien} hiciste justo lo que había que hacer.'], ['pulgar', '{quien} quedó debajo de ti. Ya puedo soltar la libreta.']],
  lost: [['libreta', '{quien} era el peligro, y lo fue. Queda anotado para la próxima.'], ['animo', 'Con {quien} no se pudo. Le tomé más apuntes.'], ['nervios', 'Ya me lo temía: {quien} salió mejor. Otro día será.'], ['libreta', '{quien} jugó muy bien. Me cuesta decirlo, pero lo digo.']],
};
/** Camino a la ciudad que viene. {medio}: avión, barco o tren. */
const LEAVE = [['hola', 'Próxima parada: {siguiente}.'], ['hola', 'Haz la maleta, que nos vamos a {siguiente}.'], ['pulgar', 'Nos espera {siguiente}. Yo llevo la libreta, tú las ganas.'], ['hola', 'Adiós, {ciudad}. Allá vamos, {siguiente}.'], ['hola', 'De {ciudad} a {siguiente}. Escalas, las que bajes tú.'], ['pulgar', 'El {medio} a {siguiente} no espera. ¡Vamos!'], ['hola', 'Ya averigüé qué se come en {siguiente}. Prioridades.'], ['libreta', 'Doy vuelta la página: {siguiente}.']];

const GOODBYE = [
  { mood: 'campeon', when: { place: 1 }, lines: ['¡Lo lograste, {tu}! ¡El tour es tuyo! Estoy llorando, no me mires.', '¡Ganaste el tour! ¡Treinta y dos rivales, y nadie delante de ti!', '¡La copa es nuestra, {tu}! Bueno, tuya. ¡Pero yo grité más!'] },
  { mood: 'gana', when: { place: [2, 3] }, lines: ['¡Entre los tres primeros, {tu}! {lider} ganó, pero qué tour jugaste.', '¡Podio! Terminas {lugar}, y yo aplaudo de pie. El próximo, la copa.'] },
  { mood: 'pulgar', when: { place: [4, 11] }, lines: ['¡Buen tour, {tu}! {lugar} entre 33. El próximo, vamos por el podio.', 'Terminas {lugar} de 33. ¡Ya les conoces el juego! ¿Vamos por otro?'] },
  { mood: 'animo', when: {}, lines: ['Terminas {lugar}, {tu}, y llegaste hasta el final. Yo voy contigo al próximo.', 'Fue un tour duro, pero no te rendiste nunca. ¿Vamos por otro?'] },
];

/** Un recuerdo del camino y la última página, que es donde termina la historia de la libreta. */
const MEMORY = [
  { mood: 'libreta', when: { wins: [2, 15] }, lines: ['Ganaste {n} fechas. La primera fue en {primera}, y desde ahí no me volví a sentar.', '{n} fechas ganadas, y la de {primera} fue la primera. Esa página la tengo doblada.'] },
  { mood: 'libreta', when: { wins: 1 }, lines: ['Ganaste en {primera}. Esa noche no se me olvida más.'] },
  { mood: 'animo', when: {}, lines: ['No ganaste ninguna fecha, y aun así te sentaste en las quince mesas. Eso no lo hace cualquiera.'] },
];
const LAST_PAGE = [['libreta', '¿Sabes por qué la última página de mi abuela está en blanco? Me la dejó a mí. Hoy la escribí, y dice «{tu}».'], ['libreta', '¿Te acuerdas de la última página en blanco? Ya no. Escribí: «Quince ciudades, y valió la pena cada una».'], ['libreta', 'Llené la última página de la libreta. Mañana compro otra, igualita. ¿Me acompañas?']];

const pts = (n) => (n > 0 ? `${n} ${n === 1 ? 'punto' : 'puntos'}` : null);
const known = (name) => (name.trim() && name.trim().toLowerCase() !== 'tú' ? name.trim() : null);
/** Una frase con un nombre o un número que no viene al caso no se puede decir. Las que hablan de ir iguales sólo sirven si es así. */
const sayable = (t, names) => [...t.matchAll(/\{(\w+)\}/g)].every((m) => names[m[1]]) && (names.igual || !/mismos puntos que \{delante\}|^\{delante\} tiene tus/.test(t)) && (names.empate || !/los puntos de \{lider\}/.test(t));

/** Lo que va diciendo en un tour: no repite una frase mientras le queden otras. */
class Voice {
  used = []; last = null;
  /** first: entre las que quedan, prefiere éstas. */
  pick(lines, names, rng, first = () => false) {
    const can = lines.filter((t) => sayable(t, names)), fresh = can.filter((t) => !this.used.includes(t));
    const pool = fresh.length ? (fresh.some(first) ? fresh.filter(first) : fresh) : [...can].sort((a, b) => this.used.lastIndexOf(a) - this.used.lastIndexOf(b)).slice(0, 1), line = pool[Math.floor(rng() * pool.length)];
    this.used.push(line);
    return line.replace(/\{(\w+)\}/g, (_, k) => names[k]).replace(/^[¡¿\s]*\p{L}/u, (c) => c.toUpperCase());
  }
  /** Lo mismo con pares [expresión, frase]. */
  say(pairs, names, rng) { const text = this.pick(pairs.map((x) => x[1]), names, rng, (t) => t.includes('{tu}')); return { text, mood: pairs.find((x) => x[1] === this.used.at(-1))[0] }; }
  /** La primera escena que calce y tenga algo nuevo que decir, y no sea lo mismo que la vez anterior. */
  scene(list, f, names, rng) {
    const can = (x) => x.lines.filter((t) => sayable(t, names)), able = list.filter((x) => fitsAll(x.when, f) && can(x).length), fresh = able.filter((x) => can(x).some((t) => !this.used.includes(t)));
    const x = fresh.find((y) => y.must || y !== this.last) ?? fresh[0] ?? able[0];
    this.last = x;
    return { ...x, text: this.pick(x.lines, names, rng) };
  }
}

/** Los dos de una fecha, con sus hechos: antes quien más preocupa, que es quien va primero, quien viene en racha o, si no, quien va más arriba. */
function toWatch(l, date) {
  const two = rivalsOf(l, date).map((id) => ({ id, ...facts(l, id, date) })), weight = (f) => (f.leader ? 200 : 0) + (f.run >= 3 ? 100 : 0) - f.place;
  return date === 0 || weight(two[0]) === weight(two[1]) ? (createRng(mark(l) + date)() < .5 ? two : two.reverse()) : two.sort((a, b) => weight(b) - weight(a));
}
/** Todavía puede terminar entre los tres primeros, a falta de `left` fechas. */
const nearPodium = (table, points, left) => table[2].points - points <= 3 * left;

/**
 * Lo que dice antes de una fecha, de cuatro a cinco líneas: la llegada, la ciudad, los dos rivales y lo que está en juego.
 * nameOf(id) y playsOf(id): nombre y estilo de cada rival. Va recorriendo las fechas anteriores para no repetirse.
 */
export function brief(l, { name, nameOf, playsOf }, date = dateOf(l)) {
  const voice = new Voice(), tu = known(name), form = standings(l).find((r) => r.id === ME).form;
  let out = null;
  for (let d = 0; d <= date; d++) {
    const rng = createRng(mark(l) * 3 + d * 7919), two = toWatch(l, d), table = standings(l, d), city = CITIES[d];
    const here = { tu, ciudad: city.name, antes: CITIES[d - 1]?.name, medio: CITIES[d - 1]?.by, quedan: WORDS[DATES - d] };
    const about = (f, scenes) => {
      const seen = { ...f, past: l.before?.[f.id] }, names = { ...here, quien: nameOf(f.id), n: WORDS[f.run >= 3 ? f.run : f.dry], lugar: `${f.place}º`, puntos: pts(f.gap) };
      const to = rivalsOf(l, d)[1] === f.id ? 'gives' : 'takes', tips = TIPS[playsOf(f.id)].filter((x) => !x.to || x.to === to).map((x) => x.t ?? x), { text, mood } = voice.scene(scenes, seen, names, rng);
      return { text: `${text} ${voice.pick(tips, names, rng)}`, mood, about: f.id };
    };
    const [f] = two, all = { again: Object.keys(l.before ?? {}).length > 0, played: d, last: f.last, inverted: f.inverted, meLeader: f.meLeader, reach: !f.meLeader && table[0].points - f.mePoints <= 2, podium: nearPodium(table, f.mePoints, 1), race: !f.meLeader && table[0].points - f.mePoints <= 4 };
    const stake = STAKE.some((x) => fitsAll(x.when, all));
    out = [
      d ? voice.say(ARRIVE[form[d - 1]], here, rng) : voice.scene(FIRST, all, here, rng),
      city.sight && voice.say(city.sight, here, rng),
      about(two[0], WATCH), about(two[1], ALSO),
      stake ? voice.scene(STAKE, all, here, rng) : city.page && voice.say(city.page, here, rng),
    ].filter(Boolean).map(({ text, mood, about: id = null }) => ({ text, mood, about: id }));
  }
  return out;
}

/** Lo que pasó en la tabla con una fecha ya jugada, visto por la persona. */
export function changes(l, played) {
  const table = standings(l, played), at = table.findIndex((r) => r.id === ME), mine = table[at], before = played > 1 ? standings(l, played - 1) : null, left = DATES - played;
  const above = table[at - 1], below = table[at + 1], first = table[0], was = before?.find((r) => r.id === ME).place ?? null, top = before?.[0];
  return {
    played, left, alive: first.points - mine.points <= 3 * left, podium: nearPodium(table, mine.points, left), place: mine.place, was, up: was ? was - mine.place : 0,
    gap: first.points - mine.points, ahead: mine.points - below?.points, close: mine.points - below?.points,
    tie: mine.form.at(-1) === 1 && first.id !== ME && first.form.at(-1) === 1,
    fell: !!top && top.id !== ME && table.find((r) => r.id === top.id).form.at(-1) > 1, mine, above, below, first, top,
  };
}

const AFTER = { 1: 'gana', 2: 'pulgar', 3: 'animo' };
/** Lo que dice al terminar una fecha, la última jugada si no se dice otra: cómo salió, qué pasó con el rival de quien avisó y cómo queda la tabla. */
export function review(l, { name, nameOf }, played = dateOf(l)) {
  const voice = new Voice(), tu = known(name);
  let out = null;
  for (let n = 1; n <= played; n++) {
    const rng = createRng(mark(l) * 5 + n * 6151), f = changes(l, n), id = (r) => (r && r.id !== ME ? nameOf(r.id) : null), place = f.mine.form.at(-1), feared = toWatch(l, n - 1)[0].id;
    const names = {
      tu, lider: id(f.first), detras: id(f.below), ventaja: pts(f.ahead), falta: pts(f.gap), delante: id(f.above), arriba: f.above && pts(f.above.points - f.mine.points), caido: id(f.top), lugar: `${f.place}º`,
      n: String(Math.abs(f.up)), igual: f.above?.points === f.mine.points, empate: f.gap === 0, quien: nameOf(feared),
    };
    if (n === DATES) { out = [{ text: voice.pick(LAST[place], names, rng), mood: AFTER[place], about: null }]; break; }
    const how = voice.pick(RESULT[place], names, rng), theirs = tablesOf(l, n - 1)[0].find((x) => x.id === feared).place, warned = voice.say(WARNED[place < theirs ? 'won' : 'lost'], names, rng), what = voice.scene(TABLE, f, names, rng);
    // La cara de la tabla: ir primero, los nervios de una apretada o, si no, la libreta.
    out = [{ text: how, mood: AFTER[place], about: null }, { ...warned, about: feared }, { text: what.text, mood: f.place === 1 ? 'punta' : what.calm ? 'libreta' : 'nervios', about: null }];
  }
  return out;
}

/** Lo que dice camino a la ciudad que viene. */
export function onTheWay(l, { name }, date = dateOf(l)) {
  const voice = new Voice();
  let out = null;
  for (let d = 1; d <= date; d++) out = voice.say(LEAVE, { tu: known(name), ciudad: CITIES[d - 1].name, siguiente: CITIES[d].name, medio: CITIES[d - 1].by }, createRng(mark(l) * 11 + d * 4447));
  return out;
}

/** Con qué cierra el tour: cómo terminó, un recuerdo y la última página de la libreta. */
export function goodbye(l, { name, nameOf }) {
  const f = changes(l, DATES), voice = new Voice(), rng = createRng(mark(l) * 7), first = f.mine.form.indexOf(1), wins = f.mine.wins;
  const names = { tu: known(name), lider: f.first.id === ME ? null : nameOf(f.first.id), lugar: `${f.place}º`, n: String(wins), primera: CITIES[first]?.name };
  return [voice.scene(GOODBYE, f, names, rng), voice.scene(MEMORY, { wins }, names, rng), voice.say(LAST_PAGE, names, rng)].map(({ text, mood }) => ({ text, mood, about: null }));
}

/** Cómo le fue a la persona con cada rival en un tour: 'won' si quedó antes que él en su mesa, 'lost' si quedó después. */
export const meetings = (l) => Object.fromEntries(Array.from({ length: dateOf(l) }, (_, d) => tablesOf(l, d)[0]).flatMap((t) => {
  const me = t.find((x) => x.id === ME);
  return t.filter((x) => x.id !== ME && x.place !== me.place).map((x) => [x.id, me.place < x.place ? 'won' : 'lost']);
}));
/** Todo lo que puede decir, para las pruebas. */
export const COACH_LINES = { FIRST, ARRIVE, WATCH, ALSO, STAKE, TIPS, RESULT, WARNED, LAST, TABLE, LEAVE, GOODBYE, MEMORY, LAST_PAGE };

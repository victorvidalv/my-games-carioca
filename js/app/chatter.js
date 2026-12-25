// Lo que dicen los rivales, en dos pasos:
//   occasions(): mira qué pasó en la mesa y dice qué caso es, quién puede hablar y de quién.
//   Chatter:     decide si toca hablar y elige una frase de ese caso que no se haya usado, ni en partidas anteriores.
// Sólo usan lo que todos ven. {tu} es el nombre de la persona (si no puso nombre, esas frases
// no salen), {quien} el del otro rival aludido, {dos} dos rivales vencidos y {pts} los puntos de la última partida. Las frases no deben suponer género.
import { readGame, cleanHistory } from './history.js';
import { byDuel, ranking, scoringOf } from '../engine/scoring.js';
import { getCharacter } from './characters.js';
import { SKIN_LINES } from './skin-lines.js';

export const MAX_LENGTH = 36;

// Como en una mesa de verdad: casi todo el rato se juega callado y se habla cuando pasa algo.
// chance: probabilidad de hablar · gap: ms de silencio desde la última frase · once: grupo que sale una vez por ronda ('game:…' = por partida).
// Abrir la mesa, un joker o la última carta casi siempre se comentan; sacar o pensar, casi nunca.
const talk = (chance, gap = 0, once = null) => ({ chance, gap, once });
export const CASES = {
  startFirst: { ...talk(.9), lines: ['Suerte a todos', 'Hola, {tu}. ¿Jugamos?', 'Partimos con calma', 'Buenas cartas para todos', 'Suerte, {tu}', 'A ver qué me tocó…', 'Que gane quien mejor juegue', 'Mesa lista, cartas listas', 'Un gusto verte, {tu}', '¿Empezamos?', 'Hoy vine con ganas', 'Muchas rondas por delante', 'Dejen las penas en la puerta', '¿Agua, café, revancha?', 'Hoy el mazo me debe una', 'Prometo portarme bien', '¿Quién quiere perder primero?', 'Vengo de buen humor, aprovecha', 'Ya calenté las manos', 'Que las cartas nos quieran'] },
  startDuel: { ...talk(.9), lines: ['Solo uno sigue en el torneo', 'Uno de los dos se va hoy', 'Vengo a pasar de ronda', 'Tú o yo, {tu}', 'De a dos se juega distinto', 'No vine a irme temprano', 'Aquí se queda uno, {tu}', 'Dos rondas y sigo', 'De este duelo sale uno', 'Solo tú, yo y el mazo', 'Sin nadie más a quien culpar', 'Que sea un duelo parejo', 'Un rival, una mesa, {tu}', 'Hoy no presto el paso'] },
  startNext: { ...talk(.3), lines: ['Vamos con otra', 'Ronda nueva, suerte nueva', 'A ver qué me tocó…', 'Esta ronda es mía', 'Aquí vamos de nuevo', 'Barajen bien, ¿ya?', 'Borrón y cuenta nueva', 'Cartas nuevas, vida nueva', 'Sigamos, sigamos', 'A ver qué trae esta mano', 'Ahora sí viene la mía', 'Otra vuelta más', '¿Quién baraja mejor que esto?', 'Otra más, que voy entrando', 'Olvidemos la anterior', 'A ver si ahora se dejan ganar', 'Mesa limpia, mente limpia', 'Esta la siento buena', 'Vuelvo a creer en mi suerte'] },
  // Al empezar una ronda, a veces se comenta lo que toca juntar. Los dos tríos y la escala real no están: son siempre la primera y la última, que tienen lo suyo.
  round1t1e: { ...talk(.3), lines: ['Un trío y una escala: de todo', 'Hoy se junta y se ordena', 'Mitad trío, mitad escala'] },
  round2e: { ...talk(.3), lines: ['Dos escalas, a ordenar pintas', 'Que nadie me corte la escala', 'Dos escalas piden paciencia'] },
  round3t: { ...talk(.3), lines: ['Tres tríos, a coleccionar', 'Tres de tres, y tres veces', 'Los tríos me caen bien'] },
  round2t1e: { ...talk(.3), lines: ['Dos tríos y una escala, uf', 'Aquí hay que juntar de todo', 'Esta ronda pide orden'] },
  round1t2e: { ...talk(.3), lines: ['Dos escalas y un trío, calma', 'Un trío no basta esta vez', 'Esta pide ojo y paciencia'] },
  round3e: { ...talk(.3), lines: ['Tres escalas, esto va largo', 'Tres escalas: respiren hondo', 'Traigan café: tres escalas'] },
  round4t: { ...talk(.3), lines: ['Cuatro tríos, nada menos', 'Con cuatro tríos nadie sobra', 'Cuatro tríos y ni una más'] },
  roundsucia: { ...talk(.3), lines: ['Del as al rey, sin perderse', 'La sucia acepta toda pinta', 'Trece en fila, qué paciencia'] },
  startLast: { ...talk(1), lines: ['Última ronda, todo o nada', 'Aquí se define todo', 'La última, {tu}', 'Llegó la hora de la verdad', 'Una más y se acaba', 'Ahora no se perdona nada', 'Lo mejor queda para el final', 'La que vale, {tu}', 'Último esfuerzo', 'Última, y que duela lo justo', 'Se acabaron los ensayos', 'Guardé suerte para esta', 'Aquí nadie se levanta todavía', 'Todo lo anterior era práctica', 'La última siempre se recuerda'] },
  youWonRound: { ...talk(.6), lines: ['La anterior fue tuya, {tu}', 'Buen cierre el tuyo', 'Ahora quiero la revancha', 'No te confíes, ¿eh?', 'Cerraste muy bien, {tu}', 'Esa ronda te salió redonda', '¿Otra vez vas a cerrar?', 'Todavía me duele la anterior'] },
  youLead: { ...talk(.6), lines: ['Vas ganando… por ahora', '{tu} va arriba, ojo', 'Hay que frenar a {tu}', 'Disfruta la ventaja', 'Qué cómoda ventaja, {tu}', 'Alguien tiene que alcanzarte', '{tu}, te estamos mirando', 'Vas muy bien, no lo niego', 'Esa ventaja no es eterna', 'Qué bien se te da esto, {tu}', 'Desde abajo te vemos la suela', 'Alguien pídale la receta'] },
  meLead: { ...talk(.6), lines: ['Voy ganando, qué lindo', 'Síganme si pueden', 'Hoy ando con suerte', '¿Me alcanzas, {tu}?', 'La tabla me sonríe', 'Voy arriba, sin apuro', 'Miren la tabla, miren', 'Arriba se ve todo mejor', 'No me quiten el puesto', 'La punta me acomoda', 'Todo va según lo soñado', 'Que nadie mueva la tabla'] },
  theyLead: { ...talk(.6), lines: ['Hay que frenar a {quien}', '{quien} va ganando, ojo', '¿Nadie detiene a {quien}?', 'Todos contra {quien}', '{quien} se nos arranca', 'A {quien} le salen todas', 'Hay que alcanzar a {quien}', '{quien} va muy bien, qué rabia', 'Cuidado, {quien} va arriba', 'No suelten a {quien}', '¿Qué desayunó {quien}?', '{quien} no afloja', 'Algo hay que hacer con {quien}'] },
  youStreak: { ...talk(.7), lines: ['Estás en racha, {tu}', 'Ya cerraste dos seguidas', 'Alguien corte esa racha', 'No te vamos a dejar otra', '¿Otra más? No, gracias', '¿Dos seguidas? Qué abuso', 'Déjanos algo, {tu}', 'La próxima la corto yo', 'Vas embalando, {tu}', 'Suerte no es: van dos'] },
  youHardRound: { ...talk(.45), lines: ['Ronda dura la tuya, {tu}', 'Te pillaron con la mano llena', 'Eso dolió, ¿no?', 'Ahora te recuperas', 'Esos puntos pesan, {tu}'] },
  meWonRound: { ...talk(.4), lines: ['La anterior la cerré yo', 'Voy por otra igual', 'Esa ronda me gustó', '¿Vieron cómo cerré?', 'Cerré una, quiero otra'] },

  // Recuerdos y desafíos: salen de partidas que de verdad se jugaron (history.js). past = quien habla estuvo ahí; heard = se lo contaron.
  pastBeatMe: { ...talk(.85), lines: ['La última vez me ganaste, {tu}', 'Vengo por la revancha', 'No se me olvida la otra partida', 'Me debes una revancha', 'Esta vez no te la llevas', 'Practiqué desde la otra vez', 'Me ganaste, pero hoy es hoy', 'La otra fue tuya, esta es mía', 'Hoy te devuelvo la mano, {tu}'] },
  pastIWon: { ...talk(.85), lines: ['La última vez gané yo', '¿Vienes por la revancha, {tu}?', 'Defiendo mi título', 'La otra fue mía, ¿te acuerdas?', 'A ver si hoy me ganas', 'Te espero arriba, {tu}', 'Todavía celebro la anterior', 'Hoy tienes otra oportunidad'] },
  pastClose: { ...talk(.85), lines: ['La otra vez te faltó poquito', 'Casi ganas la anterior', 'Hoy vas por el primero, ¿no?', 'Te quedaste a un paso', 'Cerca la otra vez, {tu}', 'Segundo lugar no está mal'] },
  pastLow: { ...talk(.7), lines: ['La otra vez fue dura, ¿no?', 'Hoy te va mejor, ya verás', 'Partida nueva, todo de cero', 'Arriba ese ánimo, {tu}', 'La anterior ya pasó', 'Una mala partida la tiene quien sea'] },
  pastStreak: { ...talk(.85), lines: ['Vienes ganando seguido, {tu}', 'Esa racha se corta hoy', 'Nadie gana para siempre', 'Qué racha traes', 'Hoy te bajamos del trono', 'Tu racha me quita el sueño'] },
  pastDrought: { ...talk(.7), lines: ['Hoy puede ser tu día, {tu}', 'La suerte cambia, ya verás', 'Alguna vez tiene que tocarte', 'Hoy te veo con mejor cara', 'No aflojes, {tu}', 'Tres no fueron… ¿y esta?'] },
  heardWin: { ...talk(.85), lines: ['Supe que le ganaste a {quien}', '{quien} me contó que ganaste', '{quien} todavía habla de ti', 'Dicen que venciste a {quien}', 'Vienes de ganar, me contaron', 'Yo no soy {quien}, cuidado', 'Le ganaste a {dos}, ¿no?', 'Supe lo de {dos}: ganaste', 'Me advirtieron de ti, {tu}'] },
  heardLoss: { ...talk(.85), lines: ['Supe que {quien} te ganó', '{quien} anda celebrando', '{quien} me contó todo', '¿Así que {quien} te ganó?', 'A ver si conmigo te va mejor', 'Dicen que {quien} jugó muy bien', '{quien} presume la otra partida'] },
  pastRevenge: { ...talk(1), lines: ['No me ganas dos veces, {tu}', 'Que no se repita lo de antes', 'Aquí me cobro la otra partida', 'La otra vez reíste tú', 'Esta vez cierro yo'] },
  pastDefend: { ...talk(1), lines: ['Esto ya lo gané una vez', '¿Se repite la historia?', 'La última vez reí yo', 'Sé cómo termina esto, {tu}', 'El título se queda conmigo'] },
  pastPoints: { ...talk(1, 0, 'game:points'), lines: ['Sacaste {pts} puntos la otra vez', 'La partida pasada hiciste {pts}', '¿Bajas de {pts} puntos hoy?', 'Me acuerdo: {pts} puntos, {tu}', 'A ver si mejoras tus {pts}'] },
  heardPoints: { ...talk(1, 0, 'game:points'), lines: ['Supe que sacaste {pts} puntos', 'Me contaron de tus {pts} puntos', '¿{pts} puntos la otra vez?', 'Dicen que hiciste {pts}, {tu}', 'Supe lo de tus {pts} puntos'] },

  // La hora y el día del aparato. Como mucho una vez por partida.
  timeMorning: { ...talk(1, 0, 'game:clock'), lines: ['Qué mañana más linda', 'Buenos días, {tu}', 'Qué linda mañana para jugar', 'Un café y partimos', 'Mañana tranquila, buen juego', 'Cartas con el desayuno'] },
  timeAfternoon: { ...talk(1, 0, 'game:clock'), lines: ['Buenas tardes, {tu}', 'Qué buena tarde para jugar', 'Una tarde de cartas, qué gusto', 'La tarde se presta para esto', 'Tarde tranquila, buen juego'] },
  timeNight: { ...talk(1, 0, 'game:clock'), lines: ['Qué noche tan calmada', 'Buenas noches, {tu}', 'Noche de cartas, lo mejor', 'La noche es joven', 'Una partida antes de dormir', 'Qué rica noche para jugar'] },
  timeLate: { ...talk(1, 0, 'game:clock'), lines: ['¿Todavía en pie, {tu}?', 'A esta hora salen las mejores', 'Es tarde… una y a dormir', 'La madrugada tiene lo suyo', 'Bajito, que la gente duerme'] },
  dayMonday: { ...talk(1, 0, 'game:clock'), lines: ['Lunes de cartas, buen comienzo', 'Un lunes así se pasa mejor', 'Nada mejor para un lunes'] },
  dayTuesday: { ...talk(1, 0, 'game:clock'), lines: ['Martes de carioca, me gusta', 'Martes: ni te cases, pero juega', 'Un martes distinto'] },
  dayWednesday: { ...talk(1, 0, 'game:clock'), lines: ['Mitad de semana, buena pausa', 'Miércoles de cartas, qué bien', 'Ya es miércoles, a jugar'] },
  dayThursday: { ...talk(1, 0, 'game:clock'), lines: ['Jueves, ya casi es viernes', 'Un jueves bien aprovechado', 'Jueves de carioca, qué rico'] },
  dayFriday: { ...talk(1, 0, 'game:clock'), lines: ['Por fin viernes', 'Viernes de cartas, lo mejor', 'Se siente el viernes'] },
  daySaturday: { ...talk(1, 0, 'game:clock'), lines: ['Sábado y sin apuro', 'Un sábado como corresponde', 'Sábado de carioca, buen plan'] },
  daySunday: { ...talk(1, 0, 'game:clock'), lines: ['Disfrutando el domingo', 'Domingo de cartas, qué rico', 'Un domingo bien tranquilo', 'Así da gusto el domingo'] },

  think: { ...talk(.03, 45000, 'idle'), lines: ['Mmm…', 'A ver, a ver…', 'Déjenme pensar…', '¿Mazo o pozo?', 'Veamos…', 'Hay que pensarlo bien', 'Un segundo…', 'Con calma…', 'Qué hago, qué hago…', 'Esto está difícil…', 'No me apuren…', 'Tengo dos ideas…', 'Si boto esta… no', 'Paso a paso…', 'A ver qué me conviene…', 'Mmm, me la juego…', 'Estoy contando cartas…', 'Ya casi lo tengo…', '¿Y si espero un poco?', 'Esto tiene solución…', 'Una de estas sobra…', 'Mi abuela botaría esta…', 'Estoy entre dos amores…', 'Cuento otra vez, por si acaso', 'Hay que sufrir un poquito…', 'Que no se me note la duda…', 'Lo barato sale caro…', 'La cabeza dice una, la mano otra', 'Vamos por partes…'] },
  // Puro teatro: sale al azar, sin mirar la carta.
  meDraw: { ...talk(.03, 45000, 'idle'), lines: ['Uy, qué mala carta', 'Mmm, no era esa', 'Nada por aquí…', 'El mazo no me quiere', 'Peor es nada', 'Interesante…', 'Vaya, vaya…', 'Esto se va armando', '¿Y esta para qué?', 'Ay, mazo, mazo…', 'Podría ser peor', 'Esta la vi venir', 'Bueno, algo es algo', 'No es lo que pedí', 'A ver dónde te pongo…', 'Otra más a la colección', 'Justo esta tenía que salir', 'Mmm… puede servir', 'El mazo está caprichoso', 'Esta no estaba invitada', 'Tanto esperar para esto', 'Ni fu ni fa', 'El mazo tiene sentido del humor', 'Ya le encontraré trabajo', 'No digo nada, pero…', 'Una más para la duda', 'Con esta no contaba', 'Al menos no es la peor', 'Mmm, déjenme disimular'] },
  meTake: { ...talk(.12, 30000, 'take'), lines: ['Esa me sirve', 'Me la llevo', 'Esta no la dejo pasar', 'Con permiso…', 'Buen pozo', 'Justo lo que buscaba', 'Esa carta es mía', 'No la iba a dejar ahí', 'Del pozo a mi mano', 'Miren qué bien', 'Con esta me arreglo'] },
  meTakeYours: { ...talk(.25, 25000, 'take'), lines: ['Gracias por esa', 'Gracias, {tu}', 'Qué amable, {tu}', '¿No la querías? Yo sí', 'Bota otra así', 'Me la llevo, gracias', 'Qué buena carta botaste', 'Siempre tan amable, {tu}', 'Me hiciste un favor', 'Justo la que quería, {tu}', 'Te debo una, {tu}', '¿De verdad la soltaste?', 'Así da gusto jugar', 'Tú botas, yo guardo', 'Seguimos en contacto, {tu}', 'Qué lindo detalle', 'No te arrepientas ahora', 'Buen gesto, {tu}', 'Esa carta quería cambiar de mano', 'Sigue así y somos amigos'] },
  meTakeTheirs: { ...talk(.15, 30000, 'take'), lines: ['Gracias, {quien}', 'Esa me sirve, {quien}', 'Buen regalo, {quien}', 'Lo que {quien} bota, yo tomo', 'Te debo una, {quien}', '{quien}, sigue botando así', 'Esa la esperaba, {quien}', 'Me cuidas bien, {quien}', 'Con permiso, {quien}', '{quien} no sabe lo que botó', 'Mil gracias, {quien}', '{quien}, eres un sol', 'Lo tuyo es mío, {quien}', '{quien} me lee la mente', 'Anotada tu ayuda, {quien}', 'A {quien} no se le dice que no'] },
  meTakeJoker: { ...talk(1), lines: ['¡Un joker! Mío', '¿Quién bota un joker?', '¡Qué regalo!', 'Ven para acá, joker', 'Un joker gratis, no lo creo', 'Hoy es mi día', '¡Esto no pasa dos veces!', 'El pozo me sonríe', '¿Es en serio? Gracias'] },
  youTake: { ...talk(.15, 30000, 'taken'), lines: ['Mmm, buena elección', 'Interesante…', 'Tomo nota', '¿Para qué será?', 'Te vi, {tu}', '¿Qué estás armando, {tu}?', 'Ojo con lo que toma {tu}', 'Algo estás tramando…', 'Esa carta decía algo', 'Ya voy entendiendo tu juego', 'Así que por ahí vas…', 'Buen provecho', 'Esa ya tiene dueño', 'Mmm, eso explica algo'] },
  youTakeMine: { ...talk(.3, 25000, 'taken'), lines: ['No debí botar esa', 'Así que esa querías…', 'De nada, {tu}', 'Uy, te ayudé', 'Buena elección, era mía', 'La próxima no te la doy', 'Ay, la boté muy pronto', 'Me arrepentí de botarla', '¿Esa te servía? Rayos', 'Te la dejé en bandeja', 'Que la disfrutes, {tu}', 'Ya sé qué no botar', 'Y yo que la creí inútil', 'Me debes una, {tu}', 'Eso me pasa por generosidad', '¿Ves? Soy buena gente', 'Ya, que no se haga costumbre', 'Mi basura, tu tesoro', 'La vi volar hacia ti', 'Te estoy armando el juego', 'Qué ojo el mío para botar', 'Ya entendí qué coleccionas'] },
  youTakeJoker: { ...talk(1), lines: ['¡Se llevó el joker!', 'Qué suerte, {tu}', 'Ese joker lo quería yo', 'Ahí se fue el joker', '¡Ese joker vale oro!', 'Un joker para {tu}, ay', 'Yo le tenía cariño a ese joker', 'Con ese joker, cualquiera', 'Se nos fue el mejor del mazo'] },
  youDropJoker: { ...talk(1), lines: ['¿¡Botaste un joker!?', '¿Seguro, {tu}? Es un joker', 'Un joker en el pozo, vaya', '¿No lo querías? ¡Un joker!', 'Eso sí que no lo vi venir', 'Qué valentía, {tu}', 'Voy a mirar dos veces', 'Eso no se ve todos los días', '¿Te sobraba un joker?'] },

  meDown: { ...talk(.55, 9000), lines: ['¡Me bajo!', 'Ahí van mis cartas', '¡Listo, abajo!', 'Permiso, me bajo', 'Cartas a la mesa', 'Yo también me bajo', 'Miren bien esta mesa', 'Aquí está mi juego', 'Costó juntarlas, pero salió', 'Todo calzó', 'Ya me tocaba', 'Con esto me bajo', 'Un lugar para mis cartas', 'Y con esto respiro', 'Aquí las dejo', 'Ya no caben en la mano', 'Lo prometido', 'Ahora, a soltar lo demás', 'Hagan espacio, por favor', 'Me saco un peso de encima', 'Ni yo me lo creía'] },
  meDownFirst: { ...talk(1), lines: ['¡Abro la mesa!', 'Alguien tenía que empezar', 'Me bajo antes que nadie', 'La primera bajada es mía', 'Te gané la bajada, {tu}', 'Y se abre la mesa', 'Voy abriendo camino', '¿Quién me sigue?', 'Parto yo', 'Primeras cartas a la mesa', 'Ahora les toca a ustedes', 'La mesa estaba muy vacía', 'Sin esperar a nadie', 'Abro yo, con permiso', 'Ahí tienen, para partir', 'Alguien prenda la luz: abro yo', 'Perdón, no pude esperar', 'Se acabó el silencio', 'Miren y aprendan', 'Rompo el hielo', '¿Dónde las pongo? Aquí mismo', 'La mesa pedía compañía', 'Yo pongo la primera piedra', 'No es magia, es carioca', 'Con esto arranca lo bueno', 'Me pesaban en la mano', 'Uno menos esperando', 'Aquí empieza la conversación', 'Ya tienen dónde agregar', 'Con permiso del mazo', 'Dejo esto por aquí', 'Abierto al público'] },
  // La primera bajada de la ronda se comenta siempre: según cuándo cae, es temprana o tardía, y cada una tiene lo suyo.
  meDownFast: { ...talk(1), lines: ['Rapidito, me bajo', 'Venían ordenadas de la casa', '¿Tan pronto? Pues sí', 'Ni alcancé a sentarme bien', 'Qué mano me dieron', 'Esto sí que fue rápido', 'Todavía está tibio el mazo', 'No me lo esperaba tan luego', 'Partir así da gusto', 'Hoy vengo con prisa'] },
  meDownSlow: { ...talk(1), lines: ['Ya era hora de abrir', 'Costó abrir esta mesa', 'Tanto esperar valió la pena', 'Se hizo rogar, pero salió', 'Alguien tenía que terminar esto', 'Pensé que nadie se bajaba', 'Por fin una mesa con cartas', 'La espera se acabó', 'Vuelta tras vuelta, y aquí está', 'Al fin puedo soltar la mano'] },
  youDownFast: { ...talk(1), lines: ['Partiste rápido, {tu}', 'Qué apuro, {tu}', 'Así de rápido, ¿eh?', '{tu} no pierde el tiempo', '¿Ya te bajaste?', 'Pero si recién empezamos', '¿Venías con todo armado?', 'Ni me acomodé en la silla', 'Eso fue un suspiro', 'Qué reparto te tocó, {tu}', 'Así no se vale, {tu}', 'Me pillaste ordenando', 'Vas como el viento'] },
  youDownSlow: { ...talk(1), lines: ['Por fin alguien abre', 'Ya era hora, {tu}', 'Se hizo esperar esa bajada', 'La paciencia te dio la razón', 'Creí que no abría nadie', 'Costó, ¿verdad, {tu}?', 'Tantas vueltas para esto', 'Bien aguantado, {tu}', 'Ya me estaba durmiendo', 'Al fin se mueve la mesa'] },
  meDownLast: { ...talk(.8, 5000), lines: ['¡Por fin me bajo!', 'Más vale tarde que nunca', 'Ya, ahora sí', 'Costó, pero me bajé', 'Pensé que no salía más', 'Al fin salió', 'Ya no falta nadie abajo', 'Faltaba yo, y aquí estoy', 'Llegué al final, pero llegué', '¿Me extrañaban en la mesa?', 'Mejor tarde y bien armado', 'Uf, qué alivio', 'La paciencia dio resultado', 'Ya me estaba preocupando', 'Ahora estamos todos', 'Cierro la fila', 'Último vagón, pero a bordo', 'Ya no me miren así', 'Un poco más y no llego', 'No me iba a quedar arriba', 'Tarde y sin disculpas', 'Mis cartas eran tímidas', 'El que espera, se baja'] },
  youDown: { ...talk(.75, 5000), lines: ['Uy, te bajaste', '¡Buena bajada!', 'Bien jugado, {tu}', 'Vas en serio, ¿eh?', 'Se puso buena la cosa', 'Bien ahí, {tu}', 'Así se juega, {tu}', 'Qué bien armado', 'Eso estuvo bueno', 'Ahora hay presión', 'Linda mesa, {tu}', 'Ya te bajaste, cuidado', 'Bien guardado lo tenías', 'Muy prolijo, {tu}', 'Eso no se hace solo', 'Me gustó esa mesa', 'Bienvenido sea ese juego', 'Justo a tiempo, {tu}', 'Mira qué escondido lo tenías'] },
  youDownFirst: { ...talk(1), lines: ['Uy, {tu} abrió la mesa', 'Te bajaste antes que nadie', 'Eso no lo esperaba', 'Hay que apurarse…', 'Bien jugado, {tu}', 'Abriste la mesa, bien', 'Nos ganaste la bajada', 'A mí me falta y tú ya abajo', 'La mesa ya es tuya', 'Ahí está, se rompió el hielo', 'Y yo que me sentía cerca', 'Buena apertura, {tu}', 'Ya hay dónde agregar', 'Tomo nota: {tu} vino en serio', 'Me ganaste el quién vive', 'Alguien tenía que ser', 'Eso cambia mis planes', 'Se acabó la calma', 'Ahora corremos los demás', 'Qué ganas de estar en tu lugar', 'Buen golpe de mesa, {tu}', 'Aplausos, pero cortitos', 'Me dejaste mirando, {tu}'] },
  theyDown: { ...talk(.45, 9000), lines: ['Buena bajada, {quien}', 'Uy, {quien} se bajó', 'Bien ahí, {quien}', 'Ojo con {quien}', 'Eso, {quien}', '{quien} no anda con rodeos', 'Miren a {quien}', 'Qué bien armado, {quien}', '{quien} va en serio', 'Nada mal, {quien}', 'Linda bajada, {quien}', '{quien} ya está abajo', '{quien} lo tenía bien guardado', 'Otra mesa que se abre, {quien}', 'Eso, {quien}, con confianza', '{quien} soltó el juego completo', 'Y ahí va {quien}', 'No le perdí pista a {quien}', '{quien} encontró lo que buscaba', 'Suma y sigue, {quien}'] },
  youLate: { ...talk(.5, 12000, 'late'), lines: ['Solo faltas tú, {tu}', '¿Y tú, para cuándo?', 'Todos abajo menos tú', '¿Te dejamos arriba, {tu}?', 'Te estamos esperando', 'Falta tu bajada, {tu}', 'Ánimo, ya te sale', 'Te guardamos un espacio, {tu}', '¿Qué carta te falta?', 'Ya llegará la tuya', 'Tu silla sigue calentita', 'No te rindas, {tu}', 'La mesa te echa de menos', 'Algo grande estás armando, ¿no?', 'Respira hondo, {tu}', 'Falta poco, seguro', 'El mazo te debe una buena', 'Nosotros aquí, tan tranquilos', '¿Nos cuentas qué esperas?', 'Hay lugar en la mesa, {tu}', 'Esa mano ya pesa, ¿no?', 'Aún hay tiempo, {tu}'] },

  meAdd: { ...talk(.08, 30000, 'add'), lines: ['Esta va aquí', 'Una menos', 'Calza perfecto', 'Aquí queda bien', 'Y sigo agregando', 'Esta tenía su lugar', 'Menos peso en la mano', 'Justo ahí', 'Adiós, carta', 'Cada cosa en su sitio', 'Y otra que se va', 'Mano más liviana'] },
  meAddYours: { ...talk(.2, 25000, 'add'), lines: ['Te dejo esta, {tu}', 'Gracias por el espacio', 'Tu juego me sirve, {tu}', 'Permiso, uso tu juego', 'Qué buen juego armaste', 'Le faltaba esta al tuyo', 'Aporto a tu juego, {tu}', 'Tu mesa tiene buen lugar', 'Le puse un adorno a tu juego', 'Vecindad se llama esto, {tu}', 'Aquí la van a cuidar bien'] },
  youAdd: { ...talk(.1, 30000, 'add'), lines: ['Bien pensado', 'Una menos para ti', 'Buen ojo, {tu}', 'Ahí calzaba justo', 'Qué bien la ubicaste', 'No se te escapa una', 'Vas soltando cartas…'] },
  youAddMine: { ...talk(.25, 25000, 'add'), lines: ['¿En mi juego? Ya, bueno', 'Oye, ese juego es mío', 'De nada por el espacio', 'Usa nomás, {tu}', 'Mi juego, tu carta', 'Bueno, queda más bonito', 'Me lo adornaste, {tu}', 'Claro, pasa nomás', 'Pasa, estás como en casa', 'Le vino bien a mi juego', 'Cobro arriendo, {tu}', 'Mira qué bien se ve ahí'] },

  meLow1: { ...talk(.7, 7000, 'low'), lines: ['¡Me queda una!', 'Una carta y cierro', 'Última carta, atención', 'Una sola y me voy', 'Miren: una carta', 'Nada más que una', 'Estoy a un paso', 'Una carta, y es buena', 'Que nadie respire', 'Esta es la que decide', 'Una, y no pienso decir cuál', 'Ya casi me levanto', 'Adivinen qué estoy esperando', 'Con una mano me sobra mano', 'Falta nada, pero nada'] },
  meLow2: { ...talk(.2, 15000, 'low'), lines: ['Me quedan dos…', 'Dos cartas y listo', 'Ya casi cierro…', 'Dos y se acaba', 'Cada vez más cerca', 'Me falta poquito', 'Una pareja muy unida', 'Dos, y contando hacia abajo', 'Me sobran dos', 'Ya huelo el cierre', 'Dos cartas y mucha fe'] },
  youLow1: { ...talk(.8, 7000, 'low'), lines: ['¡Te queda una!', 'Ojo, a {tu} le queda una', '{tu} está por cerrar', 'Esto se pone tenso', 'Una carta, {tu}, una', 'No dejen cerrar a {tu}', 'Ay, te queda solo una', 'Estás a nada de cerrar', 'Una carta: ya nos vemos', 'Cuidado con lo que botan', 'Yo no le daría esa, ojo', 'Te brillan los ojos, {tu}', 'Una sola… y nosotros con tantas', 'Que alguien haga algo', 'Contengo la respiración', '{tu} ya guarda la silla', 'Hasta aquí llega mi calma', 'Una carta y mucha cara dura', 'No me asustes así, {tu}', 'Ya veo venir el final', '¿Cuál será, cuál será?', 'Me quedo sin tiempo'] },
  youLow2: { ...talk(.25, 15000, 'low'), lines: ['Te quedan dos…', 'Ojo, que {tu} ya cierra', 'Te queda poquito', 'Dos cartas, qué peligro', 'Vas volando, {tu}', 'Esto se acaba pronto', 'Dos cartas… qué nervios', 'Se te está acabando la mano', '{tu} va por la recta final', 'Ya casi, ¿no?', 'Mejor me apuro yo también'] },
  theyLow: { ...talk(.3, 12000, 'low'), lines: ['Ojo, {quien} casi cierra', 'A {quien} le queda poco', 'Cuidado con {quien}', '{quien} está por irse', 'Que no cierre {quien}', 'Miren la mano de {quien}', '{quien} va rápido, ojo', '{quien} ya casi no tiene cartas', 'A {quien} se le ve la sonrisa', 'Nada de regalos para {quien}', 'Vigilen a {quien}', 'Se nos escapa {quien}', '{quien} cuenta con los dedos', 'Pocas cartas le veo a {quien}', '{quien} huele la victoria', 'Apuren, que {quien} no espera', 'No me gusta cómo va {quien}', '{quien} tiene cara de cerrar', '¿Alguna idea contra {quien}?', '{quien} ya está en la puerta', 'Ojo con lo que sirve a {quien}', '{quien} juega con ventaja'] },
  reshuffle: { ...talk(.6, 10000, 'mix'), lines: ['Se acabó el mazo', 'A barajar de nuevo', 'Qué ronda más larga', 'El mazo da otra vuelta', 'Nadie cierra, qué ronda', 'Esto va para largo', 'A mezclar se ha dicho', 'Las mismas, en otro orden', 'Otra vuelta al mismo mazo', 'Ya vimos todas estas cartas', 'Que el mazo descanse un poco'] },
  slow: { ...talk(1, 0, 'slow'), lines: ['Sin apuro, {tu}', 'Piénsalo con calma', 'Aquí te esperamos', '¿Sigues ahí?', 'Te toca, {tu}', 'El café se enfría, {tu}', 'Tómate tu tiempo', 'La mesa te espera, {tu}'] },
};

// Algunas propias de cada modo: la Copa va a bordo de un transatlántico, la invertida es una noche de circo y el
// Torneo, un duelo. Se suman a las de siempre en los mismos momentos: dan variedad, pero no hacen que hablen más.
export const MODE_LINES = {
  torneo: { startFirst: ['Bienvenidos a bordo', 'Zarpamos, {tu}. Buena suerte', 'Esta copa viaja conmigo'], startNext: ['Otro punto en juego', 'Seguimos navegando', 'Mar en calma, buenas cartas'], startLast: ['Último punto y a puerto', 'Ya se ve el puerto, {tu}'],
    youWonRound: ['Punto para ti, {tu}. Ya verás'], meWonRound: ['Ese punto fue mío'], youLead: ['La copa te sonríe, {tu}'], meLead: ['Ya le hice espacio a la copa'],
    think: ['Que no se mueva el barco…'], meDown: ['Anclo aquí mis cartas'], youDown: ['Buen rumbo, {tu}'], reshuffle: ['Este viaje va para largo'], slow: ['El barco no se va, {tu}'] },
  invertido: { startFirst: ['¡Pasen, que empieza la función!', 'Aquí se parte por lo difícil', 'Buena función, {tu}'], startNext: ['Sigue la función', 'Lo más difícil ya pasó', 'Otro número, otra suerte'], startLast: ['Último acto, {tu}', 'Se viene el gran final'],
    youWonRound: ['Qué buen número hiciste, {tu}'], meWonRound: ['Ese número me salió redondo'], youLead: ['Los aplausos son para {tu}'], meLead: ['Hoy la función es mía'],
    think: ['Redoble de tambores…'], meDown: ['Y ahora, mi gran número'], youDown: ['¡Aplausos para {tu}!'], reshuffle: ['La función se alarga'], slow: ['El público te espera, {tu}'] },
  eliminatoria: { startNext: ['El duelo sigue', 'Nadie baja la guardia'], startLast: ['Un duelo digno de leyenda', 'Que hablen las cartas, {tu}'],
    youWonRound: ['Buen golpe el tuyo, {tu}'], meWonRound: ['Ese golpe lo di yo'],
    think: ['Mido mi próximo golpe…'], meDown: ['Así se da una estocada'], youDown: ['Buena estocada, {tu}'], meLow1: ['Una carta para el golpe final'], slow: ['Te espero en guardia, {tu}'] },
};
const modeLines = (scoring, id) => (Object.hasOwn(MODE_LINES, scoring) ? MODE_LINES[scoring][id] : null) ?? [];

// Las primeras bajadas tempranas y tardías también sirven para lo que cada personaje dice de cualquier primera bajada.
const ALSO = { meDownFast: 'meDownFirst', meDownSlow: 'meDownFirst', youDownFast: 'youDownFirst', youDownSlow: 'youDownFirst' };
/** Lo que sólo dice este personaje en ese momento: lo de su oficio y lo de quien es en este modo. */
function ownLines(scoring, character, id) {
  const sources = [OWN[character], Object.hasOwn(SKIN_LINES, scoring) ? SKIN_LINES[scoring][character] : null];
  return sources.flatMap((x) => [...(x?.[id] ?? []), ...(x?.[ALSO[id]] ?? [])]);
}

// De a dos no hay a quién más hablarle: estas frases suponen una mesa con más gente o le avisan a otro de lo que hace la persona.
const CROWD = new RegExp(`(?<!\\p{L})(${[
  'todos|todas|ustedes|alguien|los demás|nosotros|que nadie|déjanos|nos (ganaste|cuentas)|te (estamos|esperamos|vamos|vemos|guardamos)|les|los hice|salón',
  'miren|imaginen|adivinen|vigilen|hagan|dejen|se dejan|déjenme|permítanme|permiten|barajen|síganme|sigan|pasen|quiten|apuren|respiren|traigan|botan|vieron|extrañaban|pueden|(ahí|ya) tienen',
  'frenar a {tu}|ojo con lo que toma|ojo, (a|que) {tu}|no le daría esa',
].join('|').replaceAll('{tu}', '\\{tu\\}')})(?!\\p{L})`, 'iu');
// En la final ya no queda ronda a la que pasar.
const NOT_LAST = ['Solo uno sigue en el torneo', 'Vengo a pasar de ronda', 'No vine a irme temprano', 'Dos rondas y sigo', 'Hoy no presto el paso'];
const REST = 120; // frases distintas que tienen que pasar antes de volver a oír una: unas cuatro partidas
const NEAR = 8;   // entre las últimas, tampoco dos que partan igual
const opening = (text) => text.toLowerCase().replace(/[^\p{L}\s]/gu, '').trim().split(/\s+/).slice(0, 2).join(' ');

// Un toque propio de cada personaje, según su oficio, que es el mismo en todos los modos: Vincent investiga, Scarlett es elegante, Winston tiene
// años de mesa, Ruby está de fiesta, Charlie anda en las nubes y Vivian calcula todo.
// Salen mezcladas con las de siempre y en los mismos momentos: no hacen que hablen más.
export const OWN = {
  vincent: { think: ['Aquí hay gato encerrado…', 'Un caso difícil…', 'Sigamos el rastro…'], meDown: ['Caso cerrado', 'Todas las pistas encajan'], youDown: ['No vi esa pista', 'Muy sospechoso, {tu}'], youTake: ['Anotado en mi libreta'], meDraw: ['Esta carta sabe algo…', 'Una pista falsa'], startNext: ['Se abre otro caso'],
    startFirst: ['Yo solo observo, {tu}', 'Tengo ojo para esto'], meTake: ['Esta pista me sirve'], meLow1: ['Solo falta una pista'], youLow1: ['Todo apunta a {tu}'], youDropJoker: ['Un joker suelto… sospechoso'],
    meDownFirst: ['Primera prueba sobre la mesa', 'El caso avanza'], youDownFirst: ['Te me adelantaste, {tu}'], youTakeMine: ['Dejé una huella', 'Se me escapó un detalle'], reshuffle: ['Volvemos a la escena'], startLast: ['Hoy se resuelve el caso'], theyDown: ['Eso lo sospechaba'], meTakeYours: ['Dejaste evidencia, {tu}'], meTakeTheirs: ['Nadie bota sin motivo'],
    pastBeatMe: ['Reabro el caso de la otra vez', 'Estudié cómo me ganaste'], pastIWon: ['El caso anterior lo gané yo'], heardWin: ['Leí tu expediente, {tu}'] },
  scarlett: { think: ['Todo a su tiempo…', 'Elegir bien es un arte'], meDown: ['Con elegancia', 'Así se hace'], youDown: ['Vaya, qué estilo', 'Me sorprendes, {tu}'], youTake: ['Qué buen gusto'], meDraw: ['Esta no combina conmigo', 'Qué falta de gusto, mazo'], meTakeYours: ['Qué detalle, {tu}'],
    startFirst: ['Un placer jugar contigo, {tu}', 'Que sea una linda velada'], meTake: ['Esta me queda perfecta'], meLow1: ['Reservo mi última carta'], youAddMine: ['Adelante, estás en tu casa'], slow: ['Lo bueno se hace esperar'],
    meDownFirst: ['Abro yo, faltaba más', 'Una entrada como corresponde'], youDownFirst: ['Qué entrada, {tu}'], youTakeMine: ['Te quedará bien, {tu}', 'Ya no iba con mi estilo'], reshuffle: ['Cambio de escenario'], startLast: ['El gran final, por fin'], theyDown: ['Bonita presentación'], meTakeTheirs: ['Tienes buen gusto al botar'],
    pastBeatMe: ['Perdí con estilo la otra vez', 'Me debes un baile, {tu}'], pastIWon: ['Ganar me sienta bien, ¿no?'], heardWin: ['Tu fama llegó antes que tú'] },
  winston: { think: ['Veamos las opciones…', 'La paciencia es clave', 'Esto ya lo viví…'], meDown: ['La experiencia paga', 'Como en los viejos tiempos'], youDown: ['Una jugada notable', 'Excelente, {tu}, lo admito'], youTake: ['Sabia elección'], meDraw: ['He visto cartas peores', 'Paciencia, ya vendrá'],
    startFirst: ['Que sea un juego limpio', 'He jugado esto toda la vida'], meTake: ['Nunca desprecio una carta así'], meDownLast: ['Sin apuro también se llega'], slow: ['A mi edad no hay apuro'], youDropJoker: ['En años no veía algo así'],
    meDownFirst: ['Los años abren camino', 'Permítanme comenzar'], youDownFast: ['Vaya rapidez, {tu}'], youTakeMine: ['Un descuido de mi parte', 'Úsala bien, {tu}'], reshuffle: ['Rondas largas, las mejores'], startLast: ['Las últimas son las buenas'], theyDown: ['Eso es saber jugar'], meTakeTheirs: ['Muy gentil de tu parte'],
    pastBeatMe: ['Rara vez pierdo dos veces', 'Buena lección la otra vez'], pastIWon: ['La experiencia pesó, {tu}'], heardWin: ['Se habla bien de tu juego'] },
  ruby: { think: ['Qué nervios…', '¡No me miren, pienso!', 'Ay, ay, ay…'], meDown: ['¡Toma ya!', '¡A bailar, cartas!'], youDown: ['¡No puede ser!', '¡Oye, {tu}, espérame!'], youTakeMine: ['¡Oye, esa era linda!', '¡Devuélvela! Es broma', '¡Pero si era mía!'], meDraw: ['¡Ay, no, esta no!', '¡Mazo, no seas así!'], meTakeYours: ['¡Te adoro, {tu}!'],
    startFirst: ['¡Que empiece la fiesta!', '¡Hoy se juega con ganas!'], meTake: ['¡Esta se viene conmigo!'], meLow1: ['¡Una más y celebro!'], youLow1: ['¡Que alguien pare a {tu}!'], youTakeJoker: ['¡Nooo, ese joker no!'],
    meDownFirst: ['¡Se prendió la mesa!', '¡Yo abro el baile!'], youDownFast: ['¡Qué rapidez, {tu}!'], reshuffle: ['¡Que siga la música!'], startLast: ['¡La última y con todo!'], theyDown: ['¡Eso, con ganas!'], meTakeTheirs: ['¡Un regalito para mí!'],
    pastBeatMe: ['¡Me ganaste, pero hoy no!', '¡Quiero mi revancha, ya!'], pastIWon: ['¡Todavía bailo por ganarte!'], heardWin: ['¡Me contaron que ganaste!'] },
  charlie: { think: ['Ay, no sé…', '¿Qué estaba haciendo?', 'Perdón, me distraje…', '¿Me tocaba a mí?'], meDown: ['¡Me resultó!', '¡Miren, me bajé!'], youDown: ['¿Cómo lo hiciste?', '¡Enséñame, {tu}!'], youTakeMine: ['Uy, la boté mal', '¿Y si yo la necesitaba?', 'Siempre boto la que no es'], meDraw: ['¿Esta es buena o mala?', 'Se me mezclaron las cartas'],
    startFirst: ['Hoy sí que gano… creo', '¿Alguien repasa las reglas?'], meTake: ['Creo que esta me sirve'], meDownLast: ['Llegué tarde, pero llegué'], meLow1: ['¿Una sola? ¡No lo creo!'], youDropJoker: ['¿Eso se puede botar?'],
    meDownFirst: ['¿Abro yo? ¿En serio?', 'Me bajé sin darme cuenta'], youDownFast: ['¿Ya? Yo recién ordenaba'], reshuffle: ['¿Se acabó? No me fijé'], startLast: ['¿Ya es la última?'], theyDown: ['¿Eso se podía hacer?'], meTakeTheirs: ['Por si acaso, la tomo'],
    pastBeatMe: ['¿Me ganaste tú? Ah, verdad', 'Esta vez leí las reglas'], pastIWon: ['¿Yo gané la otra? ¡Qué bueno!'], heardWin: ['Me dijeron que juegas bien'] },
  vivian: { think: ['Silencio, pienso…', 'Reviso mis números…', 'Descarto lo improbable…'], meDown: ['Según lo planeado', 'Era cosa de tiempo'], youDown: ['Lo veía venir', 'Admito que fue buena'], youTake: ['Lo tendré en cuenta'], meDraw: ['Tal como esperaba', 'Estaba dentro de lo posible'],
    startFirst: ['Ya tengo un plan', 'Que empiece la partida'], meTake: ['Entraba en mis cálculos'], meDownFirst: ['Siempre un paso adelante', 'Todo a la hora exacta', 'Primer movimiento, hecho'], meLow1: ['Me queda una. Sin sorpresas'], slow: ['Calcula bien, {tu}'],
    youDownFast: ['Antes de lo calculado'], youTakeMine: ['Un error de cálculo', 'Contaba con eso'], reshuffle: ['Las cuentas parten de cero'], startLast: ['Aquí se cierran las cuentas'], theyDown: ['Movimiento previsible'], meTakeTheirs: ['Un dato muy útil'],
    pastBeatMe: ['Ya corregí lo de la otra vez', 'No cometo el mismo error'], pastIWon: ['El resultado anterior era lógico'], heardWin: ['Tengo tus números, {tu}'] },

  // Los demás tienen menos: el resto del tiempo usan las de siempre.
  damian: { startFirst: ['El honor va primero, {tu}'], think: ['Mente en blanco…'], meDown: ['Un solo golpe, limpio'], youDown: ['Buen filo, {tu}'], meDraw: ['El viento cambia…'], meLow1: ['Un movimiento más'],
    meDownFirst: ['La hoja sale primero'], youDownFirst: ['Golpe limpio, {tu}'], meTake: ['El momento justo'], youLow1: ['Siento tu último golpe, {tu}'], meDownLast: ['Quien espera, corta mejor'], slow: ['La calma también es ataque'] },
  naomi: { startFirst: ['No me vas a leer la cara'], think: ['¿Se me nota algo?'], meDown: ['Ahora sí las muestro'], youTake: ['Mis ojos lo ven todo'], youDown: ['Ni pestañeaste, {tu}'], meLow1: ['Adivinen cuál me queda'],
    meDownFirst: ['Ya pueden ver qué tenía'], youDownFirst: ['Tu cara no me avisó nada'], meDraw: ['Ustedes no vieron nada'], youLow1: ['Esa mirada te delata, {tu}'], meTakeYours: ['Vi que dudaste, {tu}'], meDownLast: ['Los hice dudar, ¿no?'] },
  rusty: { startFirst: ['Barajo yo, que me luce'], think: ['Tranqui, ya se me ocurre'], meDown: ['¡Qué buena onda, me bajo!'], meTake: ['Esta tiene ritmo'], youTakeMine: ['Todo se comparte, {tu}'], reshuffle: ['¡Mi parte favorita!'],
    meDownFirst: ['Yo pongo el ritmo'], youDownFirst: ['¡Qué buena vibra, {tu}!'], meDraw: ['Paz y amor, mala carta'], youDown: ['Eso tuvo ritmo, {tu}'], meLow1: ['Una y seguimos la fiesta'], slow: ['Sin apuro, fluye nomás'] },
  morgan: { startFirst: ['Las cartas ya me hablaron'], think: ['Me calo el sombrero y pienso…'], meDown: ['Estaba escrito'], meDraw: ['Una señal…'], youLow1: ['Presiento un final'], meLow1: ['Mi última carta es un secreto'],
    meDownFirst: ['Las cartas lo pidieron'], youDownFirst: ['Lo soñé tal como pasó'], youDown: ['Ya lo había visto, {tu}'], meTake: ['Esta me estaba llamando'], youTakeMine: ['Por algo la solté'], meDownLast: ['Todo llega cuando debe'] },
  marcus: { startFirst: ['Vengo a jugar en serio'], think: ['Nadie me apura'], meDown: ['Así, sin vueltas'], youTake: ['Eso lo vi, {tu}'], youDown: ['Respeto esa jugada'], meTakeYours: ['Eso no se regala, {tu}'],
    meDownFirst: ['Primero yo. Sigan'], youDownFirst: ['Bien. Muy bien'], meDraw: ['No me sirve. Sigo'], meLow1: ['Una. Y se acaba'], youLow1: ['No te voy a dar nada, {tu}'], meDownLast: ['Tarde, pero firme'] },
  ginger: { startFirst: ['Con guantes se juega mejor'], think: ['Una carta a la vez…'], meDown: ['Voilà, mi juego'], meTake: ['Con la punta de los dedos'], youTakeMine: ['Esa la solté a propósito'], meLow1: ['Falta el toque final'],
    meDownFirst: ['Con mucho cuidado… y listo'], youDownFirst: ['Qué manos, {tu}'], meDraw: ['Esta la tomo con pinzas'], youDown: ['Delicado trabajo, {tu}'], youLow1: ['Se te ve el último truco'], meDownLast: ['Lo fino toma su tiempo'] },
  grace: { startFirst: ['Hagan juego, por favor'], think: ['La casa está pensando…'], meDown: ['La casa se baja'], meTake: ['Cortesía de la casa'], youDown: ['La casa te aplaude, {tu}'], reshuffle: ['Mazo nuevo en la mesa'],
    meDownFirst: ['La casa abre la mesa'], youDownFirst: ['La casa reconoce tu juego'], meDraw: ['Hasta la casa pierde a veces'], meLow1: ['Última carta de la casa'], youLow1: ['La casa está en aprietos'], slow: ['La casa no tiene horario'] },
  audrey: { startFirst: ['Me gusta mirar antes de jugar'], think: ['Ya sé lo que haría cualquiera'], meDown: ['Discreción ante todo'], youTake: ['Qué dato tan interesante'], youDown: ['Lo miraba de reojo, {tu}'], meDraw: ['Nadie supo qué me salió'],
    meDownFirst: ['Nadie me vio venir, ¿no?'], youDownFirst: ['Eso no me lo contaron'], meTake: ['Disimulo y me la llevo'], meLow1: ['No miren: me queda una'], youLow1: ['Ya vi lo que escondes, {tu}'], meDownLast: ['Prefería mirar un rato más'] },
  daisy: { startFirst: ['Hoy me río yo primero'], think: ['Tengo una idea traviesa…'], meDown: ['¡Sorpresa!'], youDown: ['¡Me encantó, {tu}!'], meTakeYours: ['Te guiño un ojo por esa'], meDownLast: ['Me hice esperar, lo sé'],
    meDownFirst: ['¡La primera travesura es mía!'], youDownFirst: ['¡Me robaste la sorpresa!'], meDraw: ['Esta la cambio por un dulce'], meLow1: ['¡Ay, que me río y se me nota!'], youTakeMine: ['¿Y si te la pido de vuelta?'], slow: ['¿Te hago cosquillas, {tu}?'] },
  johnny: { startFirst: ['Dejé la moto andando'], think: ['Frenada corta y sigo'], meDown: ['¡A toda velocidad!'], meDownFirst: ['Primero en la curva'], youDown: ['Buen motor, {tu}'], meLow1: ['Última curva'],
    youDownFirst: ['Me adelantaste por dentro'], meDraw: ['Me quedé en neutro'], meTake: ['Esta le echa bencina a mi juego'], youLow1: ['Vas derecho a la meta, {tu}'], meDownLast: ['Pinché, pero llegué'], slow: ['Te espero con el motor andando'] },
  arthur: { startFirst: ['Esto merece un buen libro'], think: ['Consultaré mis apuntes…'], meDown: ['Queda demostrado'], youTake: ['Lo escribo al margen'], youDown: ['Digna de estudio, {tu}'], reshuffle: ['Capítulo dos'],
    meDownFirst: ['Capítulo uno: me bajo'], youDownFirst: ['Digno de una nota al pie'], meDraw: ['Una errata, sin duda'], meTake: ['Esta cita me faltaba'], meLow1: ['Llegué al epílogo'], youLow1: ['Leo tu final, {tu}'] },
  oliver: { startFirst: ['Limpié los lentes para esto'], think: ['¿Era trío o escala?'], meDown: ['¡Miren lo que armé!'], meTake: ['Esta la quiero ver de cerca'], youTakeMine: ['Debí mirarla mejor'], meDraw: ['Uh, ¿y esta qué hace?'],
    meDownFirst: ['¿Lo vieron? ¡Fui yo!'], youDownFirst: ['¿A ver, a ver? ¡Guau!'], youDown: ['¿Puedo mirar cómo lo armaste?'], meLow1: ['¡Se me empañan los lentes!'], youLow1: ['¿Una sola? ¿Cuál es?'], meDownLast: ['Es que me quedé mirando'] },
};

const DAYS = ['daySunday', 'dayMonday', 'dayTuesday', 'dayWednesday', 'dayThursday', 'dayFriday', 'daySaturday'];
/** Casos que calzan con el reloj del aparato. De madrugada no se nombra el día: para quien juega sigue siendo "anoche". */
function clockCases(when) {
  if (!when) return [];
  const hour = when.getHours();
  if (hour < 6) return ['timeLate'];
  return [hour < 12 ? 'timeMorning' : hour < 20 ? 'timeAfternoon' : 'timeNight', DAYS[when.getDay()]];
}

/** Los puntos que hizo la persona en la última partida, visto por quien estuvo o por quien se enteró. Sólo entre partidas clásicas del mismo largo: en los otros modos importa otra cuenta. */
function pointsMemory(id, seat, past, s) {
  const last = past.at(-1);
  return last?.you > 1 && !last.cups && scoringOf(s.scoring) === 'clasica' && last.rounds === s.rounds.length ? [{ id: readGame(last).has(id) ? 'pastPoints' : 'heardPoints', seat, about: null, pts: last.you }] : [];
}

const lastMeeting = (id, past) => past.map(readGame).findLast((g) => g.has(id));

/** Un recuerdo cierto, al azar entre los que calzan con quien habla. about: nombre del rival aludido. */
function memories(id, seat, past, any, s) {
  if (!past.length) return [];
  const games = past.map(readGame), last = games.at(-1), met = lastMeeting(id, past), found = [];
  const add = (caseId, about = null, dos = null) => found.push({ id: caseId, seat, about, dos });
  if (met?.won) add('pastBeatMe');
  if (met?.lostTo === id) add('pastIWon');
  if (last.has(id) && last.size > 2 && last.place === 2 && last.close) add('pastClose');
  if (last.has(id) && last.size > 2 && last.place === last.size) add('pastLow');
  if (!last.has(id) && last.won) {
    const names = past.at(-1).rivals.map((r) => getCharacter(r.id, last.scoring).name);
    add('heardWin', any(names), names.length > 1 ? `${names[0]} y ${names[1]}` : null);
  }
  if (!last.has(id) && last.lostTo) add('heardLoss', getCharacter(last.lostTo, last.scoring).name);
  if (games.length > 1 && games.slice(-2).every((g) => g.won)) add('pastStreak');
  if (games.length === 3 && games.every((g) => g.place > 1)) add('pastDrought');
  // El puntaje es un dato más frío: sale si no hay nada mejor que recordar, o una de cada cuatro veces.
  if (!found.length || any([true, false, false, false])) return pointsMemory(id, seat, past, s);
  return [any(found)];
}

/**
 * Casos que calzan con lo que acaba de pasar: [{ id, seat (quien habla), about (aludido) }].
 * e: { type: 'start' | 'turn' | 'slow' | 'drew' | 'laidDown' | 'laidOff' | 'discarded', player, from, card, giver, owner, reshuffled }
 * s es el estado después de la jugada. La persona es el jugador 0.
 */
export function occasions(s, e, rng = Math.random) {
  const rivals = s.players.map((_, i) => i).slice(1);
  const any = (list) => list[Math.floor(rng() * list.length)];
  const others = rivals.filter((i) => i !== e.player);
  const say = (id, seat, about = null) => [{ id, seat, about }];
  const down = (i) => s.downTurn[i] !== null;
  // En la escala real el joker no sirve: botarlo ahí es lo lógico.
  const round = s.rounds[s.roundIndex];
  const jokerMatters = e.card?.joker && (round !== 'real' || s.rules.fullJokers.real > 0);

  if (e.type === 'start') {
    // Sólo cuentan las partidas de este modo: en los demás se sientan otras personas, y aquí nadie las conoce.
    const seat = any(rivals), past = (e.past ?? []).filter((g) => scoringOf(g.scoring) === scoringOf(s.scoring));
    const clock = clockCases(e.when), aboutTime = () => (clock.length ? say(any(clock), seat) : []);
    // Al empezar: un recuerdo, el momento del día o un saludo. Nunca más de una cosa.
    if (s.roundIndex === 0) {
      const roll = rng();
      const special = roll < .55 ? memories(s.players[seat].character, seat, past, any, s) : roll < .8 ? aboutTime() : [];
      return [...special, ...say(byDuel(s.scoring) ? 'startDuel' : 'startFirst', seat)];
    }
    if (s.roundIndex === s.rounds.length - 1) {
      const met = lastMeeting(s.players[seat].character, past);
      return [...(rng() < .5 && met ? met.won ? say('pastRevenge', seat) : met.lostTo === s.players[seat].character ? say('pastDefend', seat) : [] : []), ...say('startLast', seat)];
    }
    const plain = say(rng() < .4 && CASES[`round${round}`] ? `round${round}` : 'startNext', any(rivals));
    const extra = rng(); // de vez en cuando, a mitad de partida, un comentario de la hora o de la partida pasada
    if (extra < .05) return [...aboutTime(), ...plain];
    if (extra < .1) return [...pointsMemory(s.players[seat].character, seat, past, s), ...plain];
    if (rng() < .4) return plain;
    const [first, next] = ranking(s.scores, s.players.length, s.scoring), leader = first.player;
    const before = s.scores.at(-1), closer = before.indexOf(0);
    if (closer === 0 && s.scores.at(-2)?.[0] === 0) return say('youStreak', seat);
    if (closer === 0 && rng() < .5) return say('youWonRound', seat);
    if (!byDuel(s.scoring) && rng() < .4 && before[0] >= 50 && before.every((v, i) => !i || v < before[0])) return say('youHardRound', seat);
    if (closer > 0 && rng() < .25) return say('meWonRound', closer);
    if (next.place === 1) return plain;
    if (leader === 0) return say('youLead', any(rivals));
    const rest = rivals.filter((i) => i !== leader);
    return rest.length && rng() < .5 ? say('theyLead', any(rest), leader) : say('meLead', leader);
  }
  if (e.type === 'slow') return say('slow', any(rivals));
  if (e.type === 'turn') {
    if (e.player) return say('think', e.player);
    return !down(0) && rivals.every(down) ? say('youLate', any(rivals)) : [];
  }
  if (e.type === 'drew') {
    if (e.from === 'stock') return e.player ? say('meDraw', e.player) : [];
    const general = rng() < .35; // a veces un comentario suelto en vez de aludir a quien botó la carta
    if (e.player) return jokerMatters ? say('meTakeJoker', e.player)
      : general ? say('meTake', e.player)
      : e.giver === 0 ? say('meTakeYours', e.player)
      : e.giver > 0 ? say('meTakeTheirs', e.player, e.giver) : say('meTake', e.player);
    return jokerMatters ? say('youTakeJoker', any(rivals)) : e.giver > 0 && !general ? say('youTakeMine', e.giver) : say('youTake', any(rivals));
  }
  if (e.type === 'laidDown') {
    const rest = s.players.map((_, i) => i).filter((i) => i !== e.player);
    const first = !rest.some(down), last = rest.every(down);
    const lap = Math.floor(s.turnCount / s.players.length) + 1; // cuántas veces ha jugado cada uno
    const pace = rng() < .6 ? (lap <= 2 ? 'Fast' : lap >= 7 ? 'Slow' : 'First') : 'First';
    if (!e.player) return say(first ? `youDown${pace}` : 'youDown', any(rivals));
    if (others.length && rng() < .35) return say('theyDown', any(others), e.player);
    return say(first ? `meDown${pace}` : last ? 'meDownLast' : 'meDown', e.player);
  }
  if (e.type === 'laidOff') {
    if (!e.player) return e.owner > 0 ? say('youAddMine', e.owner) : say('youAdd', any(rivals));
    return say(e.owner === 0 ? 'meAddYours' : 'meAdd', e.player);
  }
  if (e.type === 'discarded') {
    if (e.reshuffled) return say('reshuffle', any(rivals));
    if (!e.player && jokerMatters) return say('youDropJoker', any(rivals));
    const n = s.hands[e.player].length;
    if (n > 2) return [];
    if (!e.player) return say(`youLow${n}`, any(rivals));
    return others.length && rng() < .4 ? say('theyLow', any(others), e.player) : say(`meLow${n}`, e.player);
  }
  return [];
}

/** Lo guardado puede traer frases que ya no existen: quedan sólo las vigentes, de la más antigua a la más reciente. */
export function cleanMemory(saved) {
  const valid = new Set([...Object.values(CASES).flatMap((c) => c.lines), ...[...Object.values(OWN), ...Object.values(MODE_LINES), ...Object.values(SKIN_LINES).flatMap(Object.values)].flatMap((own) => Object.values(own).flat())]);
  return Array.isArray(saved) ? [...new Set(saved)].filter((t) => valid.has(t)) : [];
}

export class Chatter {
  /** used: frases ya dichas, también en partidas anteriores. onUse las recibe para guardarlas. past: últimas partidas. today: reloj del aparato. */
  constructor({ rng = Math.random, now = () => performance.now(), used = [], onUse = () => {}, past = [], today = () => new Date() } = {}) {
    Object.assign(this, { rng, now, onUse, today, last: -Infinity, used: cleanMemory(used), past: cleanHistory(past), said: new Set() });
  }

  newRound() { for (const group of this.said) if (!group.startsWith('game:')) this.said.delete(group); }

  /** Qué se dice tras una jugada: { seat, text, id, line } o null si toca callar. event.final: es la final del torneo. */
  react(state, event) {
    for (const { id, seat, about, dos, pts } of occasions(state, { ...event, past: this.past, when: this.today() }, this.rng)) {
      const { chance, gap, once, lines } = CASES[id];
      if ((once && this.said.has(once)) || this.now() - this.last < gap || this.rng() >= chance) continue;
      const you = state.players[0].name.trim();
      const names = { tu: you.toLowerCase() === 'tú' ? '' : you, quien: typeof about === 'string' ? about : state.players[about]?.name, dos, pts };
      const fits = (t) => (state.players.length > 2 || !CROWD.test(t)) && !(event.final && NOT_LAST.includes(t));
      const line = this.#choose([...lines, ...modeLines(state.scoring, id)].filter(fits), ownLines(state.scoring, state.players[seat].character, id).filter(fits), names);
      if (!line) continue; // todo lo que calza se oyó hace poco: mejor callar que repetir
      if (once) this.said.add(once);
      this.last = this.now();
      this.used = [...this.used.filter((t) => t !== line), line];
      this.onUse(this.used);
      const text = line.replace(/\{(\w+)\}/g, (_, key) => names[key]);
      return { seat, id, line, about, dos, pts, text: text[0].toUpperCase() + text.slice(1) };
    }
    return null;
  }

  /**
   * Primero las que nunca se han dicho, propias o generales. Cuando se agotan las de ese momento, vuelve una de las que
   * llevan más tiempo sin oírse, al azar para que no salgan siempre en el mismo orden. null si todas se oyeron hace poco.
   */
  #choose(general, own, names) {
    // Una frase con un nombre o un número que no se sabe no se puede decir.
    const usable = (list) => list.filter((t) => [...t.matchAll(/\{(\w+)\}/g)].every((m) => names[m[1]]));
    const near = new Set(this.used.slice(-NEAR).map(opening));
    const vary = (list) => { const other = list.filter((t) => !near.has(opening(t))); return other.length ? other : list; };
    const any = (list) => list[Math.floor(this.rng() * list.length)];
    const fresh = (list) => usable(list).filter((t) => !this.used.includes(t));
    const mine = fresh(own), common = fresh(general);
    const pool = mine.length && (!common.length || this.rng() < .5) ? mine : common;
    if (pool.length) return any(vary(pool));
    const rested = usable([...general, ...own]).map((t) => [this.used.indexOf(t), t]).filter(([at]) => this.used.length - at > REST).sort((a, b) => a[0] - b[0]).map(([, t]) => t);
    return rested.length ? any(vary(rested.slice(0, Math.ceil(rested.length / 3)))) : null;
  }
}

// Voces del Torneo: duelistas de todas las tierras y épocas. Se juega de a dos, así que aquí nadie contesta ni le habla a la mesa. Los personajes, con sus nombres, en app/skins.js.
// common: lo que dice cualquiera en este modo · cast: lo de cada uno, sumado a lo de su oficio (base.js)
export default {
  common: {
    nextRound: ['El duelo sigue', 'Nadie baja la guardia'], last: ['Un duelo digno de leyenda', 'Que hablen las cartas, {tu}'], youWonLast: ['Buen golpe el tuyo, {tu}'],
    iWonLast: ['Ese golpe lo di yo'], think: ['Mido mi próximo golpe…'], iDown: ['Así se da una estocada'], youDown: ['Buena estocada, {tu}'], iOne: ['Una carta para el golpe final'],
    slow: ['Te espero en guardia, {tu}'],
  },

  cast: {
    vincent: { lines: {
      helloDuel: ['Hay recompensa por ti, {tu}'], think: ['Sigo el rastro hasta el río…'], iDraw: ['Pura tierra del desierto'], iDownFirst: ['Desenfundo primero'],
      iDown: ['Manos arriba, cartas abajo'], youOpen: ['Rápido ese gatillo, {tu}'], youDown: ['Tu cartel acaba de subir'], iOne: ['Una bala en el tambor'],
    } },
    scarlett: { lines: {
      helloDuel: ['Un duelo de honor, {tu}'], think: ['La pluma del sombrero lo sabe…'], iDraw: ['Una ofensa a mi sombrero'], iDownFirst: ['¡Por el rey y por mis cartas!'],
      iDown: ['Una para todas, todas abajo'], youOpen: ['¡Bravo! Digna espada, {tu}'], fedYou: ['Un gesto de nobleza el mío'], iOne: ['Me despido con una reverencia'],
    } },
    winston: { lines: {
      helloDuel: ['El río no se apura, {tu}'], think: ['Escucho el bambú…'], iDraw: ['Hasta el mono cae del árbol'], iDownFirst: ['El agua encontró su camino'],
      iDown: ['La montaña se movió'], youOpen: ['Aprendes rápido, {tu}'], youDown: ['Buen espíritu, {tu}'], iOne: ['Una hoja queda en la rama'],
    } },
    ruby: { lines: {
      helloDuel: ['¡Al abordaje, {tu}!'], think: ['¿Dónde enterré esa carta?'], iDraw: ['¡Agua salada, puaj!'], iDownFirst: ['¡Bandera negra arriba!'],
      iDown: ['¡El tesoro a cubierta!'], youOpen: ['¡Me hundiste un cañón, {tu}!'], youDown: ['¡Buen botín, {tu}!'], iOne: ['¡Una moneda más y zarpo!'],
    } },
    charlie: { lines: {
      helloDuel: ['¿El duelo es hoy? Ay, mi casco'], think: ['No veo nada con esta visera…'], iDraw: ['Se me cayó el escudo'], iDownFirst: ['¿Vieron? ¡Y sin caerme!'],
      iDown: ['¡Perdón por el ruido de lata!'], youOpen: ['¿Me enseñas a hacer eso, {tu}?'], fedYou: ['Juro que la tenía en el casco'], iOne: ['¡Una! ¿Ya soy caballero?'],
    } },
    vivian: { lines: {
      helloDuel: ['Arrodíllate o juega, {tu}'], think: ['El Nilo sube cuando yo digo…'], iDraw: ['Los dioses se equivocaron'], iDownFirst: ['Así se levanta una pirámide'],
      iDown: ['Quede escrito en piedra'], youOpen: ['Osadía digna de un faraón'], youDown: ['Mis escribas lo anotarán'], iOne: ['Una piedra para la cima'],
    } },
    damian: { lines: {
      helloDuel: ['Un saludo, y luego la espada'], think: ['Flor de cerezo, mente clara…'], iDraw: ['El acero también se oxida'], iDownFirst: ['El primer corte es el mío'],
      iDown: ['La hoja ya salió de la vaina'], youOpen: ['No vi tu espada, {tu}'], youDown: ['Postura firme, {tu}'], iOne: ['Un corte y envaino'],
    } },
    naomi: { lines: {
      helloDuel: ['El desierto te vio llegar, {tu}'], think: ['La arena enseña a esperar…'], iDraw: ['Un espejismo'], iDownFirst: ['Llegué al oasis'],
      iDown: ['La caravana descansa aquí'], youOpen: ['Cruzaste la duna antes que yo'], youTake: ['Desde lejos se ve todo'], iOne: ['Una duna más y es de noche'],
    } },
    rusty: { lines: {
      helloDuel: ['Buena ola para un duelo, {tu}'], think: ['Espero la ola correcta…'], iDraw: ['Me revolcó la ola'], iDownFirst: ['¡Tomé la primera ola!'],
      iDown: ['¡Todo fluye, todo baja!'], youOpen: ['¡Qué olón te subiste, {tu}!'], youDown: ['¡Alegría de isla, {tu}!'], iOne: ['Una brazada y llego a la playa'],
    } },
    morgan: { lines: {
      helloDuel: ['El cuervo ya dijo tu nombre'], think: ['Revuelvo el caldero…'], iDraw: ['Le faltó ala de murciélago'], iDownFirst: ['El hechizo está hecho'],
      iDown: ['Hierbas, luna y buenas cartas'], youOpen: ['¿Quién te enseñó ese conjuro?'], youOne: ['El bosque huele a final'], iOne: ['Una gota más a la poción'],
    } },
    marcus: { lines: {
      helloDuel: ['Afilé el hacha para ti, {tu}'], think: ['Odín también dudaba…'], iDraw: ['Viento en contra'], iDownFirst: ['¡Desembarco!'], iDown: ['Escudos al frente'],
      youOpen: ['Peleas como en el norte, {tu}'], youDown: ['Te sirvo un cuerno de hidromiel'], iOne: ['Un remo más y llego al fiordo'],
    } },
    ginger: { lines: {
      helloDuel: ['Te esperaba… hace siglos, {tu}'], think: ['Tengo toda la eternidad…'], iDraw: ['Esta tiene gusto a ajo'], iDownFirst: ['Se abre el ataúd'],
      iDown: ['La noche me favorece'], youOpen: ['Se me heló la sangre, {tu}'], fedYou: ['Una mordida a cambio, ¿no?'], iOne: ['Una carta antes del amanecer'],
    } },
    grace: { lines: {
      helloDuel: ['La corte está reunida, {tu}'], think: ['Una corona pesa, y piensa…'], iDraw: ['¿Quién trajo esto a palacio?'], iDownFirst: ['Por decreto real, me bajo'],
      iDown: ['Que suenen las trompetas'], youOpen: ['Te nombro nobleza, {tu}'], youDown: ['Tienes mi venia, {tu}'], iOne: ['La última joya de mi corona'],
    } },
    audrey: { lines: {
      helloDuel: ['Te seguí desde el bosque, {tu}'], think: ['Tenso el arco y espero…'], iDraw: ['Flecha perdida'], iDownFirst: ['No oíste mi flecha'],
      iDown: ['Salgo de entre los árboles'], youOpen: ['Pisaste sin quebrar una rama'], youTake: ['Desde la rama se ve todo'], iOne: ['Una flecha en el carcaj'],
    } },
    daisy: { lines: {
      helloDuel: ['¡Reverencia y patada voladora!'], think: ['Grulla, tigre… ¿o mono?'], iDraw: ['¡Ay, me pegué solita!'], iDownFirst: ['¡Hiaaa! ¡Abajo!'],
      iDown: ['¡Golpe de la palma abierta!'], youOpen: ['¡Qué kung-fu, {tu}!'], youDown: ['¡Cinturón negro para {tu}!'], iOne: ['¡Falta la patada final!'],
    } },
    johnny: { lines: {
      helloDuel: ['Vengo del futuro: gano yo'], think: ['Cargando estrategia…'], iDraw: ['Error de sistema'], iDownFirst: ['Turbo activado'], iDown: ['Aterrizo en modo manual'],
      youOpen: ['Eso no salía en mi radar'], youDown: ['Actualizaste tu motor, {tu}'], iOne: ['Un salto de luz y llego'],
    } },
    arthur: { lines: {
      helloDuel: ['Solo sé que quiero ganar'], think: ['Dudo, luego juego…'], iDraw: ['Una carta: ¿azar o destino?'], iDownFirst: ['Toda idea busca una mesa'],
      iDown: ['Pregunta respondida'], youOpen: ['Eso merece un diálogo, {tu}'], youTake: ['¿Y por qué justo esa?'], iOne: ['Todo, al final, es una carta'],
    } },
    oliver: { lines: {
      helloDuel: ['Inventé una jugada para hoy'], think: ['Ajusto un engranaje…'], iDraw: ['Le sobra un tornillo a esta'], iDownFirst: ['¡La máquina funciona!'],
      iDown: ['¡Primer prototipo en la mesa!'], youOpen: ['¡Quiero dibujar esa jugada!'], youDown: ['Qué mecanismo, {tu}'], iOne: ['Una pieza y vuela el invento'],
    } },
  },
};

// Voces de la Copa invertida: una noche de circo. Los personajes, con sus nombres, en app/skins.js.
// common: lo que dice cualquiera en este modo · cast: lo de cada uno, sumado a lo de su oficio (base.js)
export default {
  common: {
    hello: ['¡Pasen, que empieza la función!', 'Aquí se parte por lo difícil', 'Buena función, {tu}'],
    nextRound: ['Sigue la función', 'Lo más difícil ya pasó', 'Otro número, otra suerte'], last: ['Último acto, {tu}', 'Se viene el gran final'],
    youWonLast: ['Qué buen número hiciste, {tu}'], iWonLast: ['Ese número me salió redondo'], youLead: ['Los aplausos son para {tu}'], iLead: ['Hoy la función es mía'],
    think: ['Redoble de tambores…'], iDown: ['Y ahora, mi gran número'], youDown: ['¡Aplausos para {tu}!'], reshuffle: ['La función se alarga'], slow: ['El público te espera, {tu}'],
  },

  cast: {
    vincent: { lines: {
      hello: ['Nadie entra sin que yo lo vea'], think: ['Alumbro un poco y decido…'], iDraw: ['Falsa alarma'], iDownFirst: ['Abro la reja'], iDown: ['Llaves y cartas, a la mesa'],
      youOpen: ['¿Quién te dio las llaves, {tu}?'], youTake: ['Eso lo vi con mi farol'], iOne: ['Una vuelta más y cierro todo'],
    } },
    scarlett: { lines: {
      hello: ['Miren hacia arriba, por favor'], think: ['En el aire no hay apuro…'], iDraw: ['Se me escapó el trapecio'], iDownFirst: ['Triple salto y a la mesa'],
      iDown: ['Sin red, como siempre'], youOpen: ['Qué vuelo, {tu}'], youDown: ['Aterrizaje perfecto, {tu}'], iOne: ['Un giro más y saludo'],
    } },
    winston: { lines: {
      hello: ['¡Damas, caballeros y {tu}!'], think: ['El bigote me ayuda a pensar'], iDraw: ['Este número no lo anuncio'], iDownFirst: ['¡Se levanta el telón!'],
      iDown: ['¡Con ustedes, mis cartas!'], youOpen: ['¡Un debut memorable!'], youDown: ['¡Fuerte ese aplauso para {tu}!'], iOne: ['¡Y ahora, lo nunca visto!'],
    } },
    ruby: { lines: {
      hello: ['¡Cuidado, que quemo!'], think: ['Me hierve la cabeza…'], iDraw: ['¡Puro humo!'], iDownFirst: ['¡Enciendo la mesa!'], iDown: ['¡Fuego en la pista!'],
      youOpen: ['¡Me robaste la chispa, {tu}!'], youDown: ['¡Estás que ardes, {tu}!'], iOne: ['¡Queda una sola llama!'],
    } },
    charlie: { lines: {
      hello: ['¿Esta nariz combina conmigo?'], think: ['¿Dónde dejé mis zapatotes?'], iDraw: ['Me salió un pastelazo'], iDownFirst: ['¡Tropecé y me bajé!'],
      iDown: ['¡Ta-chán! ¿Lo hice bien?'], youOpen: ['¡Yo iba a hacer ese chiste!'], fedYou: ['Esa carta tiraba agua, ojo'], iOne: ['¿Dónde quedaron las demás?'],
    } },
    vivian: { lines: {
      hello: ['Un pie delante del otro'], think: ['No miro hacia abajo…'], iDraw: ['Me movió la cuerda'], iDownFirst: ['Crucé sin tambalear'], iDown: ['Equilibrio perfecto'],
      youOpen: ['Buen equilibrio, {tu}'], youDown: ['Ni un temblor, {tu}'], iOne: ['Un paso para la otra orilla'],
    } },
    damian: { lines: {
      hello: ['No te muevas, {tu}. Es broma'], think: ['Apunto, respiro…'], iDraw: ['Esta pasó rozando'], iDownFirst: ['Justo en el centro'], iDown: ['Lanzo y no fallo'],
      youOpen: ['Buena puntería, {tu}'], youDown: ['Diste en el blanco'], iOne: ['Me queda un cuchillo'],
    } },
    naomi: { lines: {
      hello: ['Shh… que ya empieza'], think: ['Empujo una pared invisible…'], iDraw: ['Imaginen aquí una lágrima'], iDownFirst: ['Abro un telón que no se ve'],
      iDown: ['Sin palabras: mis cartas'], youOpen: ['Te aplaudo en silencio, {tu}'], fedYou: ['Shh… no digas que era mía'], iOne: ['Lo digo con un solo dedo'],
    } },
    rusty: { lines: {
      hello: ['¡Bombo, platillo y cartas!'], think: ['Me falta una mano para pensar'], iDraw: ['¡Plop! Nota equivocada'], iDownFirst: ['¡Y entra el tambor!'],
      iDown: ['¡La banda completa soy yo!'], youOpen: ['¡Te ganaste un redoble, {tu}!'], youDown: ['¡Platillazo para {tu}!'], iOne: ['¡Falta el último bombazo!'],
    } },
    morgan: { lines: {
      hello: ['Las estrellas ya eligieron'], think: ['Consulto la luna un momento…'], iDraw: ['Mercurio anda en contra'], iDownFirst: ['Se alinearon los planetas'],
      iDown: ['Estaba en mi constelación'], youOpen: ['Hoy brilla tu estrella, {tu}'], youOne: ['Tu astro va en ascenso, cuidado'], iOne: ['Una carta como la luna: sola'],
    } },
    marcus: { lines: {
      hello: ['Levanto pesas y buenas cartas'], think: ['Pensar también cansa…'], iDraw: ['Muy liviana para mí'], iDownFirst: ['Las bajo con un solo dedo'],
      iDown: ['Doscientos kilos de juego'], youOpen: ['Tienes fuerza, {tu}'], youDown: ['Buen músculo, {tu}'], iOne: ['Una más y rompo la cadena'],
    } },
    ginger: { lines: {
      hello: ['Nada por aquí, nada por allá'], think: ['¿En qué manga la dejé?'], iDraw: ['Quería una paloma, no esto'], iDownFirst: ['¡Abracadabra!'],
      iDown: ['Y aparecen… sobre la mesa'], youOpen: ['¿Cuál es el truco, {tu}?'], fedYou: ['Era parte del truco'], iOne: ['Miren bien: va a desaparecer'],
    } },
    grace: { lines: {
      hello: ['Boletos en mano, por favor'], think: ['Un momentito, cuento el vuelto'], iDraw: ['Este boleto está vencido'], iDownFirst: ['¡Se abre la boletería!'],
      iDown: ['Entrada general, pasen'], youOpen: ['Primera fila para {tu}'], late: ['Te guardo el asiento, {tu}'], iOne: ['¡Queda el último boleto!'],
    } },
    audrey: { lines: {
      hello: ['Detrás del antifaz te observo'], think: ['¿Risa o reverencia?'], iDraw: ['Que nadie vea mi cara ahora'], iDownFirst: ['Una pirueta y ya está'],
      iDown: ['Me quito la máscara… casi'], youOpen: ['Te vi venir dando volteretas'], youTake: ['Mi antifaz no pierde detalle'], iOne: ['Una voltereta más y termino'],
    } },
    daisy: { lines: {
      hello: ['¡Suenan los cascabeles!'], think: ['¿Qué broma hago ahora?'], iDraw: ['¡Esta carta me hizo la broma!'], iDownFirst: ['¡Caíste, me bajé!'],
      iDown: ['¡Tilín, tilín, abajo!'], youOpen: ['¡Oye, la broma era mía!'], youDown: ['¡Te presto un cascabel, {tu}!'], iOne: ['¡Adivina qué escondo!'],
    } },
    johnny: { lines: {
      hello: ['Dentro del globo no se frena'], think: ['Doy otra vuelta y decido…'], iDraw: ['Patiné un poco'], iDownFirst: ['¡Acelero y entro al globo!'],
      iDown: ['¡Vuelta completa de cabeza!'], youOpen: ['¡Valiente, {tu}, valiente!'], youDown: ['Casco puesto, ¿no, {tu}?'], iOne: ['¡Falta el salto final!'],
    } },
    arthur: { lines: {
      hello: ['Había una vez una mesa…'], think: ['Y entonces… ¿qué pasó?'], iDraw: ['Página en blanco'], iDownFirst: ['Así empieza el cuento'], iDown: ['Colorín, colorado…'],
      youOpen: ['Buen comienzo de historia, {tu}'], youOne: ['Tu cuento ya casi termina'], iOne: ['Me queda la última página'],
    } },
    oliver: { lines: {
      hello: ['El loro también quiere jugar'], think: ['El loro dice que bote esta…'], iDraw: ['Ni el loro la quiere'], iDownFirst: ['¡El loro me sopló la jugada!'],
      iDown: ['¡Todos fuera de la jaula!'], youOpen: ['¡El loro quedó mudo, {tu}!'], fedYou: ['Esa la había mordido el mono'], iOne: ['¡Una para mí, una semilla al loro!'],
    } },
  },
};

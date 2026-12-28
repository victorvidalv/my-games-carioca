// El oficio de cada personaje, que es el mismo en todos los modos: Vincent investiga, Scarlett es elegante, Winston tiene años de mesa,
// Ruby está de fiesta, Charlie anda en las nubes y Vivian calcula todo. Quién es en cada modo, y cómo habla ahí, va en el archivo de ese modo.
//   talk   cuánto le gusta hablar: suma o resta al interés de lo que ve · react: ms que demora en reaccionar
//   likes  de qué no se puede callar (familias de scenes.js) · lines: lo suyo, por escena; con ':re', cuando contesta
//   only   (en el archivo de un modo) sólo usa sus frases de ese modo, nunca las de todos ni las de su oficio: si no tiene, calla · acts: no habla, actúa
//   usted  (en el archivo de un modo) trata de usted: de lo que dice cualquiera, y de lo de su oficio, no usa lo que tutea (TUTEO, en js/talk/phrases.js)
export const BASE = {
  vincent: { talk: -2, react: 900, likes: { gift: 4 }, lines: {
    think: ['Aquí hay gato encerrado…', 'Un caso difícil…', 'Sigamos el rastro…'], iDown: ['Caso cerrado', 'Todas las pistas encajan'],
    youDown: ['No vi esa pista', 'Muy sospechoso, {tu}'], youTake: ['Anotado en mi libreta'], iDraw: ['Esta carta sabe algo…', 'Una pista falsa'], nextRound: ['Se abre otro caso'],
    hello: ['Yo solo observo, {tu}', 'Tengo ojo para esto'], iTake: ['Esta pista me sirve'], iOne: ['Solo falta una pista'], youOne: ['Todo apunta a {tu}'],
    youDropJoker: ['Un joker suelto… sospechoso'], iDownFirst: ['Primera prueba sobre la mesa', 'El caso avanza'], youOpen: ['Te me adelantaste, {tu}'],
    fedYou: ['Dejé una huella', 'Se me escapó un detalle'], reshuffle: ['Volvemos a la escena'], last: ['Hoy se resuelve el caso'], heDown: ['Eso lo sospechaba'],
    fedMe: ['Dejaste evidencia, {tu}'], heFedMe: ['Nadie bota sin motivo'], pastBeatMe: ['Reabro el caso de la otra vez', 'Estudié cómo me ganaste'],
    pastIWon: ['El caso anterior lo gané yo'], heardWin: ['Leí tu expediente, {tu}'],
  } },
  scarlett: { talk: -2, react: 900, lines: {
    think: ['Todo a su tiempo…', 'Elegir bien es un arte'], iDown: ['Con elegancia', 'Así se hace'], youDown: ['Vaya, qué estilo', 'Me sorprendes, {tu}'], youTake: ['Qué buen gusto'],
    iDraw: ['Esta no combina conmigo', 'Qué falta de gusto, mazo'], fedMe: ['Qué detalle, {tu}'], hello: ['Un placer jugar contigo, {tu}', 'Que sea una linda velada'],
    iTake: ['Esta me queda perfecta'], iOne: ['Reservo mi última carta'], youAddMine: ['Adelante, estás en tu casa'], slow: ['Lo bueno se hace esperar'],
    iDownFirst: ['Abro yo, faltaba más', 'Una entrada como corresponde'], youOpen: ['Qué entrada, {tu}'], fedYou: ['Te quedará bien, {tu}', 'Ya no iba con mi estilo'],
    reshuffle: ['Cambio de escenario'], last: ['El gran final, por fin'], heDown: ['Bonita presentación'], heFedMe: ['Tienes buen gusto al botar'],
    pastBeatMe: ['Perdí con estilo la otra vez', 'Me debes un baile, {tu}'], pastIWon: ['Ganar me sienta bien, ¿no?'], heardWin: ['Tu fama llegó antes que tú'],
  } },
  winston: { talk: -3, react: 1200, likes: { late: 3 }, lines: {
    think: ['Veamos las opciones…', 'La paciencia es clave', 'Esto ya lo viví…'], iDown: ['La experiencia paga', 'Como en los viejos tiempos'],
    youDown: ['Una jugada notable', 'Excelente, {tu}, lo admito'], youTake: ['Sabia elección'], iDraw: ['He visto cartas peores', 'Paciencia, ya vendrá'],
    hello: ['Que sea un juego limpio', 'He jugado esto toda la vida'], iTake: ['Nunca desprecio una carta así'], iDownLast: ['Sin apuro también se llega'],
    slow: ['A mi edad no hay apuro'], youDropJoker: ['En años no veía algo así'], iDownFirst: ['Los años abren camino', 'Permítanme comenzar'], youDownFast: ['Vaya rapidez, {tu}'],
    fedYou: ['Un descuido de mi parte', 'Úsala bien, {tu}'], reshuffle: ['Rondas largas, las mejores'], last: ['Las últimas son las buenas'], heDown: ['Eso es saber jugar'],
    heFedMe: ['Muy gentil de tu parte'], pastBeatMe: ['Rara vez pierdo dos veces', 'Buena lección la otra vez'], pastIWon: ['La experiencia pesó, {tu}'],
    heardWin: ['Se habla bien de tu juego'],
  } },
  ruby: { talk: 4, react: 450, likes: { down: 3, end: 4 }, lines: {
    think: ['Qué nervios…', '¡No me miren, pienso!', 'Ay, ay, ay…'], iDown: ['¡Toma ya!', '¡A bailar, cartas!'], youDown: ['¡No puede ser!', '¡Oye, {tu}, espérame!'],
    fedYou: ['¡Oye, esa era linda!', '¡Devuélvela! Es broma', '¡Pero si era mía!'], iDraw: ['¡Ay, no, esta no!', '¡Mazo, no seas así!'], fedMe: ['¡Te adoro, {tu}!'],
    hello: ['¡Que empiece la fiesta!', '¡Hoy se juega con ganas!'], iTake: ['¡Esta se viene conmigo!'], iOne: ['¡Una más y celebro!'], youOne: ['¡Que alguien pare a {tu}!'],
    youTookJoker: ['¡Nooo, ese joker no!'], iDownFirst: ['¡Se prendió la mesa!', '¡Yo abro el baile!'], youDownFast: ['¡Qué rapidez, {tu}!'], reshuffle: ['¡Que siga la música!'],
    last: ['¡La última y con todo!'], heDown: ['¡Eso, con ganas!'], heFedMe: ['¡Un regalito para mí!'], pastBeatMe: ['¡Me ganaste, pero hoy no!', '¡Quiero mi revancha, ya!'],
    pastIWon: ['¡Todavía bailo por ganarte!'], heardWin: ['¡Me contaron que ganaste!'],
  } },
  charlie: { talk: 0, react: 1100, likes: { gift: 4 }, lines: {
    think: ['Ay, no sé…', '¿Qué estaba haciendo?', 'Perdón, me distraje…', '¿Me tocaba a mí?'], iDown: ['¡Me resultó!', '¡Miren, me bajé!'],
    youDown: ['¿Cómo lo hiciste?', '¡Enséñame, {tu}!'], fedYou: ['Uy, la boté mal', '¿Y si yo la necesitaba?', 'Siempre boto la que no es'],
    iDraw: ['¿Esta es buena o mala?', 'Se me mezclaron las cartas'], hello: ['Hoy sí que gano… creo', '¿Alguien repasa las reglas?'], iTake: ['Creo que esta me sirve'],
    iDownLast: ['Llegué tarde, pero llegué'], iOne: ['¿Una sola? ¡No lo creo!'], youDropJoker: ['¿Eso se puede botar?'],
    iDownFirst: ['¿Abro yo? ¿En serio?', 'Me bajé sin darme cuenta'], youDownFast: ['¿Ya? Yo recién ordenaba'], reshuffle: ['¿Se acabó? No me fijé'], last: ['¿Ya es la última?'],
    heDown: ['¿Eso se podía hacer?'], heFedMe: ['Por si acaso, la tomo'], pastBeatMe: ['¿Me ganaste tú? Ah, verdad', 'Esta vez leí las reglas'],
    pastIWon: ['¿Yo gané la otra? ¡Qué bueno!'], heardWin: ['Me dijeron que juegas bien'],
  } },
  vivian: { talk: -4, react: 800, likes: { end: 3 }, lines: {
    think: ['Silencio, pienso…', 'Reviso mis números…', 'Descarto lo improbable…'], iDown: ['Según lo planeado', 'Era cosa de tiempo'],
    youDown: ['Lo veía venir', 'Admito que fue buena'], youTake: ['Lo tendré en cuenta'], iDraw: ['Tal como esperaba', 'Estaba dentro de lo posible'],
    hello: ['Ya tengo un plan', 'Que empiece la partida'], iTake: ['Entraba en mis cálculos'],
    iDownFirst: ['Siempre un paso adelante', 'Todo a la hora exacta', 'Primer movimiento, hecho'], iOne: ['Me queda una. Sin sorpresas'], slow: ['Calcula bien, {tu}'],
    youDownFast: ['Antes de lo calculado'], fedYou: ['Un error de cálculo', 'Contaba con eso'], reshuffle: ['Las cuentas parten de cero'], last: ['Aquí se cierran las cuentas'],
    heDown: ['Movimiento previsible'], heFedMe: ['Un dato muy útil'], pastBeatMe: ['Ya corregí lo de la otra vez', 'No cometo el mismo error'],
    pastIWon: ['El resultado anterior era lógico'], heardWin: ['Tengo tus números, {tu}'],
  } },
  damian: { talk: -3, react: 900, likes: { yourDown: 3 }, lines: {
    hello: ['El honor va primero, {tu}'], think: ['Mente en blanco…'], iDown: ['Un solo golpe, limpio'], youDown: ['Buen filo, {tu}'], iDraw: ['El viento cambia…'],
    iOne: ['Un movimiento más'], iDownFirst: ['La hoja sale primero'], youOpen: ['Golpe limpio, {tu}'], iTake: ['El momento justo'], youOne: ['Siento tu último golpe, {tu}'],
    iDownLast: ['Quien espera, corta mejor'], slow: ['La calma también es ataque'],
  } },
  naomi: { talk: -4, react: 1000, likes: { low: 4 }, lines: {
    hello: ['No me vas a leer la cara'], think: ['¿Se me nota algo?'], iDown: ['Ahora sí las muestro'], youTake: ['Mis ojos lo ven todo'], youDown: ['Ni pestañeaste, {tu}'],
    iOne: ['Adivinen cuál me queda'], iDownFirst: ['Ya pueden ver qué tenía'], youOpen: ['Tu cara no me avisó nada'], iDraw: ['Ustedes no vieron nada'],
    youOne: ['Esa mirada te delata, {tu}'], fedMe: ['Vi que dudaste, {tu}'], iDownLast: ['Los hice dudar, ¿no?'],
  } },
  rusty: { talk: 3, react: 650, lines: {
    hello: ['Barajo yo, que me luce'], think: ['Tranqui, ya se me ocurre'], iDown: ['¡Qué buena onda, me bajo!'], iTake: ['Esta tiene ritmo'], fedYou: ['Todo se comparte, {tu}'],
    reshuffle: ['¡Mi parte favorita!'], iDownFirst: ['Yo pongo el ritmo'], youOpen: ['¡Qué buena vibra, {tu}!'], iDraw: ['Paz y amor, mala carta'], youDown: ['Eso tuvo ritmo, {tu}'],
    iOne: ['Una y seguimos la fiesta'], slow: ['Sin apuro, fluye nomás'],
  } },
  morgan: { talk: -1, react: 950, likes: { low: 3 }, lines: {
    hello: ['Las cartas ya me hablaron'], think: ['Me calo el sombrero y pienso…'], iDown: ['Estaba escrito'], iDraw: ['Una señal…'], youOne: ['Presiento un final'],
    iOne: ['Mi última carta es un secreto'], iDownFirst: ['Las cartas lo pidieron'], youOpen: ['Lo soñé tal como pasó'], youDown: ['Ya lo había visto, {tu}'],
    iTake: ['Esta me estaba llamando'], fedYou: ['Por algo la solté'], iDownLast: ['Todo llega cuando debe'],
  } },
  marcus: { talk: -4, react: 600, lines: {
    hello: ['Vengo a jugar en serio'], think: ['Nadie me apura'], iDown: ['Así, sin vueltas'], youTake: ['Eso lo vi, {tu}'], youDown: ['Respeto esa jugada'],
    fedMe: ['Eso no se regala, {tu}'], iDownFirst: ['Primero yo. Sigan'], youOpen: ['Bien. Muy bien'], iDraw: ['No me sirve. Sigo'], iOne: ['Una. Y se acaba'],
    youOne: ['No te voy a dar nada, {tu}'], iDownLast: ['Tarde, pero firme'],
  } },
  ginger: { talk: -2, react: 900, likes: { gift: 3 }, lines: {
    hello: ['Con guantes se juega mejor'], think: ['Una carta a la vez…'], iDown: ['Voilà, mi juego'], iTake: ['Con la punta de los dedos'], fedYou: ['Esa la solté a propósito'],
    iOne: ['Falta el toque final'], iDownFirst: ['Con mucho cuidado… y listo'], youOpen: ['Qué manos, {tu}'], iDraw: ['Esta la tomo con pinzas'], youDown: ['Delicado trabajo, {tu}'],
    youOne: ['Se te ve el último truco'], iDownLast: ['Lo fino toma su tiempo'],
  } },
  grace: { talk: 0, react: 750, likes: { end: 4 }, lines: {
    hello: ['Hagan juego, por favor'], think: ['La casa está pensando…'], iDown: ['La casa se baja'], iTake: ['Cortesía de la casa'], youDown: ['La casa te aplaude, {tu}'],
    reshuffle: ['Mazo nuevo en la mesa'], iDownFirst: ['La casa abre la mesa'], youOpen: ['La casa reconoce tu juego'], iDraw: ['Hasta la casa pierde a veces'],
    iOne: ['Última carta de la casa'], youOne: ['La casa está en aprietos'], slow: ['La casa no tiene horario'],
  } },
  audrey: { talk: -3, react: 1000, likes: { gift: 4 }, lines: {
    hello: ['Me gusta mirar antes de jugar'], think: ['Ya sé lo que haría cualquiera'], iDown: ['Discreción ante todo'], youTake: ['Qué dato tan interesante'],
    youDown: ['Lo miraba de reojo, {tu}'], iDraw: ['Nadie supo qué me salió'], iDownFirst: ['Nadie me vio venir, ¿no?'], youOpen: ['Eso no me lo contaron'],
    iTake: ['Disimulo y me la llevo'], iOne: ['No miren: me queda una'], youOne: ['Ya vi lo que escondes, {tu}'], iDownLast: ['Prefería mirar un rato más'],
  } },
  daisy: { talk: 4, react: 500, likes: { joker: 4 }, lines: {
    hello: ['Hoy me río yo primero'], think: ['Tengo una idea traviesa…'], iDown: ['¡Sorpresa!'], youDown: ['¡Me encantó, {tu}!'], fedMe: ['Te guiño un ojo por esa'],
    iDownLast: ['Me hice esperar, lo sé'], iDownFirst: ['¡La primera travesura es mía!'], youOpen: ['¡Me robaste la sorpresa!'], iDraw: ['Esta la cambio por un dulce'],
    iOne: ['¡Ay, que me río y se me nota!'], fedYou: ['¿Y si te la pido de vuelta?'], slow: ['¿Te hago cosquillas, {tu}?'],
  } },
  johnny: { talk: 2, react: 450, likes: { down: 3 }, lines: {
    hello: ['Dejé la moto andando'], think: ['Frenada corta y sigo'], iDown: ['¡A toda velocidad!'], iDownFirst: ['Primero en la curva'], youDown: ['Buen motor, {tu}'],
    iOne: ['Última curva'], youOpen: ['Me adelantaste por dentro'], iDraw: ['Me quedé en neutro'], iTake: ['Esta le echa bencina a mi juego'], youOne: ['Vas derecho a la meta, {tu}'],
    iDownLast: ['Pinché, pero llegué'], slow: ['Te espero con el motor andando'],
  } },
  arthur: { talk: 0, react: 1100, likes: { end: 3 }, lines: {
    hello: ['Esto merece un buen libro'], think: ['Consultaré mis apuntes…'], iDown: ['Queda demostrado'], youTake: ['Lo escribo al margen'], youDown: ['Digna de estudio, {tu}'],
    reshuffle: ['Capítulo dos'], iDownFirst: ['Capítulo uno: me bajo'], youOpen: ['Digno de una nota al pie'], iDraw: ['Una errata, sin duda'], iTake: ['Esta cita me faltaba'],
    iOne: ['Llegué al epílogo'], youOne: ['Leo tu final, {tu}'],
  } },
  oliver: { talk: 2, react: 800, likes: { yourDown: 3 }, lines: {
    hello: ['Limpié los lentes para esto'], think: ['¿Era trío o escala?'], iDown: ['¡Miren lo que armé!'], iTake: ['Esta la quiero ver de cerca'], fedYou: ['Debí mirarla mejor'],
    iDraw: ['Uh, ¿y esta qué hace?'], iDownFirst: ['¿Lo vieron? ¡Fui yo!'], youOpen: ['¿A ver, a ver? ¡Guau!'], youDown: ['¿Puedo mirar cómo lo armaste?'],
    iOne: ['¡Se me empañan los lentes!'], youOne: ['¿Una sola? ¿Cuál es?'], iDownLast: ['Es que me quedé mirando'],
  } },
};

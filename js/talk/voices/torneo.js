// Voces de la Copa: a bordo de un transatlántico de los años veinte. Los personajes, con sus nombres, en app/skins.js.
// common: lo que dice cualquiera en este modo · cast: lo de cada uno, sumado a lo de su oficio (base.js) · chats: charlas de relleno
const IDLE = { family: 'chat', familyMax: 1, max: 1, weight: 42, when: { on: 'turn', actor: 'other', crowd: true } };

export default {
  common: {
    hello: ['Bienvenidos a bordo', 'Zarpamos, {tu}. Buena suerte', 'Esta copa viaja conmigo'], nextRound: ['Otro punto en juego', 'Seguimos navegando', 'Mar en calma, buenas cartas'],
    last: ['Último punto y a puerto', 'Ya se ve el puerto, {tu}'], youWonLast: ['Punto para ti, {tu}. Ya verás'], iWonLast: ['Ese punto fue mío'], youLead: ['La copa te sonríe, {tu}'],
    iLead: ['Ya le hice espacio a la copa'], think: ['Que no se mueva el barco…'], iDown: ['Anclo aquí mis cartas'], youDown: ['Buen rumbo, {tu}'],
    reshuffle: ['Este viaje va para largo'], slow: ['El barco no se va, {tu}'],
  },

  // Sólo con la mesa en silencio hace rato, y nunca en el turno de la persona. Son las únicas frases que nombran a alguien: por eso van atadas a quienes participan.
  chats: [
    { ...IDLE, id: 'chat-hat', as: 'ruby', with: 'scarlett', lines: ['Edmund, ¿duermes con sombrero?'], answers: [{ as: 'scarlett', lines: ['Solo en alta mar'] }] },
    { ...IDLE, id: 'chat-tip', as: 'charlie', with: 'scarlett', lines: ['Edmund, me debe tres propinas'], answers: [{ as: 'scarlett', lines: ['Las llevo en el otro frac'] }] },
    { ...IDLE, id: 'chat-floor', as: 'scarlett', with: 'charlie', lines: ['Toby, ¿no te buscan arriba?'], answers: [{ as: 'charlie', lines: ['Por eso estoy abajo'] }] },
    { ...IDLE, id: 'chat-dance', as: 'ruby', with: 'charlie', lines: ['Toby, deja de mover la pierna'], answers: [{ as: 'charlie', lines: ['Es el barco, lo juro'] }] },
    { ...IDLE, id: 'chat-band', as: 'scarlett', with: 'ruby', lines: ['Hattie, estás tarareando'], answers: [{ as: 'ruby', lines: ['¡Estoy contando cartas!'] }] },
  ],

  cast: {
    vincent: { lines: {
      hello: ['Mi lupa y yo saludamos'], think: ['Hay una huella en esta carta…'], iDraw: ['La miro con lupa… nada'], iDownFirst: ['El misterio del salón, resuelto'],
      iDown: ['Aquí están las pruebas'], youOpen: ['Elemental, {tu}. Bien hecho'], youDown: ['Tus cartas tienen coartada'], iOne: ['Un cabo suelto y cierro el caso'],
    } },
    // Edmund: caballero de sombrero de copa. Seco, cortés hasta para quejarse. Habla poco y nunca grita.
    scarlett: { talk: -4, react: 950, likes: { gift: 4, end: 4 }, lines: {
      hello: ['Me quito el sombrero, {tu}', 'Buenas noches. Vengo a ganar', 'Guantes fuera. Empecemos'], think: ['Un caballero no se apura…'], iDraw: ['Esta no va con mi corbatín'],
      iDownFirst: ['Con su permiso, abro el baile', 'Con su permiso. O sin él', 'Así se pone una mesa'], iDown: ['De etiqueta y sobre la mesa'],
      youOpen: ['Sombrero arriba por {tu}', 'Abre {tu}. Yo iba a hacerlo', 'Qué entrada. Me pongo de pie'],
      fedYou: ['Un obsequio, por supuesto', 'Se me cayó. Fue el guante', 'Un caballero no pide devolución'],
      iOne: ['Una carta y pido mi abrigo', 'Vayan pidiendo mi carruaje', 'Me queda una. Y muy buen ver'], boast: ['Esta la cierro yo, con permiso', 'Reservo esta ronda a mi nombre'],
      fedYouAgain: ['Van {veces}. Te enviaré la cuenta', '{veces} obsequios. Sin tarjeta'], heFedYou: ['{otro}, un poco de recato', 'Qué generosidad, {otro}. Basta'],
      fedMeAgain: ['Van {veces}. Me haces sonrojar', 'Otra atención tuya. Agradecido'], 'heDroppedJoker:re': ['Un lapsus. Cambiemos de tema', 'Creí que era mi retrato'],
      downFedByMe: ['Y encima, con mi carta', 'Financié tu bajada, {tu}'], youDownFast: ['Ni alcancé a colgar el abrigo', 'Qué prisa. ¿Hay un incendio?'],
      youDownBefore: ['Correcto. Dolorosamente correcto', 'Lo apruebo entre dientes'], iDownLast: ['Un caballero llega último', 'Me esperaban, supongo'],
      youOne: ['Una carta. Se me torció el moño', 'Retiro todo lo amable que dije'], iOneStuck: ['{veces} vueltas. Qué falta de tacto'],
      stuck: ['{pts}. Descuéntenlo de mi honor', '{pts} puntos. Me retiro al bar'], soClose: ['A una carta. Qué vulgaridad', 'Me quedaba una. Una, {tu}'],
      iWonFirst: ['Al fin, un poco de justicia', 'Mi primera. Brindaré sin apuro'], iWonAgain: ['Van {veces}. Pierdo la modestia'], youWonAgain: ['Van {veces}. Me como el sombrero'],
      youWon: ['Aplaudo con un solo guante', 'Bien cerrada. Lo digo una vez'], boastLost: ['Cancelo mi reserva de la ronda'], boastPaid: ['La tenía reservada, ¿recuerdan?'],
      'hello:re': ['Primero siéntate derecho, {otro}'], 'heFedYou:re': ['Nobleza obliga', 'Fue un gesto. No un hábito'], 'downFedByOther:re': ['Asumo la culpa y el ridículo'],
      'stuck:re': ['Con la frente en alto, {otro}'], 'fedYouAgain:re': ['La caridad empieza en casa'], 'iWonFirst:re': ['Enhorabuena. No lo repitas'],
      'youWonAgain:re': ['Sospecho del crupier'], 'boast:re': ['La modestia, {otro}, es gratis'], 'boastLost:re': ['Conservo el testimonio, {otro}'],
    } },
    winston: { lines: {
      hello: ['Acércate, que te vea bien'], think: ['¿Dónde dejé mis impertinentes?'], iDraw: ['En mis tiempos salían mejores'], iDownFirst: ['Las damas primero, querido salón'],
      iDown: ['Perlas y buenas cartas'], youOpen: ['Qué juventud tan decidida'], youDown: ['Te felicito, tesoro'], iOne: ['Una sola, y sin mis lentes'],
    } },
    // Hattie: bailarina de charlestón. Todo lo celebra o lo sufre en voz alta. Se pica rápido y se le pasa igual.
    ruby: { talk: 4, react: 450, likes: { down: 5, end: 5, low: 3 }, lines: {
      hello: ['¡Que suene el charlestón!', '¡Por fin! Me aburría la orquesta', '¡Hoy se baila sobre la mesa!'], think: ['¡Un, dos, tres… y esta!'],
      iDraw: ['¡Esta desafina toda la banda!'], iDownFirst: ['¡Abro la pista!', '¡Se abre la pista!', '¿Quién baila conmigo?'], iDown: ['¡Flecos, plumas y cartas!'],
      youOpen: ['¡Eso es entrar con ritmo!', '¡Me robaste la entrada, {tu}!', '¡Ese paso era mío!'], youDown: ['¡Baila, {tu}, baila!'],
      iOne: ['¡Un paso más y hay ovación!', '¡Una! ¡Redoble, por favor!', '¡Me queda una y no aguanto!'], boast: ['¡Esta es mía o me tiro al mar!', '¡Guarden el champán, es mía!'],
      fedYou: ['¡Nooo! ¡Esa no!', '¡Devuélvela y no digo nada!'], fedYouAgain: ['¡{veces}! ¡Soy un kiosco!', '¡Van {veces}! ¡Esto es un robo!'],
      heFedYou: ['¡{otro}! ¡Que ya van {veces}!', '¿De qué lado estás, {otro}?'], 'heFedYou:re': ['¡Estoy de tu lado, lo juro!', '¡Fue sin querer queriendo!'],
      'heDroppedJoker:re': ['¡Se me resbaló con el baile!', '¡No quiero hablar de eso!'], downFedByMe: ['¡Con MI carta! ¡La mía!', '¡Yo te bajé, prácticamente!'],
      youDownFast: ['¡Si no ha empezado la música!', '¡Eso es un asalto, {tu}!'], youDownBefore: ['¡Ay, y yo con este desastre!', '¡Te odio con cariño, {tu}!'],
      iDownLast: ['¡La estrella entra al final!', '¡Ya, ya, no empujen!'], youOne: ['¡Que nadie bote nada bonito!', '¡Una! ¡No me lo digas!'],
      iOneStuck: ['¡{veces} vueltas! ¡Suéltame, carta!'], stuck: ['¡{pts}! ¡Que apaguen la luz!', '¡{pts} puntos! ¡Qué papelón!'],
      soClose: ['¡UNA me quedaba! ¡Una!', '¡No! ¡Pero si ya iba, ya iba!'], iWonFirst: ['¡Mía! ¡Por fin una mía!', '¡Que toque la banda!'], iWonAgain: ['¡{veces}! ¡Estoy imparable!'],
      youWonAgain: ['¡Van {veces}! ¡Me tiro por la borda!'], youWon: ['¡Bah! Yo estaba bailando', '¡Revancha! ¡Ahora mismo!'], boastLost: ['¿Mía? Era una forma de hablar'],
      boastPaid: ['¡Descorchen, que era mía!'], 'hello:re': ['¡Uy, {otro}, qué solemne!'], 'downFedByOther:re': ['¡Yo qué sabía! ¡Avisen!'],
      'stuck:re': ['¡Eso es una mudanza, {otro}!'], 'fedYouAgain:re': ['¡{otro}, cierra esa mano!'], 'iWonFirst:re': ['¡Bravo, {otro}! Ya, siéntate'],
      'youWonAgain:re': ['¡Yo escondo el mazo!'], 'boast:re': ['¡Ja! Haz fila, {otro}'], 'boastLost:re': ['¡Que lo dijo, lo dijo!'],
    } },
    // Toby: el botones del hotel flotante. Se distrae, se disculpa y pregunta. A veces acierta sin querer.
    charlie: { talk: 0, react: 1200, likes: { gift: 5, down: 2 }, lines: {
      hello: ['¿Le subo las maletas, {tu}?', '¿Aquí era lo de las cartas?', 'Tengo libre hasta la cena'], think: ['¿Era el piso tres o tres tríos?'],
      iDraw: ['Ay, esta era de otra habitación'], iDownFirst: ['¿Toqué el timbre correcto?', '¿Fui yo? ¿Primero? ¿Seguro?', 'Que alguien revise, por si acaso'],
      iDown: ['¡Servicio a la mesa!'], youOpen: ['¿Le abro la puerta también?', '¿Ya se puede bajar uno?', 'Yo estaba mirando el mar, perdón'],
      fedYou: ['¿Eso cuenta como propina?', 'Ay. ¿Esa servía?', 'La boté y sentí algo raro'],
      iOne: ['¡Una y termina mi turno!', '¡Una! ¿Ahora qué se hace?', 'Me queda una. No me empujen'], boast: ['Esta la gano. Me lo dijo mamá', 'Hoy cierro yo. ¿Se dice así?'],
      fedYouAgain: ['¿{veces} ya? ¿Y la propina?', 'Van {veces}. Soy muy servicial'], heFedYou: ['{otro}, eso lo hago yo gratis', '¿Y a mí por qué no, {otro}?'],
      'heFedYou:re': ['¡Perdón, es la costumbre!', '¿No había que repartir?'], 'heDroppedJoker:re': ['¿El de sombrerito servía?', 'Pensé que era publicidad'],
      downFedByMe: ['¡La que faltaba la subí yo!'], youDownFast: ['¿Ya? Yo recién las ordeno', 'Pero si no he subido ni una'],
      youDownBefore: ['¿Cuándo pasó eso?', 'Me distraje un segundo, ¡uno!'], iDownLast: ['Perdón, me tocó la escalera', 'Ya llegué. ¿Qué piso es?'],
      youOne: ['¿Una? ¿Y yo con todo esto?', 'Que nadie llame al ascensor'], stuck: ['{pts}… ¿eso es mucho?', '{pts}. Y todas pesaban, lo juro'],
      soClose: ['¡Tenía una! ¡Una, en serio!', 'Ya iba a cerrar. Lo ensayé'], iWonFirst: ['¡Gané! ¿Gané? ¡Gané!', 'Que alguien le avise a mi mamá'],
      iWonAgain: ['¿{veces}? Debe ser un error'], youWonAgain: ['Van {veces}. ¿Enseñas a domicilio?'], youWon: ['¿Ya terminó? Iba tan bien', 'Yo creía que faltaba un piso'],
      boastLost: ['Debí tocar madera primero'], boastPaid: ['¡Lo dije y salió! ¡Salió!'], 'hello:re': ['¿Yo reparto o llevo maletas?'], 'downFedByOther:re': ['¿Fue la mía? Ay, no'],
      'stuck:re': ['¿Te ayudo a cargarlas, {otro}?'], 'fedYouAgain:re': ['Uf, por fin no fui yo'], 'iWonFirst:re': ['¿Me firmas la servilleta?'],
      'youWonAgain:re': ['¿Se puede pedir cambio de mesa?'], 'boast:re': ['¿Se puede reservar, {otro}?'], 'boastLost:re': ['¡Eso sí lo escuché, {otro}!'],
    } },
    vivian: { lines: {
      hello: ['Rumbo fijado, {tu}'], think: ['Corrijo dos grados el rumbo…'], iDraw: ['No figura en la bitácora'], iDownFirst: ['Maniobra completada'],
      iDown: ['Puntual, como este barco'], youOpen: ['Queda anotado en la bitácora'], youDown: ['Maniobra correcta, {tu}'], iOne: ['Una milla para llegar a puerto'],
    } },
    damian: { lines: {
      hello: ['En guardia, {tu}. Con cortesía'], think: ['Paro, respondo… o espero'], iDraw: ['Una finta del mazo'], iDownFirst: ['¡Primer toque!'], iDown: ['Touché, si me permiten'],
      youOpen: ['Tocado. Buen toque, {tu}'], youDown: ['Qué limpia tu técnica'], iOne: ['Queda un toque para el asalto'],
    } },
    naomi: { lines: {
      hello: ['Sonrío, pero no diré por qué'], think: ['El té se toma sin apuro…'], iDraw: ['Podría ser buena… o no'], iDownFirst: ['Se abre el abanico'],
      iDown: ['Ya no tengo nada que ocultar'], youOpen: ['Ni un gesto te delató'], fedYou: ['¿Seguro que querías esa?'], iOne: ['Mírame bien: ¿cuál será?'],
    } },
    rusty: { lines: {
      hello: ['¡Y uno, y dos, y a jugar!'], think: ['Improviso, como en el jazz…'], iDraw: ['Una nota falsa, qué más da'], iDownFirst: ['¡La orquesta abre el baile!'],
      iDown: ['¡Entran los metales!'], youOpen: ['¡Qué solo te mandaste, {tu}!'], youDown: ['Eso sonó afinado, {tu}'], iOne: ['Una nota y termina el tema'],
    } },
    morgan: { lines: {
      hello: ['La pluma apunta hacia ti, {tu}'], think: ['Las hojas del té no mienten…'], iDraw: ['Esta la soñé anoche'], iDownFirst: ['Lo vi en la bola de cristal'],
      iDown: ['El destino baja conmigo'], youOpen: ['Tu aura me lo había dicho'], youOne: ['Veo una puerta que se cierra'], iOne: ['Una carta… y ya sé el final'],
    } },
    marcus: { lines: {
      hello: ['Suena la campana, {tu}'], think: ['Guardia arriba y pienso…'], iDraw: ['Golpe al aire'], iDownFirst: ['Pego primero'], iDown: ['Gancho a la mesa'],
      youOpen: ['Buen derechazo, {tu}'], youDown: ['Aguantas bien los asaltos'], iOne: ['Un golpe y es nocaut'],
    } },
    ginger: { lines: {
      hello: ['Su mesa está lista, {tu}'], think: ['¿Qué recomienda la casa?'], iDraw: ['Este plato no lo pedí'], iDownFirst: ['El primer plato está servido'], iDown: ['Bon appétit'],
      youOpen: ['Mis respetos al chef, {tu}'], fedYou: ['Que lo disfrute'], iOne: ['Solo falta el postre'],
    } },
    grace: { lines: {
      hello: ['Se abren las apuestas'], think: ['No va más… casi'], iDraw: ['Hoy la ruleta no me quiere'], iDownFirst: ['La banca abre la mesa'], iDown: ['Pago con cartas'],
      youOpen: ['Pleno para {tu}'], youDown: ['La banca paga, {tu}'], iOne: ['Última ficha en juego'],
    } },
    audrey: { lines: {
      hello: ['Tú no me has visto, {tu}'], think: ['Descifro el mensaje…'], iDraw: ['Este código no me sirve'], iDownFirst: ['Operación en marcha'], iDown: ['Se levanta el secreto'],
      youOpen: ['Eso no venía en mi informe'], youTake: ['Informaré de esto'], iOne: ['Una carta y desaparezco'],
    } },
    daisy: { lines: {
      hello: ['Saco yo, ¡atención!'], think: ['¿Volea o fondo de cancha?'], iDraw: ['Uy, esa se fue afuera'], iDownFirst: ['¡Punto de saque!'], iDown: ['¡Dentro, dentro!'],
      youOpen: ['¡Qué saque, {tu}!'], youDown: ['¡Buena devolución, {tu}!'], iOne: ['¡Punto de partido para mí!'],
    } },
    johnny: { lines: {
      hello: ['Motores listos, {tu}'], think: ['Limpio las antiparras y sigo'], iDraw: ['Piedra en el camino'], iDownFirst: ['¡Adelanto por fuera!'], iDown: ['¡A fondo, sin frenos!'],
      youOpen: ['¡Me pasaste en la recta, {tu}!'], youDown: ['Así se toma una curva'], iOne: ['Ya veo la bandera a cuadros'],
    } },
    arthur: { lines: {
      hello: ['Comienza la expedición'], think: ['Esto lo vi en una tumba…'], iDraw: ['Una pieza sin valor histórico'], iDownFirst: ['¡Un hallazgo sobre la mesa!'],
      iDown: ['Directo al museo'], youOpen: ['Excavaste bien, {tu}'], fedYou: ['Regalé una reliquia'], iOne: ['Falta una pieza del mosaico'],
    } },
    oliver: { lines: {
      hello: ['Traje mi cuaderno de cálculos'], think: ['Si llevo dos y saco una…'], iDraw: ['Eso no estaba en la fórmula'], iDownFirst: ['¡La ecuación resultó!'],
      iDown: ['Lo que se quería demostrar'], youOpen: ['¿Qué probabilidad había de eso?'], youDown: ['Buen teorema, {tu}'], iOne: ['¡Doce menos once, queda una!'],
    } },
  },
};

// Lo que Tessa conversa en la mesa cuando es la pareja, los sábados y en la llamada: de su mano, de cada carta que pasa y de lo que se le ocurra. Las escenas están en js/modes/parejas/talk/tessa.js; el número de carta va del 1, el as, al 13, el rey, y las pintas son picas, corazones, tréboles y diamantes.
//   escena: { id: [frase, cara] }   (el audio, voice/y-<id>.m4a)
// Reglas: que sea cierto justo cuando se oye, sin nombres, sin decir qué jugar ni qué tiene un rival, y entera: cabe hasta en 75 letras. Lo demás que dice como pareja está en partner.js.
export const TABLE = {
  // Al recibir las cartas
  startJoker: {
    'me-toco-un': ['¡Me tocó un joker! Cara normal, Tessa. Cara normal.', 'silencio'],
    'parto-con-un': ['Parto con un joker. Hoy me quiere el mazo.', 'bravo'],
  },
  startGood: {
    'mira-que-mano': ['Mira qué mano me tocó. Bueno, no mires. ¡Pero qué mano!', 'asombro'],
    'vengo-casi-armada': ['Vengo casi armada desde el reparto. Esto no me pasa nunca.', 'bravo'],
  },
  startBad: {
    'tantas-cartas-y': ['Tantas cartas, y ninguna se conoce con la otra.', 'unas'],
    'esta-mano-es': ['Esta mano es una ensalada.', 'ojos'],
  },
  // Cuánto le falta para bajarse
  near2: {
    'me-faltan-dos': ['Me faltan dos cartas. Voy bien, voy bien.', 'dedos'],
    'dos-cartas-mas': ['Dos cartas más y me bajo.', 'confio'],
  },
  near1: {
    'me-falta-una': ['Me falta una. ¡Una sola carta!', 'dedos'],
    'estoy-a-una': ['Estoy a una carta de bajarme. Ya ni parpadeo.', 'ojos'],
  },
  'needRank-1': { 'un-as-y': ['Un as, y me bajo. ¿Dónde se meten los ases?', 'dedos'] },
  'needRank-7': { 'me-falta-un': ['Me falta un siete. Uno. No pido más.', 'dedos'] },
  'needRank-12': { 'me-falta-una-reina': ['Me falta una reina. Ya le tengo la silla lista.', 'confio'] },
  'needRank-13': { 'me-falta-un-rey': ['Me falta un rey. De los de la baraja, eso sí.', 'confio'] },
  'needSuit-1': { 'me-falta-un-corazon': ['Me falta un corazón. Dicho así, suena tristísimo.', 'respira'] },
  'needSuit-2': { 'busco-un-trebol': ['Busco un trébol. Nunca había buscado uno con tantas ganas.', 'dedos'] },
  // Su mano, y lo que le sale del mazo
  'pair-4': { 'tengo-dos-cuatros': ['Tengo dos cuatros esperando al tercero. Se está haciendo de rogar.', 'unas'] },
  'pair-8': { 'tengo-dos-ochos': ['Tengo dos ochos. El tercero anda de paseo.', 'respira'] },
  'pair-13': { 'tengo-dos-reyes': ['Tengo dos reyes y ningún castillo. Me falta otro.', 'unas'] },
  drewLast: {
    'salio-salio-la': ['¡Salió! ¡Salió la que me faltaba!', 'grito'],
    'esta-esta-era': ['¡Ésta! ¡Ésta era!', 'bravo'],
  },
  drewJoker: { 'me-salio-un': ['¡Me salió un joker! Respira, Tessa.', 'asombro'] },
  drewHelps: {
    'mira-tu-esta': ['Mira tú, ésta sí me sirve.', 'confio'],
    'se-va-armando': ['Se va armando. Despacito, pero se va armando.', 'dedos'],
  },
  drewNothing: {
    'le-pedi-una': ['Le pedí una carta al mazo y me dio ésta. Hay que hablarle más claro.', 'ojos'],
    'nada-el-mazo': ['Nada. El mazo y yo tenemos que conversar.', 'respira'],
  },
  holdJoker: { 'tengo-un-joker': ['Tengo un joker escondido. Bueno, ya no tan escondido.', 'silencio'] },
  faces: { 'tengo-la-mano': ['Tengo la mano llena de monos. Parece fiesta.', 'ojos'] },
  // Lo que ella hace con una carta
  'iDrop-1': { 'suelto-un-as': ['Suelto un as. Me duele, pero lo suelto.', 'ojos'] },
  'iDrop-7': { 'boto-un-siete': ['Boto un siete. En el colegio lo habría guardado.', 'respira'] },
  'iDrop-11': { 'se-va-la': ['Se va la jota. Ni bailar sabía.', 'confio'] },
  'iDrop-13': { 'chao-rey-pesabas': ['Chao, rey. Pesabas mucho.', 'respira'] },
  'iTake-3': { 'un-tres-para': ['Un tres para mí. Nadie los quiere, yo sí.', 'bravo'] },
  'iTake-12': { 'ven-reina-aqui': ['Ven, reina. Aquí te estaban esperando.', 'bravo'] },
  // Lo que hace su pareja
  'mateDrop-1': { 'un-as-que': ['¿Un as? ¡Qué valentía! Me saco la gorra.', 'asombro'] },
  'mateDrop-6': { 'adios-seis-no': ['Adiós, seis. No te vamos a echar de menos.', 'confio'] },
  'mateTake-5': { 'un-cinco-ya': ['¡Un cinco! Ya me imagino para qué.', 'silencio'] },
  'mateTake-9': { 'el-nueve-algo': ['¡El nueve! Algo me decía que lo querías.', 'bravo'] },
  youNear1: {
    'a-ti-te': ['A ti te falta una, ¿cierto? Yo no dije nada.', 'silencio'],
    'presiento-que-a': ['Presiento que a ti te falta poquito. ¡Ya estoy nerviosa!', 'unas'],
  },
  mateAdds: { 'eso-usa-lo': ['Eso, usa lo mío. Para eso lo bajé.', 'confio'] },
  turnedMate: { 'los-pasamos-mira': ['¡Los pasamos! ¡Mira la tabla, mírala!', 'grito'] },
  mateRun: { 'otra-mas-nuestra': ['¡Otra más nuestra! Esto ya es costumbre.', 'bravo'] },
  sorryMate: { 'me-pillaron-con': ['Me pillaron con la mano llena. Te debo una.', 'ojos'] },
  // Lo que hacen los rivales
  missed: {
    'esa-esa-era': ['¡Ésa! ¡Ésa era la mía! No puedo mirar.', 'ojos'],
    'mi-carta-acaba': ['Mi carta acaba de pasar por la mesa y ni me saludó.', 'asombro'],
  },
  snatched: { 'se-llevo-justo': ['Se llevó justo la que yo quería. Estoy bien. Estoy bien.', 'respira'] },
  'foeTake-8': { 'viste-queria-el': ['¿Viste? Quería el ocho. Lo anoto.', 'silencio'] },
  'foeTake-12': { 'se-llevo-la': ['Se llevó la reina. Ya sé qué está juntando. Creo.', 'silencio'] },
  heFedMe: { 'mira-lo-que': ['Mira lo que me botaron. ¡Qué gente más amable!', 'bravo'] },
  heDownFedByMe: { 'se-bajo-con': ['Se bajó con una carta mía. ¡Qué vergüenza! No me mires.', 'ojos'] },
  // Contestarles
  proud: {
    'con-esta-pareja': ['Con esta pareja, hasta yo juego bien.', 'confio'],
    'ves-y-eso': ['¿Ves? Y eso que recién entra en calor.', 'bravo'],
  },
  defend: {
    'con-mi-pareja': ['Con mi pareja, no. Conmigo, tampoco.', 'confio'],
    'shhh-que-la': ['Shhh. Que la mesa está pensando.', 'silencio'],
  },
  // Conversar
  chat: {
    'mi-abuela-decia': ['Mi abuela decía que las cartas escuchan. Por eso les hablo bonito.', 'respira'],
    'una-vez-jugue': ['Una vez jugué toda una partida con una carta pegada al codo.', 'asombro'],
    'me-gusta-este': ['Me gusta este ratito. No sé si se nota, pero me gusta.', 'confio'],
  },
  chatting: { 'cuando-pienso-mucho': ['Cuando pienso mucho arrugo la nariz. Ahora mismo, por ejemplo.', 'dedos'] },
  'dos-1': { 'adivinanza-tiene-corazones': ['Adivinanza: tiene corazones y nunca se enamora. Piénsala.', 'dedos'] },
  'dos-1b': { 'y-la-baraja': ['¿Y? ¡La baraja! Llena de corazones, y ni uno se enamora.', 'bravo'] },
  'dos-2': { 'tengo-una-teoria': ['Tengo una teoría: si no miro el mazo, sale lo que quiero.', 'ojos'] },
  'dos-2b': { 'sobre-mi-teoria': ['Sobre mi teoría del mazo: no funciona. Pero descansé la vista.', 'respira'] },
};

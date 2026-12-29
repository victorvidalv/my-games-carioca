// Una muestra de frases nuevas de Tessa que todavía no tienen audio: sólo van en la copia de prueba, donde se leen. Al grabarlas pasan a js/tessa/partner.js, con el mismo id, y se borran de aquí.
//   escena: [[frase, cara]]   (las escenas, en js/modes/parejas/talk/tessa.js; el número de carta va del 1, el as, al 13, el rey; las pintas: picas, corazones, tréboles y diamantes)
export const SAMPLE = {
  // Al recibir las cartas
  startJoker: [['¡Me tocó un joker! Cara normal, Tessa. Cara normal.', 'silencio'], ['Parto con un joker. Hoy me quiere el mazo.', 'bravo']],
  startGood: [['Mira qué mano me tocó. Bueno, no mires. ¡Pero qué mano!', 'asombro'], ['Vengo casi armada desde el reparto. Esto no me pasa nunca.', 'bravo']],
  startBad: [['Tantas cartas, y ninguna se conoce con la otra.', 'unas'], ['Esta mano es una ensalada.', 'ojos']],
  // Cuánto le falta
  near2: [['Me faltan dos cartas. Voy bien, voy bien.', 'dedos'], ['Dos cartas más y me bajo.', 'confio']],
  near1: [['Me falta una. ¡Una sola carta!', 'dedos'], ['Estoy a una carta de bajarme. Ya ni parpadeo.', 'ojos']],
  'needRank-1': [['Un as, y me bajo. ¿Dónde se meten los ases?', 'dedos']],
  'needRank-7': [['Me falta un siete. Uno. No pido más.', 'dedos']],
  'needRank-12': [['Me falta una reina. Ya le tengo la silla lista.', 'confio']],
  'needRank-13': [['Me falta un rey. De los de la baraja, eso sí.', 'confio']],
  'needSuit-1': [['Me falta un corazón. Dicho así, suena tristísimo.', 'respira']],
  'needSuit-2': [['Busco un trébol. Nunca había buscado uno con tantas ganas.', 'dedos']],
  // Una carta en particular
  'pair-4': [['Tengo dos cuatros esperando al tercero. Se está haciendo de rogar.', 'unas']],
  'pair-8': [['Tengo dos ochos. El tercero anda de paseo.', 'respira']],
  'pair-13': [['Tengo dos reyes y ningún castillo. Me falta otro.', 'unas']],
  drewLast: [['¡Salió! ¡Salió la que me faltaba!', 'grito'], ['¡Ésta! ¡Ésta era!', 'bravo']],
  drewJoker: [['¡Me salió un joker! Respira, Tessa.', 'asombro']],
  drewHelps: [['Mira tú, ésta sí me sirve.', 'confio'], ['Se va armando. Despacito, pero se va armando.', 'dedos']],
  drewNothing: [['Le pedí una carta al mazo y me dio ésta. Hay que hablarle más claro.', 'ojos'], ['Nada. El mazo y yo tenemos que conversar.', 'respira']],
  holdJoker: [['Tengo un joker escondido. Bueno, ya no tan escondido.', 'silencio']],
  faces: [['Tengo la mano llena de monos. Parece fiesta.', 'ojos']],
  'iDrop-1': [['Suelto un as. Me duele, pero lo suelto.', 'ojos']],
  'iDrop-7': [['Boto un siete. En el colegio lo habría guardado.', 'respira']],
  'iDrop-11': [['Se va la jota. Ni bailar sabía.', 'confio']],
  'iDrop-13': [['Chao, rey. Pesabas mucho.', 'respira']],
  'iTake-3': [['Un tres para mí. Nadie los quiere, yo sí.', 'bravo']],
  'iTake-12': [['Ven, reina. Aquí te estaban esperando.', 'bravo']],
  // Lo que hace su pareja
  'mateDrop-1': [['¿Un as? ¡Qué valentía! Me saco la gorra.', 'asombro']],
  'mateDrop-6': [['Adiós, seis. No te vamos a echar de menos.', 'confio']],
  'mateTake-5': [['¡Un cinco! Ya me imagino para qué.', 'silencio']],
  'mateTake-9': [['¡El nueve! Algo me decía que lo querías.', 'bravo']],
  youNear1: [['A ti te falta una, ¿cierto? Yo no dije nada.', 'silencio'], ['Presiento que a ti te falta poquito. ¡Ya estoy nerviosa!', 'unas']],
  mateAdds: [['Eso, usa lo mío. Para eso lo bajé.', 'confio']],
  turnedMate: [['¡Los pasamos! ¡Mira la tabla, mírala!', 'grito']],
  mateRun: [['¡Otra más nuestra! Esto ya es costumbre.', 'bravo']],
  sorryMate: [['Me pillaron con la mano llena. Te debo una.', 'ojos']],
  // Lo que hacen los rivales
  missed: [['¡Ésa! ¡Ésa era la mía! No puedo mirar.', 'ojos'], ['Mi carta acaba de pasar por la mesa y ni me saludó.', 'asombro']],
  snatched: [['Se llevó justo la que yo quería. Estoy bien. Estoy bien.', 'respira']],
  'foeTake-8': [['¿Viste? Quería el ocho. Lo anoto.', 'silencio']],
  'foeTake-12': [['Se llevó la reina. Ya sé qué está juntando. Creo.', 'silencio']],
  heFedMe: [['Mira lo que me botaron. ¡Qué gente más amable!', 'bravo']],
  heDownFedByMe: [['Se bajó con una carta mía. ¡Qué vergüenza! No me mires.', 'ojos']],
  // Contestarles
  proud: [['Con esta pareja, hasta yo juego bien.', 'confio'], ['¿Ves? Y eso que recién entra en calor.', 'bravo']],
  defend: [['Con mi pareja, no. Conmigo, tampoco.', 'confio'], ['Shhh. Que la mesa está pensando.', 'silencio']],
  // Conversar
  chat: [['Mi abuela decía que las cartas escuchan. Por eso les hablo bonito.', 'respira'], ['Cuando pienso mucho arrugo la nariz. Ahora mismo, por ejemplo.', 'dedos'], ['Una vez jugué toda una partida con una carta pegada al codo.', 'asombro'], ['Me gusta este ratito. No sé si se nota, pero me gusta.', 'confio']],
  'dos-1': [['Adivinanza: tiene corazones y nunca se enamora. Piénsala.', 'dedos']],
  'dos-1b': [['¿Y? ¡La baraja! Llena de corazones, y ni uno se enamora.', 'bravo']],
  'dos-2': [['Tengo una teoría: si no miro el mazo, sale lo que quiero.', 'ojos']],
  'dos-2b': [['Sobre mi teoría del mazo: no funciona. Pero descansé la vista.', 'respira']],
};

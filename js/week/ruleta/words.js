// La ruleta de los lunes: sus palabras. Su nombre, lo que se cuenta de su historia y lo que dice Luisa, según la ocasión (../voice.js).
export const WORDS = {
  name: 'La ruleta', the: 'la ruleta',
  first: 'Tu primera victoria en la ruleta', wins: (n) => (n === 1 ? 'Ya ganaste una vez en la ruleta' : `Has ganado ${n} veces en la ruleta`),
  lines: {
    intro: [
      '¡Evento del lunes: la ruleta! Cinco rondas, y manda la suerte.', '¡Es lunes, y la ruleta está lista! ¿Qué saldrá hoy?', 'Evento del lunes: ¡a girar la ruleta! Dos rivales te esperan.',
      '¡Partimos la semana con la ruleta! Cinco giros, cinco sorpresas.', '¡Llegó la ruleta de los lunes! Mira tus cartas, y cruza los dedos.',
    ],
    turn: ['¡Te toca girar!', '¡Dale, gira la ruleta!', '¡La ruleta es tuya!'],
    theirs: ['¡Gira la ruleta! ¿Qué saldrá?', '¡Atención a la ruleta!'],
    last: ['¡Último giro! Aquí se decide todo.', '¡Queda un solo giro! ¿Qué saldrá?'],
    again: ['¡Revancha! La ruleta gira de nuevo.', '¡Vamos por la revancha! Que decida la ruleta.'],
    win: ['¡Ganaste en la ruleta! ¡Qué manera de girar!', '¡Hoy la ruleta fue tuya! ¡Felicitaciones!'],
    lose: ['Esta vez la ruleta no quiso. ¿Vamos por la revancha?', '¡Qué buena partida! ¿Giramos de nuevo?'],
    'win-bye': ['¡Ganaste en la ruleta! Nos vemos el próximo lunes.', '¡La ruleta es toda tuya! El lunes te espera otra vez.'],
    'lose-bye': ['La ruleta no quiso. ¡El otro lunes hay más!', '¡Qué buena partida! El lunes la ruleta gira de nuevo.'],
  },
};

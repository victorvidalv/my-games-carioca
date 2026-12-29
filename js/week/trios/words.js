// El torneo de tríos de los jueves: sus palabras. Su nombre, lo que se cuenta de su historia y lo que dice Luisa, según la ocasión (../voice.js).
export const WORDS = {
  name: 'Torneo de tríos', the: 'el torneo de tríos',
  first: 'Tu primer torneo de tríos ganado', wins: (n) => (n === 1 ? 'Ya ganaste un torneo de tríos' : `Has ganado ${n} torneos de tríos`),
  lines: {
    intro: [
      '¡Evento del jueves: el torneo de tríos! Dos, tres y cuatro.', '¡Es jueves de tríos! Tres rondas, y cada una pide más.', 'Evento del jueves: ¡torneo de tríos! Dos rivales, y ninguno regala nada.',
      '¡Llegó el torneo de tríos! Parte con dos, y termina con cuatro.', '¡Jueves de tríos! Cuida tus pares, que hoy valen oro.',
    ],
    last: ['¡Última ronda del torneo! Cuatro tríos.', '¡Aquí se decide el torneo! Cuatro tríos.'],
    again: ['¡Revancha! Otra vez dos, tres y cuatro tríos.', '¡Vamos por la revancha! Partimos con dos tríos.'],
    win: ['¡Ganaste el torneo de tríos! ¡Nadie juntó como tú!', '¡El torneo de tríos es tuyo! ¡Felicitaciones!'],
    lose: ['Se escapó el torneo. ¿Vamos por la revancha?', '¡Qué buen torneo! ¿Jugamos la revancha?'],
    'win-bye': ['¡Ganaste el torneo de tríos! Nos vemos el próximo jueves.', '¡Qué manera de juntar tríos! El jueves hay otro torneo.'],
    'lose-bye': ['Se escapó el torneo. ¡El otro jueves hay más tríos!', '¡Qué buen torneo! El jueves se juega de nuevo.'],
  },
};

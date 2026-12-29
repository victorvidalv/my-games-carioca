// El Gran Torneo de los domingos: sus palabras. Su nombre, lo que se cuenta de su historia y lo que dice Luisa, según la ocasión (../voice.js). «last» es la gran final.
export const WORDS = {
  name: 'Gran Torneo', the: 'el Gran Torneo',
  first: 'Tu primera copa del Gran Torneo', wins: (n) => (n === 1 ? 'Ya ganaste una copa' : `Has ganado ${n} copas`),
  top: 'Tu mejor domingo', far: [null, 'la gran final', 'la semifinal', 'los cuartos de final'], // cuántos duelos le faltaron, si no ganó; caer en el primero no se cuenta
  lines: {
    intro: [
      '¡Evento del domingo: el Gran Torneo! Dieciséis jugadores, y una sola copa.', '¡Es domingo de Gran Torneo! Cuatro duelos te separan de la copa.', 'Evento del domingo: ¡el Gran Torneo! Si ganas, sigues. Si pierdes, quedas fuera.',
      '¡Se abre el Gran Torneo! Quince rivales, y todos quieren la copa.', '¡Domingo de copa! Duelo a duelo, hasta la gran final.',
    ],
    last: ['¡Llegaste a la gran final! Un duelo más, y la copa es tuya.', '¡La gran final! Quedan dos, y hay una sola copa.'],
    again: ['¡Revancha! La copa vuelve a la mesa.', '¡Vamos por la revancha! El torneo parte de nuevo.'],
    win: ['¡Ganaste el Gran Torneo! ¡Levanta esa copa!', '¡La copa es tuya! ¡Cuatro duelos, cuatro victorias!'],
    lose: ['Hasta aquí llegaste esta vez. ¿Vamos por la revancha?', '¡Bien jugado! La copa sigue ahí. ¿Vamos de nuevo?'],
    'win-bye': ['¡Ganaste el Gran Torneo! Nos vemos el próximo domingo.', '¡Qué manera de ganar! El domingo la copa se juega otra vez.'],
    'lose-bye': ['La copa se escapó. ¡El otro domingo hay más!', '¡Bien jugado! El domingo se juega otra copa.'],
  },
};

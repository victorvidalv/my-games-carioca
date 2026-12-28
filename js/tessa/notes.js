// Los mensajes de Tessa entre semana: de lunes a viernes anda de viaje y, al terminar algunas partidas, llega una línea escrita. Uno al día, a lo más, y no todos los días.
// Es una pieza suelta: para quitarla, NOTES = [] y listo; no guarda nada propio aparte de lo que ya se dijo (friend.js).
//   when: won, si se ganó; days: cuántos días faltan para el sábado
export const ODDS = .3; // con dos o tres partidas al día, llegan unos dos por semana
export const REST = 12; // cuántos otros mensajes pasan antes de repetir uno
export const NOTES = [
  { id: 'gana', weight: 12, pose: 'bravo', when: { won: true }, lines: ['Me llegó la noticia: ¡ganaste! Grité tanto que frenó el tren.', 'Supe que ganaste. Ya se lo conté a todo el vagón.', 'Brindé por tu partida con sopa, que era lo que había. ¡Bien jugado!', '¡Ganaste! Aplaudí tan fuerte que la señora de al lado se sumó.'] },
  { id: 'pierde', weight: 12, pose: 'confio', when: { won: false }, lines: ['Supe que no se dio. Ya les mandé una carta de reclamo a las cartas.', 'Me contaron cómo terminó. Guárdame un poco de esa revancha.', 'Va un abrazo doblado en cuatro, para que quepa en el sobre.'] },
  { id: 'casi', weight: 14, pose: 'grito', when: { days: 1 }, lines: ['¡Mañana es sábado! Voy corriendo con la maleta abierta.', 'Mañana nos vemos. Ya dejé los calcetines al lado de la puerta.'] },
  { id: 'faltan', weight: 6, pose: 'dedos', when: { days: [2, 4] }, lines: ['Faltan {faltan} días para el sábado. Ya elegí los calcetines.', 'Quedan {faltan} días para verte. Los estoy contando con cartas.'] },
  { id: 'viaje', weight: 9, pose: 'respira', when: {}, lines: ['Voy en un tren sin ventanas. O es un túnel muy largo.', 'Practico barajar en el bus. Ya recogí el mazo tres veces.', 'Te escribo cortito, que se me enfría la sopa.', 'Compré una postal tan linda que no la quiero soltar. Te la describo el sábado.', 'Hoy jugué con unos desconocidos. Ya no son desconocidos.'] },
];

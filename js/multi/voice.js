// Lo que Luisa dice sólo en el multijugador, además de lo de siempre (js/audio/voice.js). Los audios son voice/w*.m4a: si cambia un texto se graba de nuevo, con otro número.
const STREET = {
  open: { 1: '¡La cuadra está lista! Primera ronda: dos tríos.', 2: '¡Mesa en la vereda y cartas al aire! Partimos con dos tríos.', 3: '¡Hoy se juega en el barrio! Dos tríos para empezar.' },
  rematch: { 4: '¡Revancha! Todo de cero: dos tríos.', 5: '¡Otra vuelta en la misma mesa! Dos tríos para empezar.' },
  win: { 6: '¡El barrio es tuyo! Ganaste la partida.', 7: '¡Te llevaste la cuadra entera! ¡Felicitaciones!' },
  lose: { 8: 'Terminó la partida. ¡En la vereda siempre hay revancha!', 9: 'Esta vez no fue. ¡La cuadra te espera!' },
  tie: { 10: '¡Empate en el barrio! Esto pide revancha.' },
};
/** occasion: 'open' (la primera ronda), 'rematch' (la de una revancha), y al terminar 'win', 'lose' o 'tie'. */
export const streetLines = (occasion) => Object.entries(STREET[occasion]).map(([n, text]) => ({ text, file: `voice/w${n}.m4a` }));
export const OCCASIONS = Object.keys(STREET);
